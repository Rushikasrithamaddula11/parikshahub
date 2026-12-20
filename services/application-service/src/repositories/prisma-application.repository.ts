import type { DomainEvent } from '@parikshahub/shared';
import { ConflictError, ServiceUnavailableError } from '@parikshahub/shared';
import { PrismaClient, Prisma } from '../generated/prisma-client';
import type {
  ApplicationRecord,
  ApplicationRepository,
  ApplicationStatus,
  ApplicationTx,
  CandidateRecord,
  CreateApplicationInput,
  CreateCandidateInput,
  PaymentRecord,
  PaymentStatus,
  PaymentWebhookRecord,
  UpdateCandidateInput,
} from './application.repository';

function mapCandidate(
  row: Prisma.CandidateGetPayload<{ include: { profile: true } }>
): CandidateRecord {
  return {
    id: row.id,
    registrationNo: row.registrationNo,
    email: row.email,
    phone: row.phone,
    isActive: row.isActive,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    profile: row.profile
      ? {
          id: row.profile.id,
          candidateId: row.profile.candidateId,
          fullName: row.profile.fullName,
          fatherOrGuardian: row.profile.fatherOrGuardian,
          dateOfBirth: row.profile.dateOfBirth.toISOString().slice(0, 10),
          gender: row.profile.gender,
          category: row.profile.category,
          nationality: row.profile.nationality,
          addressLine1: row.profile.addressLine1,
          addressLine2: row.profile.addressLine2,
          city: row.profile.city,
          state: row.profile.state,
          postalCode: row.profile.postalCode,
        }
      : null,
  };
}

function mapApplication(
  row: Prisma.ApplicationGetPayload<{
    include: { preferences: true; accessibility: true; feeWaiver: true };
  }>
): ApplicationRecord {
  return {
    id: row.id,
    applicationNo: row.applicationNo,
    examCycleCode: row.examCycleCode,
    candidateId: row.candidateId,
    status: row.status,
    feeAmountPaise: row.feeAmountPaise,
    feeWaived: row.feeWaived,
    submittedAt: row.submittedAt,
    approvedAt: row.approvedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    preferences: row.preferences
      .map((p) => ({
        id: p.id,
        preferenceOrder: p.preferenceOrder,
        districtCode: p.districtCode,
        districtName: p.districtName,
      }))
      .sort((a, b) => a.preferenceOrder - b.preferenceOrder),
    accessibility: row.accessibility
      ? {
          isPwbd: row.accessibility.isPwbd,
          requiresGroundFloor: row.accessibility.requiresGroundFloor,
          requiresScribe: row.accessibility.requiresScribe,
          requiresExtraTime: row.accessibility.requiresExtraTime,
          accommodationNotes: row.accessibility.accommodationNotes,
        }
      : null,
    feeWaiver: row.feeWaiver
      ? {
          id: row.feeWaiver.id,
          reason: row.feeWaiver.reason,
          waiverCode: row.feeWaiver.waiverCode,
          waivedAmountPaise: row.feeWaiver.waivedAmountPaise,
          status: row.feeWaiver.status,
          approvedAt: row.feeWaiver.approvedAt,
        }
      : null,
  };
}

function mapPayment(
  row: Prisma.PaymentGetPayload<{ include: { transactions: true } }>
): PaymentRecord {
  return {
    id: row.id,
    applicationId: row.applicationId,
    idempotencyKey: row.idempotencyKey,
    amountInMinorUnits: row.amountInMinorUnits,
    currency: row.currency,
    status: row.status,
    gatewayProvider: row.gatewayProvider,
    gatewayOrderId: row.gatewayOrderId,
    gatewayPaymentId: row.gatewayPaymentId,
    failureReason: row.failureReason,
    confirmedAt: row.confirmedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    transactions: row.transactions.map((t) => ({
      id: t.id,
      paymentId: t.paymentId,
      eventType: t.eventType,
      previousStatus: t.previousStatus,
      newStatus: t.newStatus,
      amountInMinorUnits: t.amountInMinorUnits,
      gatewayReference: t.gatewayReference,
      createdAt: t.createdAt,
    })),
  };
}

function handlePrismaError(err: unknown): never {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      throw new ConflictError('A record with the same unique identifier already exists', {
        target: err.meta?.target,
      });
    }
  }
  throw err;
}

function createTxAdapter(tx: Prisma.TransactionClient): ApplicationTx {
  return {
    async createCandidate(input: CreateCandidateInput): Promise<CandidateRecord> {
      try {
        const created = await tx.candidate.create({
          data: {
            registrationNo: input.registrationNo,
            email: input.email,
            phone: input.phone,
            profile: {
              create: {
                fullName: input.profile.fullName,
                fatherOrGuardian: input.profile.fatherOrGuardian,
                dateOfBirth: new Date(`${input.profile.dateOfBirth}T00:00:00.000Z`),
                gender: input.profile.gender,
                category: input.profile.category,
                nationality: input.profile.nationality,
                addressLine1: input.profile.addressLine1,
                addressLine2: input.profile.addressLine2,
                city: input.profile.city,
                state: input.profile.state,
                postalCode: input.profile.postalCode,
              },
            },
          },
          include: { profile: true },
        });
        return mapCandidate(created);
      } catch (err) {
        return handlePrismaError(err);
      }
    },

    async findCandidateById(id: string): Promise<CandidateRecord | null> {
      const row = await tx.candidate.findUnique({ where: { id }, include: { profile: true } });
      return row ? mapCandidate(row) : null;
    },

    async updateCandidate(id: string, input: UpdateCandidateInput): Promise<CandidateRecord> {
      try {
        const updated = await tx.candidate.update({
          where: { id },
          data: {
            ...(input.phone ? { phone: input.phone } : {}),
            ...(input.profile ? { profile: { update: input.profile } } : {}),
          },
          include: { profile: true },
        });
        return mapCandidate(updated);
      } catch (err) {
        return handlePrismaError(err);
      }
    },

    async createApplication(input: CreateApplicationInput): Promise<ApplicationRecord> {
      try {
        const created = await tx.application.create({
          data: {
            applicationNo: input.applicationNo,
            candidateId: input.candidateId,
            examCycleCode: input.examCycleCode,
            status: input.status,
            feeAmountPaise: input.feeAmountPaise,
            feeWaived: input.feeWaived,
            approvedAt: input.approvedAt,
            preferences: {
              create: input.preferences,
            },
            ...(input.accessibility ? { accessibility: { create: input.accessibility } } : {}),
            ...(input.feeWaiver ? { feeWaiver: { create: input.feeWaiver } } : {}),
          },
          include: { preferences: true, accessibility: true, feeWaiver: true },
        });
        return mapApplication(created);
      } catch (err) {
        return handlePrismaError(err);
      }
    },

    async findApplicationById(id: string): Promise<ApplicationRecord | null> {
      const row = await tx.application.findUnique({
        where: { id },
        include: { preferences: true, accessibility: true, feeWaiver: true },
      });
      return row ? mapApplication(row) : null;
    },

    async findApplicationByCandidateAndCycle(
      candidateId: string,
      examCycleCode: string
    ): Promise<ApplicationRecord | null> {
      const row = await tx.application.findUnique({
        where: { candidateId_examCycleCode: { candidateId, examCycleCode } },
        include: { preferences: true, accessibility: true, feeWaiver: true },
      });
      return row ? mapApplication(row) : null;
    },

    async updateApplicationStatus(
      id: string,
      status: ApplicationStatus,
      approvedAt?: Date | null
    ): Promise<ApplicationRecord> {
      const row = await tx.application.update({
        where: { id },
        data: { status, ...(approvedAt !== undefined ? { approvedAt } : {}) },
        include: { preferences: true, accessibility: true, feeWaiver: true },
      });
      return mapApplication(row);
    },

    async listApplications(params) {
      const where: Prisma.ApplicationWhereInput = {
        ...(params.examCycleCode ? { examCycleCode: params.examCycleCode } : {}),
        ...(params.status ? { status: params.status } : {}),
        ...(params.candidateId ? { candidateId: params.candidateId } : {}),
      };
      const [rows, total] = await Promise.all([
        tx.application.findMany({
          where,
          include: { preferences: true, accessibility: true, feeWaiver: true },
          orderBy: { submittedAt: 'desc' },
          skip: (params.page - 1) * params.pageSize,
          take: params.pageSize,
        }),
        tx.application.count({ where }),
      ]);
      return { items: rows.map(mapApplication), total };
    },

    async findPaymentById(id: string): Promise<PaymentRecord | null> {
      const row = await tx.payment.findUnique({
        where: { id },
        include: { transactions: { orderBy: { createdAt: 'asc' } } },
      });
      return row ? mapPayment(row) : null;
    },

    async findPaymentByIdempotencyKey(idempotencyKey: string): Promise<PaymentRecord | null> {
      const row = await tx.payment.findUnique({
        where: { idempotencyKey },
        include: { transactions: { orderBy: { createdAt: 'asc' } } },
      });
      return row ? mapPayment(row) : null;
    },

    async findPaymentByGatewayOrderId(gatewayOrderId: string): Promise<PaymentRecord | null> {
      const row = await tx.payment.findUnique({
        where: { gatewayOrderId },
        include: { transactions: { orderBy: { createdAt: 'asc' } } },
      });
      return row ? mapPayment(row) : null;
    },

    async findSucceededPaymentByApplication(applicationId: string): Promise<PaymentRecord | null> {
      const row = await tx.payment.findFirst({
        where: { applicationId, status: 'SUCCEEDED' },
        include: { transactions: { orderBy: { createdAt: 'asc' } } },
      });
      return row ? mapPayment(row) : null;
    },

    async createPayment(input): Promise<PaymentRecord> {
      try {
        const created = await tx.payment.create({
          data: {
            applicationId: input.applicationId,
            idempotencyKey: input.idempotencyKey,
            amountInMinorUnits: input.amountInMinorUnits,
            currency: 'INR',
            status: 'INITIATED',
            gatewayProvider: input.gatewayProvider,
            gatewayOrderId: input.gatewayOrderId,
            transactions: {
              create: {
                eventType: 'PAYMENT_INITIATED',
                previousStatus: null,
                newStatus: 'INITIATED',
                amountInMinorUnits: input.amountInMinorUnits,
                gatewayReference: input.gatewayOrderId,
              },
            },
          },
          include: { transactions: true },
        });
        return mapPayment(created);
      } catch (err) {
        return handlePrismaError(err);
      }
    },

    async updatePaymentStatus(input: {
      paymentId: string;
      previousStatus: PaymentStatus;
      newStatus: PaymentStatus;
      eventType: string;
      amountInMinorUnits: number;
      gatewayPaymentId?: string;
      gatewayReference?: string;
      failureReason?: string;
      confirmedAt?: Date;
    }): Promise<PaymentRecord> {
      try {
        const updated = await tx.payment.update({
          where: { id: input.paymentId },
          data: {
            status: input.newStatus,
            ...(input.gatewayPaymentId ? { gatewayPaymentId: input.gatewayPaymentId } : {}),
            ...(input.failureReason ? { failureReason: input.failureReason } : {}),
            ...(input.confirmedAt ? { confirmedAt: input.confirmedAt } : {}),
            transactions: {
              create: {
                eventType: input.eventType,
                previousStatus: input.previousStatus,
                newStatus: input.newStatus,
                amountInMinorUnits: input.amountInMinorUnits,
                gatewayReference: input.gatewayReference,
              },
            },
          },
          include: { transactions: { orderBy: { createdAt: 'asc' } } },
        });
        return mapPayment(updated);
      } catch (err) {
        return handlePrismaError(err);
      }
    },

    async findWebhookByEventId(gatewayEventId: string): Promise<PaymentWebhookRecord | null> {
      const row = await tx.paymentWebhookEvent.findUnique({ where: { gatewayEventId } });
      return row
        ? {
            id: row.id,
            paymentId: row.paymentId,
            gatewayProvider: row.gatewayProvider,
            gatewayEventId: row.gatewayEventId,
            signatureValid: row.signatureValid,
            eventType: row.eventType,
            payloadHash: row.payloadHash,
            payload: row.payload as Record<string, unknown>,
            processingStatus: row.processingStatus,
            receivedAt: row.receivedAt,
            processedAt: row.processedAt,
          }
        : null;
    },

    async recordWebhookEvent(input): Promise<PaymentWebhookRecord> {
      try {
        const row = await tx.paymentWebhookEvent.create({
          data: {
            paymentId: input.paymentId,
            gatewayProvider: input.gatewayProvider,
            gatewayEventId: input.gatewayEventId,
            signatureValid: input.signatureValid,
            eventType: input.eventType,
            payloadHash: input.payloadHash,
            payload: input.payload as Prisma.InputJsonValue,
            processingStatus: input.processingStatus,
            processedAt: new Date(),
          },
        });
        return {
          id: row.id,
          paymentId: row.paymentId,
          gatewayProvider: row.gatewayProvider,
          gatewayEventId: row.gatewayEventId,
          signatureValid: row.signatureValid,
          eventType: row.eventType,
          payloadHash: row.payloadHash,
          payload: row.payload as Record<string, unknown>,
          processingStatus: row.processingStatus,
          receivedAt: row.receivedAt,
          processedAt: row.processedAt,
        };
      } catch (err) {
        return handlePrismaError(err);
      }
    },

    async enqueueOutboxEvent(event: DomainEvent): Promise<void> {
      await tx.outboxEvent.create({
        data: {
          eventId: event.eventId,
          eventType: event.eventType,
          eventVersion: event.eventVersion,
          aggregateId: event.aggregateId,
          correlationId: event.correlationId,
          payload: event.payload as Prisma.InputJsonValue,
          occurredAt: new Date(event.occurredAt),
        },
      });
    },
  };
}

export class PrismaApplicationRepository implements ApplicationRepository {
  constructor(private readonly prisma: PrismaClient | null) {}

  private requireClient(): PrismaClient {
    if (!this.prisma) {
      throw new ServiceUnavailableError(
        'PostgreSQL DATABASE_URL is not configured for application-service'
      );
    }
    return this.prisma;
  }

  async withTransaction<T>(fn: (tx: ApplicationTx) => Promise<T>): Promise<T> {
    const prisma = this.requireClient();
    return prisma.$transaction((tx) => fn(createTxAdapter(tx)));
  }

  async findCandidateById(id: string): Promise<CandidateRecord | null> {
    const row = await this.requireClient().candidate.findUnique({
      where: { id },
      include: { profile: true },
    });
    return row ? mapCandidate(row) : null;
  }

  async findApplicationById(id: string): Promise<ApplicationRecord | null> {
    const row = await this.requireClient().application.findUnique({
      where: { id },
      include: { preferences: true, accessibility: true, feeWaiver: true },
    });
    return row ? mapApplication(row) : null;
  }

  async listApplications(params: {
    page: number;
    pageSize: number;
    examCycleCode?: string;
    status?: ApplicationStatus;
    candidateId?: string;
  }): Promise<{ items: ApplicationRecord[]; total: number }> {
    const prisma = this.requireClient();
    const where: Prisma.ApplicationWhereInput = {
      ...(params.examCycleCode ? { examCycleCode: params.examCycleCode } : {}),
      ...(params.status ? { status: params.status } : {}),
      ...(params.candidateId ? { candidateId: params.candidateId } : {}),
    };
    const [rows, total] = await Promise.all([
      prisma.application.findMany({
        where,
        include: { preferences: true, accessibility: true, feeWaiver: true },
        orderBy: { submittedAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      prisma.application.count({ where }),
    ]);
    return { items: rows.map(mapApplication), total };
  }

  async findPaymentById(id: string): Promise<PaymentRecord | null> {
    const row = await this.requireClient().payment.findUnique({
      where: { id },
      include: { transactions: { orderBy: { createdAt: 'asc' } } },
    });
    return row ? mapPayment(row) : null;
  }
}
