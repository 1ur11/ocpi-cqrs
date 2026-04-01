import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { MongooseModule } from '@nestjs/mongoose';
import { EventStoreModule } from '@app/event-store';
import { LocationsModule } from '@app/locations';
import { TariffsModule } from '@app/tariffs';

import {
  SessionProjection,
  SessionProjectionSchema,
} from './schemas/session.schema.js';

import {
  StartSessionHandler,
  UpdateSessionHandler,
  CompleteSessionHandler,
} from './commands/index.js';

import {
  SessionProjectionHandler,
  EmspNotificationHandler,
} from './events/handlers/index.js';

import { GetSessionHandler, GetAllSessionsHandler } from './queries/index.js';

import { SessionSaga } from './sagas/session.saga.js';

/**
 * SessionsModule — shared library version (no HTTP controller).
 *
 * Write side:  CommandBus → Start/Update/Complete SessionHandlers
 * Read side:   EventBus  → SessionProjectionHandler, EmspNotificationHandler
 *              QueryBus  → GetSessionHandler, GetAllSessionsHandler
 * Saga:        SessionCompleted → CreateCdrCommand
 *
 * Import this module in any app that needs session CQRS.
 */
@Module({
  imports: [
    CqrsModule,
    EventStoreModule,
    LocationsModule,
    TariffsModule,
    MongooseModule.forFeature([
      { name: SessionProjection.name, schema: SessionProjectionSchema },
    ]),
  ],
  providers: [
    StartSessionHandler,
    UpdateSessionHandler,
    CompleteSessionHandler,
    SessionProjectionHandler,
    EmspNotificationHandler,
    GetSessionHandler,
    GetAllSessionsHandler,
    SessionSaga,
  ],
  exports: [SessionProjectionHandler],
})
export class SessionsModule {}
