import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { TariffElementEntity } from './tariff-element.entity.js';

/**
 * TypeORM entity for OCPI 2.2.1 PriceComponent.
 * Maps to the `price_components` table in PostgreSQL.
 */
@Entity('price_components')
export class PriceComponentEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'int' })
  element_id!: number;

  @Column({ type: 'varchar', length: 20 })
  type!: string;

  @Column({ type: 'decimal', precision: 10, scale: 4 })
  price!: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  vat?: number;

  @Column({ type: 'int', default: 1 })
  step_size!: number;

  @ManyToOne(() => TariffElementEntity, (element) => element.price_components)
  @JoinColumn({ name: 'element_id' })
  element!: TariffElementEntity;
}
