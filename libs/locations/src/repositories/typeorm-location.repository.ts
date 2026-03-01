import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ILocationRepository,
  Location,
  Evse,
  Connector,
  EvseStatus,
  ConnectorType,
  PowerType,
} from '@app/domain';
import { LocationEntity } from '../entities/location.entity.js';
import { EvseEntity } from '../entities/evse.entity.js';
import { ConnectorEntity } from '../entities/connector.entity.js';

/**
 * TypeORM implementation of ILocationRepository.
 *
 * Maps TypeORM entities to pure domain interfaces.
 * Provides atomic EVSE lock/release for session management.
 */
@Injectable()
export class TypeOrmLocationRepository extends ILocationRepository {
  private readonly logger = new Logger(TypeOrmLocationRepository.name);

  constructor(
    @InjectRepository(LocationEntity)
    private readonly locationRepo: Repository<LocationEntity>,
    @InjectRepository(EvseEntity)
    private readonly evseRepo: Repository<EvseEntity>,
    @InjectRepository(ConnectorEntity)
    private readonly connectorRepo: Repository<ConnectorEntity>,
  ) {
    super();
  }

  async findLocation(
    countryCode: string,
    partyId: string,
    locationId: string,
  ): Promise<Location | null> {
    const entity = await this.locationRepo.findOne({
      where: {
        country_code: countryCode,
        party_id: partyId,
        id: locationId,
      },
    });
    return entity ? this.toLocation(entity) : null;
  }

  async findEvse(
    countryCode: string,
    partyId: string,
    locationId: string,
    evseUid: string,
  ): Promise<Evse | null> {
    const entity = await this.evseRepo.findOne({
      where: {
        country_code: countryCode,
        party_id: partyId,
        location_id: locationId,
        uid: evseUid,
      },
    });
    return entity ? this.toEvse(entity) : null;
  }

  async findConnector(
    countryCode: string,
    partyId: string,
    locationId: string,
    evseUid: string,
    connectorId: string,
  ): Promise<Connector | null> {
    const entity = await this.connectorRepo.findOne({
      where: {
        country_code: countryCode,
        party_id: partyId,
        location_id: locationId,
        evse_uid: evseUid,
        id: connectorId,
      },
    });
    return entity ? this.toConnector(entity) : null;
  }

  async getAllLocations(): Promise<Location[]> {
    const entities = await this.locationRepo.find({
      order: { country_code: 'ASC', id: 'ASC' },
    });
    return entities.map((e) => this.toLocation(e));
  }

  async lockEvse(
    countryCode: string,
    partyId: string,
    locationId: string,
    evseUid: string,
    sessionId: string,
  ): Promise<boolean> {
    const result = await this.evseRepo
      .createQueryBuilder()
      .update(EvseEntity)
      .set({
        status: EvseStatus.CHARGING,
        active_session_id: sessionId,
        locked_at: new Date(),
        last_updated: new Date(),
      })
      .where(
        'country_code = :cc AND party_id = :pid AND location_id = :lid AND uid = :uid AND status = :status',
        {
          cc: countryCode,
          pid: partyId,
          lid: locationId,
          uid: evseUid,
          status: EvseStatus.AVAILABLE,
        },
      )
      .execute();

    const locked = (result.affected ?? 0) === 1;
    if (locked) {
      this.logger.log(`🔒 EVSE ${evseUid} locked for session ${sessionId}`);
    } else {
      this.logger.warn(`⚠️ EVSE ${evseUid} not available for locking`);
    }
    return locked;
  }

  async releaseEvse(
    countryCode: string,
    partyId: string,
    locationId: string,
    evseUid: string,
  ): Promise<void> {
    await this.evseRepo
      .createQueryBuilder()
      .update(EvseEntity)
      .set({
        status: EvseStatus.AVAILABLE,
        active_session_id: () => 'NULL',
        locked_at: () => 'NULL',
        last_updated: new Date(),
      })
      .where(
        'country_code = :cc AND party_id = :pid AND location_id = :lid AND uid = :uid',
        {
          cc: countryCode,
          pid: partyId,
          lid: locationId,
          uid: evseUid,
        },
      )
      .execute();

    this.logger.log(`🔓 EVSE ${evseUid} released → AVAILABLE`);
  }

  // ─── Mappers (Entity → Domain Interface) ────────────────────────────────

  private toLocation(e: LocationEntity): Location {
    return {
      country_code: e.country_code.trim(),
      party_id: e.party_id.trim(),
      id: e.id,
      name: e.name,
      address: e.address,
      city: e.city,
      postal_code: e.postal_code ?? undefined,
      country: e.country.trim(),
      coordinates: {
        latitude: String(e.coordinates_lat),
        longitude: String(e.coordinates_lon),
      },
      evses: (e.evses ?? []).map((evse) => this.toEvse(evse)),
      operator: e.operator_name ? { name: e.operator_name } : undefined,
      time_zone: e.time_zone,
      publish: e.publish,
      last_updated: new Date(e.last_updated).toISOString(),
    };
  }

  private toEvse(e: EvseEntity): Evse {
    return {
      uid: e.uid,
      evse_id: e.evse_id ?? undefined,
      status: e.status as EvseStatus,
      connectors: (e.connectors ?? []).map((c) => this.toConnector(c)),
      physical_reference: e.physical_reference ?? undefined,
      last_updated: new Date(e.last_updated).toISOString(),
    };
  }

  private toConnector(e: ConnectorEntity): Connector {
    return {
      id: e.id,
      standard: e.standard as ConnectorType,
      format: e.format as 'SOCKET' | 'CABLE',
      power_type: e.power_type as PowerType,
      max_voltage: e.max_voltage,
      max_amperage: e.max_amperage,
      max_electric_power: e.max_electric_power ?? 0,
      tariff_id: e.tariff_id ?? undefined,
      last_updated: new Date(e.last_updated).toISOString(),
    };
  }
}
