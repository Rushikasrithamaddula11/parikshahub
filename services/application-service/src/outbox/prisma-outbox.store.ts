import type { OutboxRecord, OutboxStore } from '@parikshahub/shared';
import type { PrismaClient } from '../generated/prisma-client';

export class PrismaOutboxStore implements OutboxStore {
  constructor(private readonly prisma: PrismaClient) {}

  async claimPending(limit: number): Promise<OutboxRecord[]> {
    const rows = await this.prisma.outboxEvent.findMany({
      where: {
        status: 'PENDING',
        nextAttemptAt: { lte: new Date() },
      },
      orderBy: { occurredAt: 'asc' },
      take: limit,
    });

    return rows.map((row) => ({
      id: row.id,
      eventId: row.eventId,
      eventType: row.eventType,
      eventVersion: row.eventVersion,
      aggregateId: row.aggregateId,
      correlationId: row.correlationId,
      payload: row.payload as Record<string, unknown>,
      occurredAt: row.occurredAt,
      attempts: row.attempts,
    }));
  }

  async markPublished(id: string): Promise<void> {
    await this.prisma.outboxEvent.update({
      where: { id },
      data: {
        status: 'PUBLISHED',
        publishedAt: new Date(),
        lastError: null,
      },
    });
  }

  async markFailed(id: string, errorMessage: string, nextAttemptAt: Date | null): Promise<void> {
    await this.prisma.outboxEvent.update({
      where: { id },
      data: {
        attempts: { increment: 1 },
        lastError: errorMessage,
        ...(nextAttemptAt
          ? { nextAttemptAt, status: 'PENDING' }
          : { status: 'FAILED' }),
      },
    });
  }
}
