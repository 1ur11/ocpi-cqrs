import { Injectable, Logger } from '@nestjs/common';
import { RmqService } from '@app/rmq';
import { CarGeneratorService, CarData } from './car-generator.service';
import { SimulateChargingDto } from './dto/index.js';

/** Tracks a running simulation */
interface ActiveSimulation {
  transaction_id: string;
  car: CarData;
  current_kwh: number;
  current_cost: number;
  effective_kw: number;
  tariff_price: number;
  timer: ReturnType<typeof setInterval>;
  tick_count: number;
  simulated_minutes_per_tick: number;
}

@Injectable()
export class SimulatorService {
  private readonly logger = new Logger(SimulatorService.name);

  /** Active simulations keyed by transaction_id */
  private readonly simulations = new Map<string, ActiveSimulation>();

  constructor(
    private readonly rmq: RmqService,
    private readonly carGenerator: CarGeneratorService,
  ) {}

  /**
   * Start a full charging simulation:
   * 1. Generate car data
   * 2. Send start command via RMQ
   * 3. Run periodic meter updates
   * 4. Auto-complete when target SoC reached
   */
  async startSimulation(dto: SimulateChargingDto): Promise<{
    transaction_id: string;
    car: CarData;
    energy_needed_kwh: number;
  }> {
    // 1. Generate car
    const car = this.carGenerator.generate({
      car_model: dto.car_model,
      battery_level: dto.battery_level,
      target_soc: dto.target_soc,
      charging_speed_kw: dto.charging_speed_kw,
      token_uid: dto.token_uid,
    });

    this.logger.log(
      `Starting simulation: ${car.model} @ ${car.current_soc}%→${car.target_soc}% ` +
        `at ${dto.location_id}/${dto.evse_uid}`,
    );

    // 2. Generate OCPP transaction ID (CSMS responsibility)
    const transaction_id = crypto.randomUUID();

    // 3. Emit start event via RMQ (fire-and-forget)
    await this.rmq.startSession({
      transaction_id,
      country_code: dto.country_code,
      party_id: dto.party_id,
      location_id: dto.location_id,
      evse_uid: dto.evse_uid,
      connector_id: dto.connector_id,
      token_uid: car.token_uid,
      auth_method: dto.auth_method ?? 'WHITELIST',
    });

    this.logger.log(`Transaction started: ${transaction_id}`);

    // Calculate simulation parameters
    const connectorMaxKw = dto.connector_power_kw ?? car.max_charging_kw;
    const effective_kw = Math.min(car.max_charging_kw, connectorMaxKw);
    const tariff_price = dto.tariff_price_per_kwh ?? 0.35;
    const energy_needed =
      (car.battery_kwh * (car.target_soc - car.current_soc)) / 100;

    const tickMs = dto.tick_interval_ms ?? 5000;
    const simMinutesPerTick = dto.simulated_minutes_per_tick ?? 5;

    // 4. Start charging loop
    const sim: ActiveSimulation = {
      transaction_id,
      car,
      current_kwh: 0,
      current_cost: 0,
      effective_kw,
      tariff_price,
      tick_count: 0,
      simulated_minutes_per_tick: simMinutesPerTick,
      timer: setInterval(() => void this.tick(transaction_id), tickMs),
    };

    this.simulations.set(transaction_id, sim);

    return {
      transaction_id,
      car,
      energy_needed_kwh: round2(energy_needed),
    };
  }

  /** Get all active simulations */
  getActive(): Array<{
    transaction_id: string;
    car_model: string;
    current_kwh: number;
    current_soc_pct: number;
    target_soc: number;
  }> {
    return Array.from(this.simulations.values()).map((sim) => ({
      transaction_id: sim.transaction_id,
      car_model: sim.car.model,
      current_kwh: round2(sim.current_kwh),
      current_soc_pct: round2(
        sim.car.current_soc + (sim.current_kwh / sim.car.battery_kwh) * 100,
      ),
      target_soc: sim.car.target_soc,
    }));
  }

  /** Stop a simulation early (user-initiated) */
  async stopSimulation(transactionId: string): Promise<void> {
    const sim = this.simulations.get(transactionId);
    if (!sim) return;

    clearInterval(sim.timer);
    await this.rmq.completeSession({ transaction_id: transactionId });
    this.simulations.delete(transactionId);
    this.logger.log(`Simulation stopped manually: ${transactionId}`);
  }

  // ─── PRIVATE ──────────────────────────────────────────────

  /** One tick of the charging loop */
  private async tick(transactionId: string): Promise<void> {
    const sim = this.simulations.get(transactionId);
    if (!sim) return;

    sim.tick_count++;

    // Energy added this tick (kW × hours)
    const hoursPerTick = sim.simulated_minutes_per_tick / 60;
    const energyDelta = sim.effective_kw * hoursPerTick;
    sim.current_kwh += energyDelta;
    sim.current_cost += energyDelta * sim.tariff_price;

    // Current SoC
    const currentSoc =
      sim.car.current_soc + (sim.current_kwh / sim.car.battery_kwh) * 100;

    this.logger.log(
      `[${transactionId}] tick=${sim.tick_count} ` +
        `kwh=${round2(sim.current_kwh)} soc=${round2(currentSoc)}% ` +
        `cost=€${round2(sim.current_cost)}`,
    );

    // Check if target reached
    if (currentSoc >= sim.car.target_soc) {
      clearInterval(sim.timer);

      try {
        await this.rmq.updateSession({
          transaction_id: transactionId,
          kwh: round2(sim.current_kwh),
          total_cost: round2(sim.current_cost),
        });

        await this.rmq.completeSession({ transaction_id: transactionId });
      } finally {
        // Always remove — timer is already cleared so this sim can never retry.
        // On failure the consumer's DLQ retry will still complete the session.
        this.simulations.delete(transactionId);
      }

      this.logger.log(
        `Simulation complete: ${transactionId} → ` +
          `${round2(sim.current_kwh)} kWh, €${round2(sim.current_cost)}`,
      );
      return;
    }

    // Send update
    await this.rmq.updateSession({
      transaction_id: transactionId,
      kwh: round2(sim.current_kwh),
      total_cost: round2(sim.current_cost),
    });
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
