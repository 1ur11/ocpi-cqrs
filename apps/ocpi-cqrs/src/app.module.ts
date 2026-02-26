import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { EventStoreModule } from '@app/event-store';
import { SessionsModule } from './sessions/sessions.module.js';
import { CdrModule } from './cdr/cdr.module.js';
import { LocationsModule } from '@app/locations';

@Module({
  imports: [EventStoreModule, LocationsModule, SessionsModule, CdrModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
