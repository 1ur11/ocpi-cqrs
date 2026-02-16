import { Controller, Get, Param } from '@nestjs/common';
import { EventStoreService } from './event-store.service.js';

/**
 * Event Store Controller — Demo browsing endpoint.
 *
 * Lets you view all stored events from Postman.
 * In production you'd protect this or remove it entirely.
 */
@Controller('event-store')
export class EventStoreController {
  constructor(private readonly eventStore: EventStoreService) {}

  /**
   * GET /event-store/events
   * Browse ALL events across ALL aggregates (ordered by global sequence).
   */
  @Get('events')
  getAllEvents() {
    return {
      total: this.eventStore.getEventCount(),
      aggregates: this.eventStore.getAggregateCount(),
      events: this.eventStore.getAllEvents(),
    };
  }

  /**
   * GET /event-store/events/:aggregateId
   * Browse events for a specific aggregate (session).
   */
  @Get('events/:aggregateId')
  getEventsByAggregate(@Param('aggregateId') aggregateId: string) {
    const events = this.eventStore.getEvents(aggregateId);
    return {
      aggregate_id: aggregateId,
      total: events.length,
      events,
    };
  }
}
