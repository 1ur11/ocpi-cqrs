import { Injectable, Logger } from '@nestjs/common';

/**
 * In-memory mapping of OCPP transaction_id → OCPI session_id.
 *
 * In production, this would be backed by a persistent store (e.g. MongoDB/Redis)
 * to survive restarts. For our demo, in-memory is sufficient.
 */
@Injectable()
export class TransactionMappingService {
  private readonly logger = new Logger(TransactionMappingService.name);
  private readonly map = new Map<string, string>();

  set(transactionId: string, sessionId: string): void {
    this.map.set(transactionId, sessionId);
    this.logger.debug(`Mapped tx=${transactionId} → session=${sessionId}`);
  }

  get(transactionId: string): string | undefined {
    return this.map.get(transactionId);
  }

  delete(transactionId: string): void {
    this.map.delete(transactionId);
    this.logger.debug(`Removed mapping for tx=${transactionId}`);
  }

  size(): number {
    return this.map.size;
  }
}
