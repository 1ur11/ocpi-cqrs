import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  TransactionMapping,
  TransactionMappingDocument,
} from './transaction-mapping.schema.js';

/**
 * Persistent mapping of OCPP transaction_id → OCPI session_id.
 *
 * Backed by MongoDB so mappings survive ocpi-consumer restarts.
 * Without persistence, any in-flight SESSION_COMPLETE message arriving after
 * a restart would be silently ACKed, leaving the session ACTIVE and EVSE locked.
 */
@Injectable()
export class TransactionMappingService {
  private readonly logger = new Logger(TransactionMappingService.name);

  constructor(
    @InjectModel(TransactionMapping.name)
    private readonly model: Model<TransactionMappingDocument>,
  ) {}

  async set(transactionId: string, sessionId: string): Promise<void> {
    await this.model.updateOne(
      { transaction_id: transactionId },
      {
        $set: { transaction_id: transactionId, session_id: sessionId },
        $setOnInsert: { created_at: new Date() },
      },
      { upsert: true },
    );
    this.logger.debug(`Mapped tx=${transactionId} → session=${sessionId}`);
  }

  async get(transactionId: string): Promise<string | undefined> {
    const doc = await this.model
      .findOne({ transaction_id: transactionId })
      .lean()
      .exec();
    return doc?.session_id;
  }

  async delete(transactionId: string): Promise<void> {
    await this.model.deleteOne({ transaction_id: transactionId }).exec();
    this.logger.debug(`Removed mapping for tx=${transactionId}`);
  }

  async size(): Promise<number> {
    return this.model.countDocuments().exec();
  }
}
