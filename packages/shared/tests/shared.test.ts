import { describe, expect, it } from 'vitest';
import {
  BadRequestError,
  EVENT_TYPES,
  EXCHANGES,
  QUEUES,
  STORAGE_BUCKETS,
  assignMeritRanks,
  buildHealthResponse,
  calculateNormalisedScore,
  calculateRawScore,
  createDomainEvent,
  createLogger,
  generateUniqueObjectKey,
  getPort,
  processEventIdempotently,
  relayOutboxBatch,
  validateDomainEvent,
  validateUploadMetadata,
  type OutboxRecord,
} from '../src';

describe('@parikshahub/shared (Phase 1 + Phase 2)', () => {
  it('creates structured JSON logs with correlationId', () => {
    const lines: string[] = [];
    const logger = createLogger({
      service: 'test-service',
      level: 'info',
      writer: (line) => lines.push(line),
    });

    logger.debug('should be filtered out');
    logger.info('request processed', { correlationId: 'corr-123', status: 200 });

    expect(lines).toHaveLength(1);
    const parsed = JSON.parse(lines[0]!) as Record<string, unknown>;
    expect(parsed.service).toBe('test-service');
    expect(parsed.correlationId).toBe('corr-123');
  });

  it('defines and validates all 51 canonical versioned domain events', () => {
    const allEvents = Object.values(EVENT_TYPES);
    expect(allEvents).toHaveLength(51);

    const event = createDomainEvent({
      eventType: EVENT_TYPES.PAYMENT_CONFIRMED,
      aggregateId: 'pay-1',
      producer: 'application-service',
      payload: { paymentId: 'pay-1', applicationId: 'app-1', amountInMinorUnits: 50000 },
    });

    const validated = validateDomainEvent(event);
    expect(validated.eventVersion).toBe(1);
    expect(validated.eventType).toBe('PaymentConfirmed');
    expect(validated.aggregateId).toBe('pay-1');
    expect(validated.correlationId).toBeTruthy();
    expect(EXCHANGES.DOMAIN_EVENTS).toBe('parikshahub.events');
    expect(QUEUES.ALLOCATION_JOBS).toBe('exam-ops.allocation.jobs');
  });

  it('relays pending outbox events and schedules backoff on failures', async () => {
    const rows: OutboxRecord[] = [
      {
        id: 'ob-1',
        eventId: '11111111-1111-4111-8111-111111111111',
        eventType: EVENT_TYPES.APPLICATION_SUBMITTED,
        eventVersion: 1,
        aggregateId: 'app-1',
        correlationId: 'corr-1',
        payload: { applicationId: 'app-1' },
        occurredAt: new Date(),
        attempts: 0,
      },
      {
        id: 'ob-2',
        eventId: '22222222-2222-4222-8222-222222222222',
        eventType: EVENT_TYPES.PAYMENT_FAILED,
        eventVersion: 1,
        aggregateId: 'pay-2',
        correlationId: 'corr-2',
        payload: { paymentId: 'pay-2' },
        occurredAt: new Date(),
        attempts: 0,
      },
    ];
    const publishedIds: string[] = [];
    const failedIds: Array<{ id: string; nextAttemptAt: Date | null }> = [];

    const result = await relayOutboxBatch({
      logger: createLogger({ service: 'test', writer: () => undefined }),
      store: {
        claimPending: async () => rows,
        markPublished: async (id) => {
          publishedIds.push(id);
        },
        markFailed: async (id, _msg, nextAttemptAt) => {
          failedIds.push({ id, nextAttemptAt });
        },
      },
      publisher: {
        publish: async (event) => {
          if (event.eventType === EVENT_TYPES.PAYMENT_FAILED) {
            throw new Error('Broker temporarily unavailable');
          }
        },
      },
    });

    expect(result).toEqual({ claimed: 2, published: 1, failed: 1 });
    expect(publishedIds).toEqual(['ob-1']);
    expect(failedIds[0]?.id).toBe('ob-2');
    expect(failedIds[0]?.nextAttemptAt).toBeInstanceOf(Date);
  });

  it('deduplicates repeated events via consumer inbox', async () => {
    const processed = new Set<string>();
    let handlerCalls = 0;

    const event = createDomainEvent({
      eventType: EVENT_TYPES.APPLICATION_APPROVED,
      aggregateId: 'app-1',
      payload: { applicationId: 'app-1' },
    });

    const inbox = {
      hasProcessed: async (eventId: string, consumer: string) =>
        processed.has(`${consumer}:${eventId}`),
      markProcessed: async (eventId: string, _type: string, consumer: string) => {
        processed.add(`${consumer}:${eventId}`);
      },
    };

    const first = await processEventIdempotently({
      event,
      consumerName: 'allocation-worker',
      inbox,
      handler: async () => {
        handlerCalls += 1;
      },
    });
    const second = await processEventIdempotently({
      event,
      consumerName: 'allocation-worker',
      inbox,
      handler: async () => {
        handlerCalls += 1;
      },
    });

    expect(first).toBe('processed');
    expect(second).toBe('duplicate');
    expect(handlerCalls).toBe(1);
  });

  it('computes raw score, normalisation, and tie-breaking per Phase 2 rules', () => {
    const raw = calculateRawScore(
      [
        { questionNo: 1, acceptedOptions: ['A'], isDropped: false },
        { questionNo: 2, acceptedOptions: ['B', 'C'], isDropped: false }, // multi-correct
        { questionNo: 3, acceptedOptions: ['D'], isDropped: false },
        { questionNo: 4, acceptedOptions: ['A'], isDropped: false },
        { questionNo: 5, acceptedOptions: ['A'], isDropped: true }, // dropped = +1
      ],
      { 1: 'A', 2: 'C', 3: 'B', 4: '', 5: '' }
    );
    // +1 (Q1) +1 (Q2 multi) -0.25 (Q3) +0 (Q4 blank) +1 (Q5 dropped) = 2.75
    expect(raw).toEqual({
      rawScore: 2.75,
      correctCount: 2,
      wrongCount: 1,
      blankCount: 1,
      droppedCount: 1,
    });

    const norm = calculateNormalisedScore({
      rawScore: 70,
      shiftMean: 60,
      shiftStdDev: 10,
      overallMean: 65,
      overallStdDev: 12,
    });
    // ((70 - 60) / 10) * 12 + 65 = 77.00
    expect(norm).toBe(77);

    const ranked = assignMeritRanks([
      { candidateId: 'c3', normalisedScore: 80, wrongCount: 5, dateOfBirthIso: '1998-01-01' },
      { candidateId: 'c2', normalisedScore: 80, wrongCount: 3, dateOfBirthIso: '2000-01-01' },
      { candidateId: 'c1', normalisedScore: 80, wrongCount: 3, dateOfBirthIso: '1997-06-15' },
      { candidateId: 'c0', normalisedScore: 85.25, wrongCount: 10, dateOfBirthIso: '2002-01-01' },
    ]);
    expect(ranked.map((r) => r.candidateId)).toEqual(['c0', 'c1', 'c2', 'c3']);
  });

  it('validates MinIO upload MIME types, sizes, and generates unique keys', () => {
    const valid = validateUploadMetadata({
      bucket: STORAGE_BUCKETS.CANDIDATE_PHOTOS,
      mimeType: 'image/jpeg',
      sizeBytes: 512 * 1024,
    });
    expect(valid.extension).toBe('jpg');

    expect(() =>
      validateUploadMetadata({
        bucket: STORAGE_BUCKETS.CANDIDATE_PHOTOS,
        mimeType: 'application/x-msdownload',
        sizeBytes: 1024,
      })
    ).toThrow(BadRequestError);

    expect(() =>
      validateUploadMetadata({
        bucket: STORAGE_BUCKETS.CANDIDATE_PHOTOS,
        mimeType: 'image/png',
        sizeBytes: 10 * 1024 * 1024,
      })
    ).toThrow(BadRequestError);

    const key = generateUniqueObjectKey({
      ownerId: 'cand-123',
      category: 'PHOTO',
      extension: 'jpg',
    });
    expect(key).toMatch(/^photo\/\d{4}-\d{2}-\d{2}\/cand-123\/.+\.jpg$/);
  });

  it('reports health status and validates ports', () => {
    expect(
      buildHealthResponse({
        service: 'svc',
        version: '0.2.0',
        checks: { db: { status: 'disconnected' } },
      }).status
    ).toBe('degraded');

    process.env.TEST_PH2_PORT = 'bad';
    expect(() => getPort('TEST_PH2_PORT', 4001)).toThrow(/Invalid port/);
    delete process.env.TEST_PH2_PORT;
  });
});
