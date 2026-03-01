import { Entity, Column, PrimaryColumn, OneToMany } from 'typeorm';
import { EvseEntity } from './evse.entity.js';

/**
 * TypeORM entity for OCPI 2.2.1 Location.
 * Maps to the `locations` table in PostgreSQL.
 */
@Entity('locations')
export class LocationEntity {
  @PrimaryColumn({ type: 'char', length: 2 })
  country_code!: string;

  @PrimaryColumn({ type: 'char', length: 3 })
  party_id!: string;

  @PrimaryColumn({ type: 'varchar', length: 39 })
  id!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 255 })
  address!: string;

  @Column({ type: 'varchar', length: 45 })
  city!: string;

  @Column({ type: 'varchar', length: 10, nullable: true })
  postal_code?: string;

  @Column({ type: 'char', length: 3 })
  country!: string;

  @Column({ type: 'decimal', precision: 9, scale: 6 })
  coordinates_lat!: number;

  @Column({ type: 'decimal', precision: 9, scale: 6 })
  coordinates_lon!: number;

  @Column({ type: 'varchar', length: 100, nullable: true })
  operator_name?: string;

  @Column({ type: 'varchar', length: 50 })
  time_zone!: string;

  @Column({ type: 'boolean', default: true })
  publish!: boolean;

  @Column({ type: 'timestamptz' })
  last_updated!: Date;

  @OneToMany(() => EvseEntity, (evse) => evse.location, { eager: true })
  evses!: EvseEntity[];
}
