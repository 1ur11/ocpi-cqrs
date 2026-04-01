import {
  Controller,
  Get,
  Param,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  OcpiResponse,
  ocpiSuccess,
  ocpiError,
  OcpiStatusCode,
} from '@app/common';
import { SessionReadModel, CdrDimensionType } from '@app/domain';
import { SessionProjection, SessionDocument } from '@app/sessions';

/**
 * Read-only sessions controller for ocpi-cqrs.
 * Queries MongoDB projections directly — no QueryBus needed.
 */
@Controller('cpo/sessions')
export class CpoSessionsReadController {
  private readonly logger = new Logger(CpoSessionsReadController.name);

  constructor(
    @InjectModel(SessionProjection.name)
    private readonly sessionModel: Model<SessionDocument>,
  ) {}

  @Get()
  async getAllSessions(): Promise<OcpiResponse<SessionReadModel[]>> {
    this.logger.log('GET /cpo/sessions');

    const docs = await this.sessionModel
      .find()
      .sort({ last_updated: -1 })
      .lean<SessionProjection[]>()
      .exec();

    return ocpiSuccess(docs.map((d) => this.toReadModel(d)));
  }

  @Get(':id')
  async getSession(
    @Param('id') sessionId: string,
  ): Promise<OcpiResponse<SessionReadModel>> {
    this.logger.log(`GET /cpo/sessions/${sessionId}`);

    const doc = await this.sessionModel
      .findOne({ session_id: sessionId })
      .lean<SessionProjection>()
      .exec();

    if (!doc) {
      throw new NotFoundException(
        ocpiError(
          OcpiStatusCode.UNKNOWN_LOCATION,
          `Session ${sessionId} not found`,
        ),
      );
    }

    return ocpiSuccess(this.toReadModel(doc));
  }

  private toReadModel(doc: SessionProjection): SessionReadModel {
    return {
      id: doc.session_id,
      country_code: doc.country_code,
      party_id: doc.party_id,
      location_id: doc.location_id,
      evse_uid: doc.evse_uid,
      connector_id: doc.connector_id,
      token_uid: doc.token_uid,
      auth_method: doc.auth_method as SessionReadModel['auth_method'],
      currency: doc.currency,
      status: doc.status as SessionReadModel['status'],
      start_date_time: doc.start_date_time,
      end_date_time: doc.end_date_time,
      kwh: doc.kwh,
      total_cost: doc.total_cost,
      charging_periods: doc.charging_periods.map((cp) => ({
        start_date_time: cp.start_date_time,
        dimensions: cp.dimensions.map((dim) => ({
          type: dim.type as CdrDimensionType,
          volume: dim.volume,
        })),
      })),
      last_updated: doc.last_updated,
    };
  }
}
