import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CqrsModule } from '@nestjs/cqrs';
import { EventStoreModule } from '@app/event-store';
import { LocationsModule } from '@app/locations';
import { TariffsModule } from '@app/tariffs';
import { SessionsModule } from '@app/sessions';
import { CdrModule } from '@app/cdr';
import { RmqBridgeController } from './rmq-bridge/rmq-bridge.controller.js';
import { TransactionMappingService } from './rmq-bridge/transaction-mapping.service.js';
import {
  TransactionMapping,
  TransactionMappingSchema,
} from './rmq-bridge/transaction-mapping.schema.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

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

    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('MONGO_URI', 'mongodb://localhost:27017/ocpi'),
      }),
    }),

    MongooseModule.forFeature([
      { name: TransactionMapping.name, schema: TransactionMappingSchema },
    ]),
    CqrsModule,
    EventStoreModule,
    LocationsModule,
    TariffsModule,
    SessionsModule,
    CdrModule,
  ],
  controllers: [RmqBridgeController],
  providers: [TransactionMappingService],
})
export class AppModule {}
