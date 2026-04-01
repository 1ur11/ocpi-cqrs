import { ChargingPeriod } from '@app/domain';

export class CreateCdrCommand {
  constructor(
    public readonly session_id: string,
    public readonly kwh: number,
    public readonly total_cost: number,
    public readonly end_date_time: string,
    public readonly charging_periods: ChargingPeriod[],
    public readonly currency: string,
  ) {}
}
