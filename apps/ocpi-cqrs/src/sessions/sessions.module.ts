import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { MongooseModule } from '@nestjs/mongoose';
import { EventStoreModule } from '@app/event-store';
import { LocationsModule } from '@app/locations';
import { TariffsModule } from '@app/tariffs';

// Mongoose schema
import {
  SessionProjection,
  SessionProjectionSchema,
} from './schemas/session.schema.js';

// Command handlers (write side)
import {
  StartSessionHandler,
  UpdateSessionHandler,
  CompleteSessionHandler,
} from './commands/index.js';

// Event handlers (read side — projections + notifications)
import {
  SessionProjectionHandler,
  EmspNotificationHandler,
} from './events/handlers/index.js';

// Query handlers (read side — serve GET requests via QueryBus)
import { GetSessionHandler, GetAllSessionsHandler } from './queries/index.js';

// Saga (cross-domain workflow)
import { SessionSaga } from './sagas/session.saga.js';

// REST controller (HTTP layer)
import { CpoSessionsController } from './controllers/cpo-sessions.controller.js';

/**
 * Sessions Module — wires together all CQRS components for the Session domain.
 *
 * ┌─────────────────────────────────────────────────────────────┐
 * │  SessionsModule                                             │
 * │                                                             │
 * │  Write side:                                                │
 * │    CommandBus → StartSessionHandler                         │
 * │              → UpdateSessionHandler                         │
 * │              → CompleteSessionHandler                       │
 * │                                                             │
 * │  Read side:                                                 │
 * │    EventBus  → SessionProjectionHandler (builds read model) │
 * │              → EmspNotificationHandler  (simulated push)    │ * │    QueryBus  → GetSessionHandler        (find by ID)        │
 * │              → GetAllSessionsHandler    (list all)           │
 * │                                                             │
 * │  Saga:                                                      │
 * │    SessionCompleted → SessionSaga → CreateCdrCommand (CDR)  │
 * │                                                             │
 * │  Dependencies:                                              │
 * │    CqrsModule    → provides CommandBus, EventBus, QueryBus  │
 * │    EventStoreModule → provides EventStoreService            │
 * └─────────────────────────────────────────────────────────────┘
 *
 * SessionProjectionHandler is exported so that future query handlers
 * and controllers can inject it to read from the projection.
 */
@Module({
  imports: [
    CqrsModule, // Provides CommandBus, EventBus, QueryBus
    EventStoreModule, // Provides EventStoreService
    LocationsModule, // Provides ILocationRepository (validates locations, locks EVSEs)
    TariffsModule, // Provides ITariffRepository (resolves tariff → currency)
    MongooseModule.forFeature([
      { name: SessionProjection.name, schema: SessionProjectionSchema },
    ]),
  ],
  controllers: [CpoSessionsController],
  providers: [
    // Write side — command handlers
    StartSessionHandler,
    UpdateSessionHandler,
    CompleteSessionHandler,

    // Read side — event handlers
    SessionProjectionHandler,
    EmspNotificationHandler,

    // Read side — query handlers
    GetSessionHandler,
    GetAllSessionsHandler,

    // Saga — cross-domain workflow
    SessionSaga,
  ],
  exports: [
    // Export projection so query handlers & controllers can inject it
    SessionProjectionHandler,
  ],
})
export class SessionsModule {}
