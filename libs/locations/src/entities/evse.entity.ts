import {
  Entity,
  Column,
  PrimaryColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { LocationEntity } from './location.entity.js';
import { ConnectorEntity } from './connector.entity.js';

/**
 * TypeORM entity for OCPI 2.2.1 EVSE.
 * Maps to the `evses` table in PostgreSQL.
 * Includes guard columns (active_session_id, locked_at) for atomic session lock.
 */
@Entity('evses')
export class EvseEntity {
  @PrimaryColumn({ type: 'char', length: 2 })
  country_code!: string;

  @PrimaryColumn({ type: 'char', length: 3 })
  party_id!: string;

  @PrimaryColumn({ type: 'varchar', length: 39 })
  location_id!: string;

  @PrimaryColumn({ type: 'varchar', length: 39 })
  uid!: string;

  @Column({ type: 'varchar', length: 48, nullable: true })
  evse_id?: string;

  @Column({ type: 'varchar', length: 20, default: 'AVAILABLE' })
  status!: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  physical_reference?: string;

  @Column({ type: 'uuid', nullable: true })
  active_session_id?: string;

  @Column({ type: 'timestamptz', nullable: true })
  locked_at?: Date;

  @Column({ type: 'timestamptz' })
  last_updated!: Date;

  @ManyToOne(() => LocationEntity, (location) => location.evses)
  @JoinColumn([
    { name: 'country_code', referencedColumnName: 'country_code' },
    { name: 'party_id', referencedColumnName: 'party_id' },
    { name: 'location_id', referencedColumnName: 'id' },
  ])
  location!: LocationEntity;

  @OneToMany(() => ConnectorEntity, (connector) => connector.evse, {
    eager: true,
  })
  connectors!: ConnectorEntity[];
}
