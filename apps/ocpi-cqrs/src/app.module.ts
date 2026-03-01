import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { EventStoreModule } from '@app/event-store';
import { SessionsModule } from './sessions/sessions.module.js';
import { CdrModule } from './cdr/cdr.module.js';
import { LocationsModule } from '@app/locations';
import { TariffsModule } from '@app/tariffs';
import { LocationsController } from './locations/locations.controller.js';
import { TariffsController } from './tariffs/tariffs.controller.js';
import { EventStoreController } from './event-store/event-store.controller.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    // TypeORM for locations & tariffs (PostgreSQL)
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: config.get<string>('DB_HOST', 'localhost'),
        port: config.get<number>('DB_PORT', 5432),
        username: config.get<string>('DB_USER', 'ocpi'),
        password: config.get<string>('DB_PASSWORD', 'ocpi_secret'),
        database: config.get<string>('DB_NAME', 'ocpi'),
        autoLoadEntities: true,
        synchronize: false,
      }),
    }),

    // MongoDB for read-side projections (sessions, future CDRs)
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('MONGO_URI', 'mongodb://localhost:27017/ocpi'),
      }),
    }),

    EventStoreModule,
    LocationsModule,
    TariffsModule,
    SessionsModule,
    CdrModule,
  ],
  controllers: [
    AppController,
    LocationsController,
    TariffsController,
    EventStoreController,
  ],
  providers: [AppService],
})
export class AppModule {}
