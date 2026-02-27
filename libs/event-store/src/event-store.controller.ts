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
  async getAllEvents() {
    const [total, aggregates, events] = await Promise.all([
      this.eventStore.getEventCount(),
      this.eventStore.getAggregateCount(),
      this.eventStore.getAllEvents(),
    ]);

    return { total, aggregates, events };
  }

  /**
   * GET /event-store/events/:aggregateId
   * Browse events for a specific aggregate (session).
   */
  @Get('events/:aggregateId')
  async getEventsByAggregate(@Param('aggregateId') aggregateId: string) {
    const events = await this.eventStore.getEvents(aggregateId);
    return {
      aggregate_id: aggregateId,
      total: events.length,
      events,
    };
  }
}
