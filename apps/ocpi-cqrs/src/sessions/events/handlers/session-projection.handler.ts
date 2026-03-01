import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  SessionStartedEvent,
  SessionUpdatedEvent,
  SessionCompletedEvent,
  SessionReadModel,
  SessionStatus,
  CdrDimensionType,
} from '@app/domain';
import {
  SessionProjection,
  SessionDocument,
} from '../../schemas/session.schema.js';

/**
 * Session Projection Handler — builds the READ MODEL from events.
 *
 * This is the "Q" side of CQRS:
 *   EventBus → SessionProjectionHandler → upserts into MongoDB
 *
 * Every time a SessionStarted/Updated/Completed event is published,
 * this handler writes to the MongoDB "sessions" collection so that
 * query handlers can return current session state instantly
 * without replaying events.
 *
 * Think of it as a "materialized view" that stays in sync with
 * the event store — but optimized for reads, stored in MongoDB
 * as denormalized documents.
 */
@Injectable()
@EventsHandler(SessionStartedEvent, SessionUpdatedEvent, SessionCompletedEvent)
export class SessionProjectionHandler implements IEventHandler<
  SessionStartedEvent | SessionUpdatedEvent | SessionCompletedEvent
> {
  private readonly logger = new Logger(SessionProjectionHandler.name);

  constructor(
    @InjectModel(SessionProjection.name)
    private readonly sessionModel: Model<SessionDocument>,
  ) {}

  /**
   * Called by EventBus whenever any of the 3 session events is published.
   * We check event_type to decide how to update the read model.
   */
  async handle(
    event: SessionStartedEvent | SessionUpdatedEvent | SessionCompletedEvent,
  ): Promise<void> {
    switch (event.event_type) {
      case 'SessionStartedEvent':
        await this.onSessionStarted(event);
        break;
      case 'SessionUpdatedEvent':
        await this.onSessionUpdated(event);
        break;
      case 'SessionCompletedEvent':
        await this.onSessionCompleted(event);
        break;
    }
  }

  /**
   * Create a new document in MongoDB when session starts.
   */
  private async onSessionStarted(event: SessionStartedEvent): Promise<void> {
    const d = event.data;

    await this.sessionModel.create({
      session_id: d.session_id,
      country_code: d.country_code,
      party_id: d.party_id,
      location_id: d.location_id,
      evse_uid: d.evse_uid,
      connector_id: d.connector_id,
      token_uid: d.token_uid,
      auth_method: d.auth_method,
      currency: d.currency,
      status: d.status,
      start_date_time: d.start_date_time,
      kwh: d.kwh,
      total_cost: d.total_cost,
      charging_periods: [],
      last_updated: event.occurred_at,
    });

    this.logger.log(
      `📖 Projection CREATED: session ${d.session_id} [${d.status}]`,
    );
  }

  /**
   * Update document with latest kwh / cost / charging periods.
   */
  private async onSessionUpdated(event: SessionUpdatedEvent): Promise<void> {
    const d = event.data;

    const result = await this.sessionModel.updateOne(
      { session_id: d.session_id },
      {
        $set: {
          kwh: d.kwh,
          total_cost: d.total_cost,
          charging_periods: d.charging_periods,
          last_updated: d.last_updated,
        },
      },
    );

    if (result.matchedCount === 0) {
      this.logger.warn(
        `Projection: received update for unknown session ${d.session_id}`,
      );
      return;
    }

    this.logger.log(
      `📖 Projection UPDATED: session ${d.session_id} → ${d.kwh} kWh, €${d.total_cost}`,
    );
  }

  /**
   * Mark session as COMPLETED in MongoDB.
   */
  private async onSessionCompleted(
    event: SessionCompletedEvent,
  ): Promise<void> {
    const d = event.data;

    const result = await this.sessionModel.updateOne(
      { session_id: d.session_id },
      {
        $set: {
          status: SessionStatus.COMPLETED,
          kwh: d.kwh,
          total_cost: d.total_cost,
          end_date_time: d.end_date_time,
          charging_periods: d.charging_periods,
          last_updated: d.last_updated,
        },
      },
    );

    if (result.matchedCount === 0) {
      this.logger.warn(
        `Projection: received complete for unknown session ${d.session_id}`,
      );
      return;
    }

    this.logger.log(
      `📖 Projection COMPLETED: session ${d.session_id} → ${d.kwh} kWh, €${d.total_cost}`,
    );
  }

  // ─── Query methods (used by query handlers) ───

  /** Get a single session's current state */
  async findById(sessionId: string): Promise<SessionReadModel | null> {
    const doc = await this.sessionModel
      .findOne({ session_id: sessionId })
      .lean<SessionProjection>()
      .exec();
    return doc ? this.toReadModel(doc) : null;
  }

  /**
   * Find an ACTIVE session on a specific EVSE.
   * An EVSE is a physical charging point — only one car can charge at a time.
   */
  async findActiveByEvse(
    locationId: string,
    evseUid: string,
  ): Promise<SessionReadModel | null> {
    const doc = await this.sessionModel
      .findOne({
        location_id: locationId,
        evse_uid: evseUid,
        status: SessionStatus.ACTIVE,
      })
      .lean<SessionProjection>()
      .exec();
    return doc ? this.toReadModel(doc) : null;
  }

  /** Get all sessions as an array */
  async findAll(): Promise<SessionReadModel[]> {
    const docs = await this.sessionModel
      .find()
      .sort({ last_updated: -1 })
      .lean<SessionProjection[]>()
      .exec();
    return docs.map((doc) => this.toReadModel(doc));
  }

  /** Get total count of sessions in the read model */
  async count(): Promise<number> {
    return this.sessionModel.countDocuments().exec();
  }

  /**
   * Map a Mongoose lean document to SessionReadModel interface.
   */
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
