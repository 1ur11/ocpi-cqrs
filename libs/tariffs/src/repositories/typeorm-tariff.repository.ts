import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ITariffRepository,
  Tariff,
  TariffElement,
  PriceComponent,
  TariffDimensionType,
} from '@app/domain';
import { TariffEntity } from '../entities/tariff.entity.js';
import { TariffElementEntity } from '../entities/tariff-element.entity.js';
import { PriceComponentEntity } from '../entities/price-component.entity.js';

/**
 * TypeORM implementation of ITariffRepository.
 *
 * Maps TypeORM entities to pure domain interfaces.
 * Handles the nested Tariff → TariffElement → PriceComponent structure.
 */
@Injectable()
export class TypeOrmTariffRepository extends ITariffRepository {
  private readonly logger = new Logger(TypeOrmTariffRepository.name);

  constructor(
    @InjectRepository(TariffEntity)
    private readonly tariffRepo: Repository<TariffEntity>,
  ) {
    super();
  }

  async findById(tariffId: string): Promise<Tariff | null> {
    const entity = await this.tariffRepo.findOne({
      where: { id: tariffId },
    });
    return entity ? this.toTariff(entity) : null;
  }

  async findByKey(
    countryCode: string,
    partyId: string,
    tariffId: string,
  ): Promise<Tariff | null> {
    const entity = await this.tariffRepo.findOne({
      where: {
        country_code: countryCode,
        party_id: partyId,
        id: tariffId,
      },
    });
    return entity ? this.toTariff(entity) : null;
  }

  async getAllTariffs(): Promise<Tariff[]> {
    const entities = await this.tariffRepo.find({
      order: { country_code: 'ASC', id: 'ASC' },
    });
    return entities.map((e) => this.toTariff(e));
  }

  // ─── Mappers (Entity → Domain Interface) ────────────────────────────────

  private toTariff(e: TariffEntity): Tariff {
    return {
      country_code: e.country_code.trim(),
      party_id: e.party_id.trim(),
      id: e.id,
      currency: e.currency.trim(),
      type: e.type ?? undefined,
      elements: (e.elements ?? [])
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((el) => this.toTariffElement(el)),
      start_date_time: e.start_date_time
        ? new Date(e.start_date_time).toISOString()
        : undefined,
      end_date_time: e.end_date_time
        ? new Date(e.end_date_time).toISOString()
        : undefined,
      last_updated: new Date(e.last_updated).toISOString(),
    };
  }

  private toTariffElement(e: TariffElementEntity): TariffElement {
    return {
      sort_order: e.sort_order,
      price_components: (e.price_components ?? []).map((pc) =>
        this.toPriceComponent(pc),
      ),
    };
  }

  private toPriceComponent(e: PriceComponentEntity): PriceComponent {
    return {
      type: e.type as TariffDimensionType,
      price: Number(e.price),
      vat: e.vat != null ? Number(e.vat) : undefined,
      step_size: e.step_size,
    };
  }
}
