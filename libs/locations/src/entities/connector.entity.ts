import { Entity, Column, PrimaryColumn, ManyToOne, JoinColumn } from 'typeorm';
import { EvseEntity } from './evse.entity.js';

/**
 * TypeORM entity for OCPI 2.2.1 Connector.
 * Maps to the `connectors` table in PostgreSQL.
 */
@Entity('connectors')
export class ConnectorEntity {
  @PrimaryColumn({ type: 'char', length: 2 })
  country_code!: string;

  @PrimaryColumn({ type: 'char', length: 3 })
  party_id!: string;

  @PrimaryColumn({ type: 'varchar', length: 39 })
  location_id!: string;

  @PrimaryColumn({ type: 'varchar', length: 39 })
  evse_uid!: string;

  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  @Column({ type: 'varchar', length: 30 })
  standard!: string;

  @Column({ type: 'varchar', length: 10 })
  format!: string;

  @Column({ type: 'varchar', length: 15 })
  power_type!: string;

  @Column({ type: 'int' })
  max_voltage!: number;

  @Column({ type: 'int' })
  max_amperage!: number;

  @Column({ type: 'int', nullable: true })
  max_electric_power?: number;

  @Column({ type: 'varchar', length: 39, nullable: true })
  tariff_id?: string;

  @Column({ type: 'timestamptz' })
  last_updated!: Date;

  @ManyToOne(() => EvseEntity, (evse) => evse.connectors)
  @JoinColumn([
    { name: 'country_code', referencedColumnName: 'country_code' },
    { name: 'party_id', referencedColumnName: 'party_id' },
    { name: 'location_id', referencedColumnName: 'location_id' },
    { name: 'evse_uid', referencedColumnName: 'uid' },
  ])
  evse!: EvseEntity;
}
