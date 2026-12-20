import type { DomainEvent } from './events';
import type { Logger } from './logger';

export interface OutboxRecord {
  id: string;
  eventId: string;
  eventType: string;
  eventVersion: number;
  aggregateId: string;
  correlationId: string;
  payload: Record<string, unknown>;
  occurredAt: Date;
  attempts: number;
}

export interface OutboxStore {
  claimPending(limit: number): Promise<OutboxRecord[]>;
  markPublished(id: string): Promise<void>;
  markFailed(id: string, errorMessage: string, nextAttemptAt: Date | null): Promise<void>;
}

export interface EventPublisher {
  publish(event: DomainEvent): Promise<void>;
}

export interface OutboxRelayResult {
  claimed: number;
  published: number;
  failed: number;
}

/**
 * Publishes pending transactional outbox rows to RabbitMQ with bounded backoff retries.
 * Guarantees database commits and outbound event publication cannot silently diverge.
 */
export async function relayOutboxBatch(params: {
  store: OutboxStore;
  publisher: EventPublisher;
  logger: Logger;
  batchSize?: number;
  maxAttempts?: number;
  baseBackoffMs?: number;
}): Promise<OutboxRelayResult> {
  const batchSize = params.batchSize ?? 50;
  const maxAttempts = params.maxAttempts ?? 5;
  const baseBackoffMs = params.baseBackoffMs ?? 1000;

  const pending = await params.store.claimPending(batchSize);
  let published = 0;
  let failed = 0;

  for (const record of pending) {
    try {
      const event: DomainEvent = {
        eventId: record.eventId,
        eventType: record.eventType as DomainEvent['eventType'],
        eventVersion: record.eventVersion,
        occurredAt: record.occurredAt.toISOString(),
        correlationId: record.correlationId,
        aggregateId: record.aggregateId,
        payload: record.payload,
      };
      await params.publisher.publish(event);
      await params.store.markPublished(record.id);
      published += 1;
    } catch (err) {
      failed += 1;
      const attempts = record.attempts + 1;
      const exhausted = attempts >= maxAttempts;
      const nextAttemptAt = exhausted
        ? null
        : new Date(Date.now() + baseBackoffMs * 2 ** (attempts - 1));
      const message = err instanceof Error ? err.message : String(err);

      params.logger.warn('Failed to publish outbox event', {
        outboxId: record.id,
        eventId: record.eventId,
        eventType: record.eventType,
        attempts,
        exhausted,
        error: message,
      });

      await params.store.markFailed(record.id, message, nextAttemptAt);
    }
  }

  return {
    claimed: pending.length,
    published,
    failed,
  };
}
