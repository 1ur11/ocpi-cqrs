import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SessionProjection, SessionProjectionSchema } from '@app/sessions';
import { CpoSessionsReadController } from './controllers/cpo-sessions-read.controller.js';

/**
 * Read-only SessionsModule for the ocpi-cqrs HTTP API.
 *
 * Only provides Mongoose schema access and read endpoints.
 * All write-side components (commands, saga, CDR) live in ocpi-consumer.
 */
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: SessionProjection.name, schema: SessionProjectionSchema },
    ]),
  ],
  controllers: [CpoSessionsReadController],
})
export class SessionsReadModule {}
