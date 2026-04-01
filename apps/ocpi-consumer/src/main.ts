import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { Logger } from '@nestjs/common';
import { connect } from 'amqplib';
import { AppModule } from './app.module.js';
import { OCPI_COMMANDS_QUEUE, OCPI_COMMANDS_DLQ } from '@app/rmq';

async function assertDlq(rmqUrl: string): Promise<void> {
  const conn = await connect(rmqUrl);
  const ch = await conn.createChannel();
  await ch.assertQueue(OCPI_COMMANDS_DLQ, { durable: true });
  await ch.close();
  await conn.close();
  Logger.log(`DLQ "${OCPI_COMMANDS_DLQ}" asserted`, 'Bootstrap');
}

async function bootstrap() {
  const rmqUrl = process.env.RMQ_URL ?? 'amqp://guest:guest@localhost:5672';

  await assertDlq(rmqUrl);

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.RMQ,
      options: {
        urls: [rmqUrl],
        queue: OCPI_COMMANDS_QUEUE,
        queueOptions: {
          durable: true,
          deadLetterExchange: '',
          deadLetterRoutingKey: OCPI_COMMANDS_DLQ,
        },
        prefetchCount: 10,
        noAck: false,
      },
    },
  );

  await app.listen();
  Logger.log(
    `OCPI Consumer listening on queue "${OCPI_COMMANDS_QUEUE}"`,
    'Bootstrap',
  );
}
void bootstrap();
