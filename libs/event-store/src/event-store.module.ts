import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';
import { EventStoreService, PG_POOL } from './event-store.service.js';
import { EventStoreController } from './event-store.controller.js';

/**
 * Event Store Module
 *
 * Provides PostgreSQL-backed event storage and a browsing endpoint.
 * Creates a pg Pool using connection params from ConfigService (.env).
 * EventStoreService is exported so other modules (Sessions) can inject it.
 */
@Module({
  controllers: [EventStoreController],
  providers: [
    {
      provide: PG_POOL,
      inject: [ConfigService],
      useFactory: (config: ConfigService): Pool => {
        return new Pool({
          host: config.get<string>('DB_HOST', 'localhost'),
          port: config.get<number>('DB_PORT', 5432),
          database: config.get<string>('DB_NAME', 'ocpi'),
          user: config.get<string>('DB_USER', 'ocpi'),
          password: config.get<string>('DB_PASSWORD', 'ocpi_secret'),
          max: 10,
        });
      },
    },
    EventStoreService,
  ],
  exports: [EventStoreService],
})
export class EventStoreModule {}
