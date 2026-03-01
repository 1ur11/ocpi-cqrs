import { Entity, Column, PrimaryColumn, OneToMany } from 'typeorm';
import { TariffElementEntity } from './tariff-element.entity.js';

/**
 * TypeORM entity for OCPI 2.2.1 Tariff.
 * Maps to the `tariffs` table in PostgreSQL.
 */
@Entity('tariffs')
export class TariffEntity {
  @PrimaryColumn({ type: 'char', length: 2 })
  country_code!: string;

  @PrimaryColumn({ type: 'char', length: 3 })
  party_id!: string;

  @PrimaryColumn({ type: 'varchar', length: 39 })
  id!: string;

  @Column({ type: 'char', length: 3 })
  currency!: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  type?: string;

  @Column({ type: 'timestamptz', nullable: true })
  start_date_time?: Date;

  @Column({ type: 'timestamptz', nullable: true })
  end_date_time?: Date;

  @Column({ type: 'timestamptz' })
  last_updated!: Date;

  @OneToMany(() => TariffElementEntity, (element) => element.tariff, {
    eager: true,
  })
  elements!: TariffElementEntity[];
}
