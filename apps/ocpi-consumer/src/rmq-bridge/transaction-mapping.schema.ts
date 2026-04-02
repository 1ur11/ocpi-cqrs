import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type TransactionMappingDocument = HydratedDocument<TransactionMapping>;

@Schema({
  collection: 'transaction_mappings',
  timestamps: false,
  versionKey: false,
})
export class TransactionMapping {
  @Prop({ required: true, unique: true, index: true })
  transaction_id!: string;

  @Prop({ required: true })
  session_id!: string;

  @Prop({ required: true, default: () => new Date() })
  created_at!: Date;
}

export const TransactionMappingSchema =
  SchemaFactory.createForClass(TransactionMapping);
