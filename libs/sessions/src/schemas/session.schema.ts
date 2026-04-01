import { Prop, Schema, SchemaFactory, raw } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { SessionStatus, AuthMethod, CdrDimensionType } from '@app/domain';

export type SessionDocument = HydratedDocument<SessionProjection>;

@Schema({
  collection: 'sessions',
  timestamps: false,
  versionKey: false,
})
export class SessionProjection {
  @Prop({ required: true, unique: true })
  session_id!: string;

  @Prop({ required: true })
  country_code!: string;

  @Prop({ required: true })
  party_id!: string;

  @Prop({ required: true, index: true })
  location_id!: string;

  @Prop({ required: true, index: true })
  evse_uid!: string;

  @Prop({ required: true })
  connector_id!: string;

  @Prop({ required: true })
  token_uid!: string;

  @Prop({ required: true, enum: AuthMethod })
  auth_method!: string;

  @Prop({ required: true })
  currency!: string;

  @Prop({ required: true, enum: SessionStatus, index: true })
  status!: string;

  @Prop({ required: true })
  start_date_time!: string;

  @Prop()
  end_date_time?: string;

  @Prop({ required: true, default: 0 })
  kwh!: number;

  @Prop({ required: true, default: 0 })
  total_cost!: number;

  @Prop({
    type: [
      raw({
        start_date_time: { type: String },
        dimensions: [
          raw({
            type: { type: String, enum: CdrDimensionType },
            volume: { type: Number },
          }),
        ],
      }),
    ],
    default: [],
  })
  charging_periods!: Array<{
    start_date_time: string;
    dimensions: Array<{ type: string; volume: number }>;
  }>;

  @Prop({ required: true })
  last_updated!: string;
}

export const SessionProjectionSchema =
  SchemaFactory.createForClass(SessionProjection);

SessionProjectionSchema.index(
  { location_id: 1, evse_uid: 1, status: 1 },
  { name: 'idx_evse_active_session' },
);
