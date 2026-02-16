import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { EventStoreModule } from './event-store/event-store.module.js';
import { SessionsModule } from './sessions/sessions.module.js';
import { CdrModule } from './cdr/cdr.module.js';
import { LocationsModule } from './locations/locations.module.js';

@Module({
  imports: [EventStoreModule, LocationsModule, SessionsModule, CdrModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
