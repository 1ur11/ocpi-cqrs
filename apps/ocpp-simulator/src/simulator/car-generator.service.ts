import { Injectable } from '@nestjs/common';
import { randomInt } from 'node:crypto';

/** Static EV model database */
export interface EvModel {
  model: string;
  battery_kwh: number;
  max_ac_kw: number;
  max_dc_kw: number;
}

/** Resolved car data used by the simulator */
export interface CarData {
  model: string;
  battery_kwh: number;
  current_soc: number;
  target_soc: number;
  max_charging_kw: number;
  token_uid: string;
}

const EV_MODELS: EvModel[] = [
  { model: 'Tesla Model 3 LR', battery_kwh: 75, max_ac_kw: 11, max_dc_kw: 250 },
  { model: 'VW ID.4', battery_kwh: 77, max_ac_kw: 11, max_dc_kw: 135 },
  {
    model: 'Hyundai Ioniq 5',
    battery_kwh: 72.6,
    max_ac_kw: 11,
    max_dc_kw: 220,
  },
  { model: 'BMW iX3', battery_kwh: 74, max_ac_kw: 11, max_dc_kw: 150 },
  {
    model: 'Renault Megane E-Tech',
    battery_kwh: 60,
    max_ac_kw: 22,
    max_dc_kw: 130,
  },
  { model: 'Peugeot e-308', battery_kwh: 54, max_ac_kw: 11, max_dc_kw: 100 },
  {
    model: 'Mercedes EQA 250',
    battery_kwh: 66.5,
    max_ac_kw: 11,
    max_dc_kw: 100,
  },
  { model: 'Kia EV6 LR', battery_kwh: 77.4, max_ac_kw: 11, max_dc_kw: 240 },
];

@Injectable()
export class CarGeneratorService {
  /**
   * Generate car data from optional UI overrides.
   * Any field not provided is randomly generated.
   */
  generate(overrides?: {
    car_model?: string;
    battery_level?: number;
    target_soc?: number;
    charging_speed_kw?: number;
    token_uid?: string;
  }): CarData {
    // Pick EV model
    const evModel = overrides?.car_model
      ? (EV_MODELS.find((m) => m.model === overrides.car_model) ??
        EV_MODELS[randomInt(EV_MODELS.length)])
      : EV_MODELS[randomInt(EV_MODELS.length)];

    const current_soc = overrides?.battery_level ?? randomFloat(10, 60);
    const target_soc = overrides?.target_soc ?? randomFloat(80, 100);
    const max_charging_kw =
      overrides?.charging_speed_kw ??
      Math.max(evModel.max_ac_kw, evModel.max_dc_kw);

    const token_uid =
      overrides?.token_uid ?? `TOKEN-${randomHex(8).toUpperCase()}`;

    return {
      model: evModel.model,
      battery_kwh: evModel.battery_kwh,
      current_soc: round2(current_soc),
      target_soc: round2(target_soc),
      max_charging_kw: round2(max_charging_kw),
      token_uid,
    };
  }

  /** Get known EV models (useful for UI dropdowns) */
  getModels(): EvModel[] {
    return [...EV_MODELS];
  }
}

/** Random float in [min, max) rounded to 1 decimal */
function randomFloat(min: number, max: number): number {
  return Math.round((Math.random() * (max - min) + min) * 10) / 10;
}

/** Random hex string of given byte length */
function randomHex(bytes: number): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
