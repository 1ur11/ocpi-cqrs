import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { CreateCdrHandler } from './commands/handlers/create-cdr.handler.js';

@Module({
  imports: [CqrsModule],
  providers: [CreateCdrHandler],
})
export class CdrModule {}
