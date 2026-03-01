import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { TariffEntity } from './tariff.entity.js';
import { PriceComponentEntity } from './price-component.entity.js';

/**
 * TypeORM entity for OCPI 2.2.1 TariffElement.
 * Maps to the `tariff_elements` table in PostgreSQL.
 */
@Entity('tariff_elements')
export class TariffElementEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 39 })
  tariff_id!: string;

  @Column({ type: 'char', length: 2 })
  country_code!: string;

  @Column({ type: 'char', length: 3 })
  party_id!: string;

  @Column({ type: 'int', default: 0 })
  sort_order!: number;

  @ManyToOne(() => TariffEntity, (tariff) => tariff.elements)
  @JoinColumn([
    { name: 'country_code', referencedColumnName: 'country_code' },
    { name: 'party_id', referencedColumnName: 'party_id' },
    { name: 'tariff_id', referencedColumnName: 'id' },
  ])
  tariff!: TariffEntity;

  @OneToMany(() => PriceComponentEntity, (pc) => pc.element, { eager: true })
  price_components!: PriceComponentEntity[];
}
