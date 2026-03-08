import { DynamicModule, Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { RMQ_SERVICE, OCPI_COMMANDS_QUEUE } from './rmq.constants.js';
import { RmqService } from './rmq.service.js';

/**
 * RMQ Module — provides a ClientProxy for sending messages to RMQ.
 *
 * Usage (in the simulator app):
 *   RmqModule.register()   → registers RMQ client for publishing
 *
 * The ocpi-cqrs app does NOT import this module.
 * It connects as a microservice in main.ts instead.
 */
@Module({})
export class RmqModule {
  static register(): DynamicModule {
    return {
      module: RmqModule,
      imports: [
        ClientsModule.registerAsync([
          {
            name: RMQ_SERVICE,
            inject: [ConfigService],
            useFactory: (config: ConfigService) => {
              const url = config.get<string>('RMQ_URL');
              if (!url) {
                throw new Error('RMQ_URL environment variable is required');
              }
              return {
                transport: Transport.RMQ,
                options: {
                  urls: [url],
                  queue: OCPI_COMMANDS_QUEUE,
                  prefetchCount: 10,
                  queueOptions: {
                    durable: true,
                    deadLetterExchange: '',
                    deadLetterRoutingKey: 'ocpi_commands_dlq',
                  },
                },
              };
            },
          },
        ]),
      ],
      providers: [RmqService],
      exports: [RmqService],
    };
  }
}
