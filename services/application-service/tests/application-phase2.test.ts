import crypto from 'node:crypto';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import {
  ConflictError,
  EVENT_TYPES,
  processEventIdempotently,
  relayOutboxBatch,
  type DomainEvent,
  type OutboxRecord,
} from '@parikshahub/shared';
import { createApp } from '../src/app';
import type {
  ApplicationRecord,
  ApplicationRepository,
  ApplicationStatus,
  ApplicationTx,
  CandidateRecord,
  PaymentRecord,
  PaymentWebhookRecord,
} from '../src/repositories/application.repository';
import { createLogger } from '@parikshahub/shared';

/**
 * Transactional in-memory repository test double enforcing the same unique &
 * partial-unique constraints as the PostgreSQL migration SQL so all 10 Phase 2
 * scenarios can be verified offline when Docker/PostgreSQL is unavailable.
 *
 * NOTE: Live PostgreSQL constraint execution still requires a running Postgres server.
 */
class TransactionalTestRepository implements ApplicationRepository {
  candidates = new Map<string, CandidateRecord>();
  applications = new Map<string, ApplicationRecord>();
  payments = new Map<string, PaymentRecord>();
  webhooks = new Map<string, PaymentWebhookRecord>();
  outbox: OutboxRecord[] = [];
  failNextOutbox = false;

  async withTransaction<T>(fn: (tx: ApplicationTx) => Promise<T>): Promise<T> {
    // Snapshot state for true atomic rollback on thrown error
    const snapCandidates = structuredClone(this.candidates);
    const snapApplications = structuredClone(this.applications);
    const snapPayments = structuredClone(this.payments);
    const snapWebhooks = structuredClone(this.webhooks);
    const snapOutbox = structuredClone(this.outbox);

    const tx: ApplicationTx = {
      createCandidate: async (input) => {
        for (const c of this.candidates.values()) {
          if (c.email === input.email || c.phone === input.phone) {
            throw new ConflictError('Duplicate email or phone');
          }
        }
        const id = crypto.randomUUID();
        const now = new Date();
        const record: CandidateRecord = {
          id,
          registrationNo: input.registrationNo,
          email: input.email,
          phone: input.phone,
          isActive: true,
          createdAt: now,
          updatedAt: now,
          profile: {
            id: crypto.randomUUID(),
            candidateId: id,
            fullName: input.profile.fullName,
            fatherOrGuardian: input.profile.fatherOrGuardian ?? null,
            dateOfBirth: input.profile.dateOfBirth,
            gender: input.profile.gender,
            category: input.profile.category,
            nationality: input.profile.nationality,
            addressLine1: input.profile.addressLine1,
            addressLine2: input.profile.addressLine2 ?? null,
            city: input.profile.city,
            state: input.profile.state,
            postalCode: input.profile.postalCode,
          },
        };
        this.candidates.set(id, record);
        return record;
      },
      findCandidateById: async (id) => this.candidates.get(id) ?? null,
      updateCandidate: async (id, input) => {
        const existing = this.candidates.get(id)!;
        const updated: CandidateRecord = {
          ...existing,
          ...(input.phone ? { phone: input.phone } : {}),
          updatedAt: new Date(),
          profile: existing.profile
            ? { ...existing.profile, ...(input.profile ?? {}) }
            : null,
        };
        this.candidates.set(id, updated);
        return updated;
      },
      createApplication: async (input) => {
        for (const a of this.applications.values()) {
          if (a.candidateId === input.candidateId && a.examCycleCode === input.examCycleCode) {
            throw new ConflictError('Duplicate application for exam cycle');
          }
        }
        const id = crypto.randomUUID();
        const now = new Date();
        const record: ApplicationRecord = {
          id,
          applicationNo: input.applicationNo,
          examCycleCode: input.examCycleCode,
          candidateId: input.candidateId,
          status: input.status,
          feeAmountPaise: input.feeAmountPaise,
          feeWaived: input.feeWaived,
          submittedAt: now,
          approvedAt: input.approvedAt,
          createdAt: now,
          updatedAt: now,
          preferences: input.preferences.map((p) => ({ id: crypto.randomUUID(), ...p })),
          accessibility: input.accessibility
            ? {
                ...input.accessibility,
                accommodationNotes: input.accessibility.accommodationNotes ?? null,
              }
            : null,
          feeWaiver: input.feeWaiver ? { id: crypto.randomUUID(), ...input.feeWaiver } : null,
        };
        this.applications.set(id, record);
        return record;
      },
      findApplicationById: async (id) => this.applications.get(id) ?? null,
      findApplicationByCandidateAndCycle: async (candidateId, examCycleCode) => {
        for (const a of this.applications.values()) {
          if (a.candidateId === candidateId && a.examCycleCode === examCycleCode) return a;
        }
        return null;
      },
      updateApplicationStatus: async (id, status, approvedAt) => {
        const existing = this.applications.get(id)!;
        const updated = {
          ...existing,
          status,
          ...(approvedAt !== undefined ? { approvedAt } : {}),
          updatedAt: new Date(),
        };
        this.applications.set(id, updated);
        return updated;
      },
      listApplications: async (params) => this.listApplications(params),
      findPaymentById: async (id) => this.payments.get(id) ?? null,
      findPaymentByIdempotencyKey: async (key) => {
        for (const p of this.payments.values()) {
          if (p.idempotencyKey === key) return p;
        }
        return null;
      },
      findPaymentByGatewayOrderId: async (orderId) => {
        for (const p of this.payments.values()) {
          if (p.gatewayOrderId === orderId) return p;
        }
        return null;
      },
      findSucceededPaymentByApplication: async (applicationId) => {
        for (const p of this.payments.values()) {
          if (p.applicationId === applicationId && p.status === 'SUCCEEDED') return p;
        }
        return null;
      },
      createPayment: async (input) => {
        const id = crypto.randomUUID();
        const now = new Date();
        const record: PaymentRecord = {
          id,
          applicationId: input.applicationId,
          idempotencyKey: input.idempotencyKey,
          amountInMinorUnits: input.amountInMinorUnits,
          currency: 'INR',
          status: 'INITIATED',
          gatewayProvider: input.gatewayProvider,
          gatewayOrderId: input.gatewayOrderId,
          gatewayPaymentId: null,
          failureReason: null,
          confirmedAt: null,
          createdAt: now,
          updatedAt: now,
          transactions: [
            {
              id: crypto.randomUUID(),
              paymentId: id,
              eventType: 'PAYMENT_INITIATED',
              previousStatus: null,
              newStatus: 'INITIATED',
              amountInMinorUnits: input.amountInMinorUnits,
              gatewayReference: input.gatewayOrderId,
              createdAt: now,
            },
          ],
        };
        this.payments.set(id, record);
        return record;
      },
      updatePaymentStatus: async (input) => {
        // Enforce partial unique index `payment_one_success_per_application`
        const existing = this.payments.get(input.paymentId)!;
        if (input.newStatus === 'SUCCEEDED') {
          for (const p of this.payments.values()) {
            if (p.applicationId === existing.applicationId && p.id !== existing.id && p.status === 'SUCCEEDED') {
              throw new ConflictError('payment_one_success_per_application violated');
            }
          }
        }
        const updated: PaymentRecord = {
          ...existing,
          status: input.newStatus,
          gatewayPaymentId: input.gatewayPaymentId ?? existing.gatewayPaymentId,
          failureReason: input.failureReason ?? existing.failureReason,
          confirmedAt: input.confirmedAt ?? existing.confirmedAt,
          updatedAt: new Date(),
          transactions: [
            ...existing.transactions,
            {
              id: crypto.randomUUID(),
              paymentId: existing.id,
              eventType: input.eventType,
              previousStatus: input.previousStatus,
              newStatus: input.newStatus,
              amountInMinorUnits: input.amountInMinorUnits,
              gatewayReference: input.gatewayReference ?? null,
              createdAt: new Date(),
            },
          ],
        };
        this.payments.set(existing.id, updated);
        return updated;
      },
      findWebhookByEventId: async (gatewayEventId) => this.webhooks.get(gatewayEventId) ?? null,
      recordWebhookEvent: async (input) => {
        if (this.webhooks.has(input.gatewayEventId)) {
          throw new ConflictError('Duplicate gatewayEventId');
        }
        const rec: PaymentWebhookRecord = {
          id: crypto.randomUUID(),
          ...input,
          receivedAt: new Date(),
          processedAt: new Date(),
        };
        this.webhooks.set(input.gatewayEventId, rec);
        return rec;
      },
      enqueueOutboxEvent: async (event: DomainEvent) => {
        if (this.failNextOutbox) {
          this.failNextOutbox = false;
          throw new Error('Simulated outbox persistence failure');
        }
        this.outbox.push({
          id: crypto.randomUUID(),
          eventId: event.eventId,
          eventType: event.eventType,
          eventVersion: event.eventVersion,
          aggregateId: event.aggregateId,
          correlationId: event.correlationId,
          payload: event.payload,
          occurredAt: new Date(event.occurredAt),
          attempts: 0,
        });
      },
    };

    try {
      return await fn(tx);
    } catch (err) {
      this.candidates = snapCandidates;
      this.applications = snapApplications;
      this.payments = snapPayments;
      this.webhooks = snapWebhooks;
      this.outbox = snapOutbox;
      throw err;
    }
  }

  async findCandidateById(id: string) {
    return this.candidates.get(id) ?? null;
  }
  async findApplicationById(id: string) {
    return this.applications.get(id) ?? null;
  }
  async listApplications(params: {
    page: number;
    pageSize: number;
    examCycleCode?: string;
    status?: ApplicationStatus;
    candidateId?: string;
  }) {
    const items = [...this.applications.values()].filter((a) => {
      if (params.examCycleCode && a.examCycleCode !== params.examCycleCode) return false;
      if (params.status && a.status !== params.status) return false;
      if (params.candidateId && a.candidateId !== params.candidateId) return false;
      return true;
    });
    const start = (params.page - 1) * params.pageSize;
    return { items: items.slice(start, start + params.pageSize), total: items.length };
  }
  async findPaymentById(id: string) {
    return this.payments.get(id) ?? null;
  }
}

const sampleCandidatePayload = (email = 'ananya@example.com', phone = '9876543210') => ({
  email,
  phone,
  profile: {
    fullName: 'Ananya Deshmukh',
    dateOfBirth: '1999-05-14',
    gender: 'FEMALE',
    category: 'GENERAL',
    nationality: 'Indian',
    addressLine1: '12 MG Road',
    city: 'Pune',
    state: 'Maharashtra',
    postalCode: '411001',
  },
});

const threePreferences = [
  { preferenceOrder: 1, districtCode: 'MH-PUN', districtName: 'Pune' },
  { preferenceOrder: 2, districtCode: 'KA-BLR', districtName: 'Bengaluru Urban' },
  { preferenceOrder: 3, districtCode: 'TS-HYD', districtName: 'Hyderabad' },
];

describe('Application & Payment Service — Phase 2 Core Flows', () => {
  it('1. registers candidate with masked PII and emits CandidateRegistered outbox event', async () => {
    const repo = new TransactionalTestRepository();
    const app = createApp({ repository: repo });

    const res = await request(app).post('/api/candidates').send(sampleCandidatePayload());
    expect(res.status).toBe(201);
    expect(res.body.data.registrationNo).toMatch(/^REG-/);
    expect(res.body.data.emailMasked).toBe('an***@example.com');
    expect(res.body.data.phoneMasked).toBe('******3210');
    expect(repo.outbox[0]?.eventType).toBe(EVENT_TYPES.CANDIDATE_REGISTERED);

    const getRes = await request(app).get(`/api/candidates/${res.body.data.id}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.email).toBeUndefined();
  });

  it('2 & 3. creates application with 3 distinct districts and prevents duplicates', async () => {
    const repo = new TransactionalTestRepository();
    const app = createApp({ repository: repo });
    const cand = (await request(app).post('/api/candidates').send(sampleCandidatePayload())).body.data;

    const created = await request(app).post('/api/applications').send({
      candidateId: cand.id,
      examCycleCode: 'CSE-2026',
      preferences: threePreferences,
      accessibility: { isPwbd: true, requiresGroundFloor: true, requiresScribe: true, requiresExtraTime: true },
    });
    expect(created.status).toBe(201);
    expect(created.body.data.feeAmountPaise).toBe(50000);
    expect(created.body.data.status).toBe('PAYMENT_PENDING');

    const duplicate = await request(app).post('/api/applications').send({
      candidateId: cand.id,
      examCycleCode: 'CSE-2026',
      preferences: threePreferences,
    });
    expect(duplicate.status).toBe(409);
  });

  it('4, 5 & 6. handles idempotent payment initiation, duplicate webhook, and late callbacks', async () => {
    const repo = new TransactionalTestRepository();
    const app = createApp({ repository: repo });
    const cand = (await request(app).post('/api/candidates').send(sampleCandidatePayload())).body.data;
    const application = (
      await request(app).post('/api/applications').send({
        candidateId: cand.id,
        examCycleCode: 'CSE-2026',
        preferences: threePreferences,
      })
    ).body.data;

    // 4. Payment initiation + idempotency replay
    const init1 = await request(app).post('/api/payments/initiate').send({
      applicationId: application.id,
      idempotencyKey: 'idem-key-0001',
    });
    expect(init1.status).toBe(201);
    const payment1 = init1.body.data.payment;

    const initReplay = await request(app).post('/api/payments/initiate').send({
      applicationId: application.id,
      idempotencyKey: 'idem-key-0001',
    });
    expect(initReplay.status).toBe(200);
    expect(initReplay.body.data.idempotentReplay).toBe(true);
    expect(initReplay.body.data.payment.id).toBe(payment1.id);

    // Initiate a second distinct attempt before callback
    const init2 = await request(app).post('/api/payments/initiate').send({
      applicationId: application.id,
      idempotencyKey: 'idem-key-0002',
    });
    const payment2 = init2.body.data.payment;

    // Confirm payment1 via webhook
    const wh1 = await request(app).post('/api/payments/webhook').send({
      gatewayEventId: 'evt_gw_001',
      gatewayOrderId: payment1.gatewayOrderId,
      gatewayPaymentId: 'pay_gw_001',
      eventType: 'payment.succeeded',
      amountInMinorUnits: 50000,
    });
    expect(wh1.status).toBe(200);
    expect(wh1.body.data.outcome).toBe('PAYMENT_CONFIRMED');

    // 5. Duplicate callback with same gatewayEventId is safely ignored
    const whDup = await request(app).post('/api/payments/webhook').send({
      gatewayEventId: 'evt_gw_001',
      gatewayOrderId: payment1.gatewayOrderId,
      eventType: 'payment.succeeded',
      amountInMinorUnits: 50000,
    });
    expect(whDup.status).toBe(200);
    expect(whDup.body.data.duplicate).toBe(true);

    // 6a. Late failure callback for already-succeeded payment is ignored
    const whLateFail = await request(app).post('/api/payments/webhook').send({
      gatewayEventId: 'evt_gw_002_late_fail',
      gatewayOrderId: payment1.gatewayOrderId,
      eventType: 'payment.failed',
      amountInMinorUnits: 50000,
    });
    expect(whLateFail.status).toBe(200);
    expect(whLateFail.body.data.outcome).toBe('IGNORED_ALREADY_SUCCEEDED');

    // 6b. Late success callback on a SECOND payment attempt is blocked with 409 Conflict
    const whSecondSuccess = await request(app).post('/api/payments/webhook').send({
      gatewayEventId: 'evt_gw_003_second_pay',
      gatewayOrderId: payment2.gatewayOrderId,
      eventType: 'payment.succeeded',
      amountInMinorUnits: 50000,
    });
    expect(whSecondSuccess.status).toBe(409);

    const paymentDetails = await request(app).get(`/api/payments/${payment1.id}`);
    expect(paymentDetails.body.data.status).toBe('SUCCEEDED');
    expect(paymentDetails.body.data.transactions).toHaveLength(2);
  });

  it('7. handles full fee waiver and blocks payment initiation', async () => {
    const repo = new TransactionalTestRepository();
    const app = createApp({ repository: repo });
    const cand = (await request(app).post('/api/candidates').send(sampleCandidatePayload('waived@example.com', '9999988888'))).body.data;

    const appRes = await request(app).post('/api/applications').send({
      candidateId: cand.id,
      examCycleCode: 'CSE-2026',
      preferences: threePreferences,
      feeWaiver: { reason: 'SC/ST Full Exemption', waiverCode: 'EXMPT-2026' },
    });
    expect(appRes.status).toBe(201);
    expect(appRes.body.data.feeWaived).toBe(true);
    expect(appRes.body.data.feeAmountPaise).toBe(0);
    expect(appRes.body.data.status).toBe('APPROVED');

    const payRes = await request(app).post('/api/payments/initiate').send({
      applicationId: appRes.body.data.id,
      idempotencyKey: 'idem-waived-001',
    });
    expect(payRes.status).toBe(409);
  });

  it('8. rolls back database transaction when outbox insertion fails', async () => {
    const repo = new TransactionalTestRepository();
    const app = createApp({ repository: repo });
    repo.failNextOutbox = true;

    const res = await request(app).post('/api/candidates').send(sampleCandidatePayload('rollback@example.com', '9111122222'));
    expect(res.status).toBe(500);
    expect(repo.candidates.size).toBe(0);
    expect(repo.outbox).toHaveLength(0);
  });

  it('9 & 10. publishes outbox events and deduplicates repeated consumer delivery', async () => {
    const repo = new TransactionalTestRepository();
    const app = createApp({ repository: repo });
    await request(app).post('/api/candidates').send(sampleCandidatePayload('events@example.com', '9222233333'));
    expect(repo.outbox).toHaveLength(1);

    const published: DomainEvent[] = [];
    const relayRes = await relayOutboxBatch({
      logger: createLogger({ service: 'test', writer: () => undefined }),
      store: {
        claimPending: async () => repo.outbox,
        markPublished: async () => undefined,
        markFailed: async () => undefined,
      },
      publisher: {
        publish: async (event) => {
          published.push(event);
        },
      },
    });
    expect(relayRes).toEqual({ claimed: 1, published: 1, failed: 0 });

    const seen = new Set<string>();
    let runs = 0;
    const inbox = {
      hasProcessed: async (id: string, c: string) => seen.has(`${c}:${id}`),
      markProcessed: async (id: string, _t: string, c: string) => {
        seen.add(`${c}:${id}`);
      },
    };
    const r1 = await processEventIdempotently({
      event: published[0]!,
      consumerName: 'audit-consumer',
      inbox,
      handler: async () => {
        runs += 1;
      },
    });
    const r2 = await processEventIdempotently({
      event: published[0]!,
      consumerName: 'audit-consumer',
      inbox,
      handler: async () => {
        runs += 1;
      },
    });
    expect(r1).toBe('processed');
    expect(r2).toBe('duplicate');
    expect(runs).toBe(1);
  });
});
