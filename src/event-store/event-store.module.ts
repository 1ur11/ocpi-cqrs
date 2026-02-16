import { Module } from '@nestjs/common';
import { EventStoreService } from './event-store.service.js';
import { EventStoreController } from './event-store.controller.js';

/**
 * Event Store Module
 *
 * Provides in-memory event storage and a browsing endpoint.
 * EventStoreService is exported so other modules (Sessions) can inject it.
 */
@Module({
  controllers: [EventStoreController],
  providers: [EventStoreService],
  exports: [EventStoreService],
})
export class EventStoreModule {}
