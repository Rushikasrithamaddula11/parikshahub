import crypto from 'node:crypto';
import {
  BadRequestError,
  ConflictError,
  EVENT_TYPES,
  NotFoundError,
  createDomainEvent,
} from '@parikshahub/shared';
import type {
  ApplicationRecord,
  ApplicationRepository,
  ApplicationStatus,
  CandidateRecord,
  PaymentRecord,
} from '../repositories/application.repository';

export const STANDARD_APPLICATION_FEE_PAISE = 50_000; // ₹500.00

function generateReference(prefix: string): string {
  const year = new Date().getUTCFullYear();
  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `${prefix}-${year}-${suffix}`;
}

/** Masks sensitive fields before returning candidate details to API consumers. */
export function toPublicCandidate(record: CandidateRecord) {
  const [local = '', domain = ''] = record.email.split('@');
  const maskedEmail =
    local.length > 2 ? `${local.slice(0, 2)}***@${domain}` : `***@${domain}`;
  const maskedPhone =
    record.phone.length >= 4 ? `******${record.phone.slice(-4)}` : '******';

  return {
    id: record.id,
    registrationNo: record.registrationNo,
    emailMasked: maskedEmail,
    phoneMasked: maskedPhone,
    isActive: record.isActive,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    profile: record.profile
      ? {
          fullName: record.profile.fullName,
          dateOfBirth: record.profile.dateOfBirth,
          gender: record.profile.gender,
          category: record.profile.category,
          nationality: record.profile.nationality,
          city: record.profile.city,
          state: record.profile.state,
          postalCode: record.profile.postalCode,
        }
      : null,
  };
}

export class ApplicationDomainService {
  constructor(private readonly repository: ApplicationRepository) {}

  async registerCandidate(
    input: {
      email: string;
      phone: string;
      profile: {
        fullName: string;
        fatherOrGuardian?: string;
        dateOfBirth: string;
        gender: 'MALE' | 'FEMALE' | 'OTHER' | 'UNDISCLOSED';
        category: 'GENERAL' | 'OBC_NCL' | 'SC' | 'ST' | 'EWS';
        nationality: string;
        addressLine1: string;
        addressLine2?: string;
        city: string;
        state: string;
        postalCode: string;
      };
    },
    correlationId: string
  ) {
    const candidate = await this.repository.withTransaction(async (tx) => {
      const created = await tx.createCandidate({
        registrationNo: generateReference('REG'),
        email: input.email.toLowerCase(),
        phone: input.phone,
        profile: input.profile,
      });

      await tx.enqueueOutboxEvent(
        createDomainEvent({
          eventType: EVENT_TYPES.CANDIDATE_REGISTERED,
          aggregateId: created.id,
          correlationId,
          producer: 'application-service',
          payload: {
            candidateId: created.id,
            registrationNo: created.registrationNo,
            category: created.profile?.category ?? 'GENERAL',
          },
        })
      );

      return created;
    });

    return toPublicCandidate(candidate);
  }

  async getCandidate(id: string) {
    const candidate = await this.repository.findCandidateById(id);
    if (!candidate) {
      throw new NotFoundError('Candidate not found');
    }
    return toPublicCandidate(candidate);
  }

  async updateCandidate(
    id: string,
    input: {
      phone?: string;
      profile?: Partial<{
        fullName: string;
        fatherOrGuardian: string;
        gender: 'MALE' | 'FEMALE' | 'OTHER' | 'UNDISCLOSED';
        addressLine1: string;
        addressLine2: string;
        city: string;
        state: string;
        postalCode: string;
      }>;
    }
  ) {
    const updated = await this.repository.withTransaction(async (tx) => {
      const existing = await tx.findCandidateById(id);
      if (!existing) {
        throw new NotFoundError('Candidate not found');
      }
      return tx.updateCandidate(id, input);
    });
    return toPublicCandidate(updated);
  }

  async submitApplication(
    input: {
      candidateId: string;
      examCycleCode: string;
      preferences: Array<{
        preferenceOrder: number;
        districtCode: string;
        districtName: string;
      }>;
      accessibility?: {
        isPwbd: boolean;
        requiresGroundFloor: boolean;
        requiresScribe: boolean;
        requiresExtraTime: boolean;
        accommodationNotes?: string;
      };
      feeWaiver?: {
        reason: string;
        waiverCode: string;
      };
    },
    correlationId: string
  ): Promise<ApplicationRecord> {
    return this.repository.withTransaction(async (tx) => {
      const candidate = await tx.findCandidateById(input.candidateId);
      if (!candidate) {
        throw new NotFoundError('Candidate does not exist');
      }

      const existing = await tx.findApplicationByCandidateAndCycle(
        input.candidateId,
        input.examCycleCode
      );
      if (existing) {
        throw new ConflictError(
          `Candidate already has an application (${existing.applicationNo}) for ${input.examCycleCode}`
        );
      }

      const isWaived = Boolean(input.feeWaiver);
      const now = new Date();
      const application = await tx.createApplication({
        applicationNo: generateReference('PH'),
        candidateId: input.candidateId,
        examCycleCode: input.examCycleCode,
        status: isWaived ? 'APPROVED' : 'PAYMENT_PENDING',
        feeAmountPaise: isWaived ? 0 : STANDARD_APPLICATION_FEE_PAISE,
        feeWaived: isWaived,
        approvedAt: isWaived ? now : null,
        preferences: [...input.preferences].sort((a, b) => a.preferenceOrder - b.preferenceOrder),
        accessibility: input.accessibility,
        feeWaiver: input.feeWaiver
          ? {
              reason: input.feeWaiver.reason,
              waiverCode: input.feeWaiver.waiverCode,
              waivedAmountPaise: STANDARD_APPLICATION_FEE_PAISE,
              status: 'APPROVED',
              approvedAt: now,
            }
          : undefined,
      });

      const districtCodes = application.preferences.map((p) => p.districtCode);

      await tx.enqueueOutboxEvent(
        createDomainEvent({
          eventType: EVENT_TYPES.APPLICATION_SUBMITTED,
          aggregateId: application.id,
          correlationId,
          producer: 'application-service',
          payload: {
            applicationId: application.id,
            applicationNo: application.applicationNo,
            candidateId: application.candidateId,
            examCycleCode: application.examCycleCode,
            feeWaived: application.feeWaived,
            districtPreferences: districtCodes,
          },
        })
      );

      if (isWaived) {
        await tx.enqueueOutboxEvent(
          createDomainEvent({
            eventType: EVENT_TYPES.APPLICATION_APPROVED,
            aggregateId: application.id,
            correlationId,
            producer: 'application-service',
            payload: {
              applicationId: application.id,
              applicationNo: application.applicationNo,
              candidateId: application.candidateId,
              examCycleCode: application.examCycleCode,
              approvalReason: 'FEE_WAIVED',
              districtPreferences: districtCodes,
              requiresGroundFloor: Boolean(application.accessibility?.requiresGroundFloor),
              requiresScribe: Boolean(application.accessibility?.requiresScribe),
            },
          })
        );
      }

      return application;
    });
  }

  async getApplication(id: string): Promise<ApplicationRecord> {
    const application = await this.repository.findApplicationById(id);
    if (!application) {
      throw new NotFoundError('Application not found');
    }
    return application;
  }

  async listApplications(params: {
    page: number;
    pageSize: number;
    examCycleCode?: string;
    status?: ApplicationStatus;
    candidateId?: string;
  }) {
    return this.repository.listApplications(params);
  }

  async initiatePayment(
    input: {
      applicationId: string;
      idempotencyKey: string;
      gatewayProvider: string;
    },
    correlationId: string
  ): Promise<{ payment: PaymentRecord; idempotentReplay: boolean }> {
    return this.repository.withTransaction(async (tx) => {
      // Idempotency key check first — repeat calls return existing payment cleanly
      const existingByKey = await tx.findPaymentByIdempotencyKey(input.idempotencyKey);
      if (existingByKey) {
        if (existingByKey.applicationId !== input.applicationId) {
          throw new ConflictError('Idempotency key is already bound to a different application');
        }
        return { payment: existingByKey, idempotentReplay: true };
      }

      const application = await tx.findApplicationById(input.applicationId);
      if (!application) {
        throw new NotFoundError('Application not found');
      }

      if (application.feeWaived) {
        throw new ConflictError('Fee is fully waived for this application; payment is not required');
      }

      const alreadyPaid = await tx.findSucceededPaymentByApplication(application.id);
      if (alreadyPaid) {
        throw new ConflictError('Application has already been paid successfully');
      }

      const gatewayOrderId = `ord_${crypto.randomBytes(8).toString('hex')}`;
      const payment = await tx.createPayment({
        applicationId: application.id,
        idempotencyKey: input.idempotencyKey,
        amountInMinorUnits: application.feeAmountPaise,
        gatewayProvider: input.gatewayProvider,
        gatewayOrderId,
      });

      await tx.enqueueOutboxEvent(
        createDomainEvent({
          eventType: EVENT_TYPES.PAYMENT_INITIATED,
          aggregateId: payment.id,
          correlationId,
          producer: 'application-service',
          payload: {
            paymentId: payment.id,
            applicationId: application.id,
            candidateId: application.candidateId,
            amountInMinorUnits: payment.amountInMinorUnits,
            currency: 'INR',
            idempotencyKey: payment.idempotencyKey,
            gatewayOrderId,
          },
        })
      );

      return { payment, idempotentReplay: false };
    });
  }

  async processPaymentWebhook(
    input: {
      gatewayProvider: string;
      gatewayEventId: string;
      gatewayOrderId: string;
      gatewayPaymentId?: string;
      eventType: 'payment.succeeded' | 'payment.failed';
      amountInMinorUnits: number;
      currency: 'INR';
      failureReason?: string;
      signature?: string;
    },
    correlationId: string
  ): Promise<{ outcome: string; paymentId: string | null; duplicate: boolean }> {
    const payloadHash = crypto
      .createHash('sha256')
      .update(JSON.stringify(input))
      .digest('hex');

    return this.repository.withTransaction(async (tx) => {
      // 1. Duplicate webhook prevention via unique gatewayEventId
      const existingWebhook = await tx.findWebhookByEventId(input.gatewayEventId);
      if (existingWebhook) {
        return {
          outcome: 'DUPLICATE_EVENT_IGNORED',
          paymentId: existingWebhook.paymentId,
          duplicate: true,
        };
      }

      // 2. Lookup payment by gateway order reference
      const payment = await tx.findPaymentByGatewayOrderId(input.gatewayOrderId);
      if (!payment) {
        await tx.recordWebhookEvent({
          paymentId: null,
          gatewayProvider: input.gatewayProvider,
          gatewayEventId: input.gatewayEventId,
          signatureValid: true,
          eventType: input.eventType,
          payloadHash,
          payload: input,
          processingStatus: 'ORPHANED_ORDER_NOT_FOUND',
        });
        throw new NotFoundError(`No payment found for gatewayOrderId: ${input.gatewayOrderId}`);
      }

      // 3. Amount verification
      if (input.amountInMinorUnits !== payment.amountInMinorUnits) {
        await tx.recordWebhookEvent({
          paymentId: payment.id,
          gatewayProvider: input.gatewayProvider,
          gatewayEventId: input.gatewayEventId,
          signatureValid: true,
          eventType: input.eventType,
          payloadHash,
          payload: input,
          processingStatus: 'AMOUNT_MISMATCH',
        });
        throw new BadRequestError('Webhook payment amount does not match expected application fee');
      }

      // 4. Late callback & double-success protection
      if (payment.status === 'SUCCEEDED') {
        await tx.recordWebhookEvent({
          paymentId: payment.id,
          gatewayProvider: input.gatewayProvider,
          gatewayEventId: input.gatewayEventId,
          signatureValid: true,
          eventType: input.eventType,
          payloadHash,
          payload: input,
          processingStatus: 'IGNORED_ALREADY_SUCCEEDED',
        });
        return {
          outcome: 'IGNORED_ALREADY_SUCCEEDED',
          paymentId: payment.id,
          duplicate: false,
        };
      }

      const application = await tx.findApplicationById(payment.applicationId);
      if (!application) {
        throw new NotFoundError('Associated application not found');
      }

      if (input.eventType === 'payment.succeeded') {
        // Ensure no OTHER payment for this application already succeeded
        const otherSuccess = await tx.findSucceededPaymentByApplication(application.id);
        if (otherSuccess && otherSuccess.id !== payment.id) {
          await tx.recordWebhookEvent({
            paymentId: payment.id,
            gatewayProvider: input.gatewayProvider,
            gatewayEventId: input.gatewayEventId,
            signatureValid: true,
            eventType: input.eventType,
            payloadHash,
            payload: input,
            processingStatus: 'CONFLICT_ALREADY_PAID_OTHER_PAYMENT',
          });
          throw new ConflictError(
            'Application already has a confirmed payment; refund required for late duplicate payment'
          );
        }

        const now = new Date();
        const updatedPayment = await tx.updatePaymentStatus({
          paymentId: payment.id,
          previousStatus: payment.status,
          newStatus: 'SUCCEEDED',
          eventType: 'WEBHOOK_PAYMENT_CONFIRMED',
          amountInMinorUnits: input.amountInMinorUnits,
          gatewayPaymentId: input.gatewayPaymentId,
          gatewayReference: input.gatewayEventId,
          confirmedAt: now,
        });

        await tx.updateApplicationStatus(application.id, 'APPROVED', now);

        await tx.recordWebhookEvent({
          paymentId: updatedPayment.id,
          gatewayProvider: input.gatewayProvider,
          gatewayEventId: input.gatewayEventId,
          signatureValid: true,
          eventType: input.eventType,
          payloadHash,
          payload: input,
          processingStatus: 'PROCESSED',
        });

        await tx.enqueueOutboxEvent(
          createDomainEvent({
            eventType: EVENT_TYPES.PAYMENT_CONFIRMED,
            aggregateId: updatedPayment.id,
            correlationId,
            producer: 'application-service',
            payload: {
              paymentId: updatedPayment.id,
              applicationId: application.id,
              candidateId: application.candidateId,
              amountInMinorUnits: updatedPayment.amountInMinorUnits,
              currency: 'INR',
              idempotencyKey: updatedPayment.idempotencyKey,
              gatewayReference: input.gatewayPaymentId ?? input.gatewayEventId,
            },
          })
        );

        await tx.enqueueOutboxEvent(
          createDomainEvent({
            eventType: EVENT_TYPES.APPLICATION_APPROVED,
            aggregateId: application.id,
            correlationId,
            producer: 'application-service',
            payload: {
              applicationId: application.id,
              applicationNo: application.applicationNo,
              candidateId: application.candidateId,
              examCycleCode: application.examCycleCode,
              approvalReason: 'PAYMENT_CONFIRMED',
              districtPreferences: application.preferences.map((p) => p.districtCode),
              requiresGroundFloor: Boolean(application.accessibility?.requiresGroundFloor),
              requiresScribe: Boolean(application.accessibility?.requiresScribe),
            },
          })
        );

        return { outcome: 'PAYMENT_CONFIRMED', paymentId: updatedPayment.id, duplicate: false };
      }

      // Payment failed event (safe even if arriving late)
      const updatedPayment = await tx.updatePaymentStatus({
        paymentId: payment.id,
        previousStatus: payment.status,
        newStatus: 'FAILED',
        eventType: 'WEBHOOK_PAYMENT_FAILED',
        amountInMinorUnits: input.amountInMinorUnits,
        gatewayPaymentId: input.gatewayPaymentId,
        gatewayReference: input.gatewayEventId,
        failureReason: input.failureReason ?? 'Gateway reported payment failure',
      });

      await tx.recordWebhookEvent({
        paymentId: updatedPayment.id,
        gatewayProvider: input.gatewayProvider,
        gatewayEventId: input.gatewayEventId,
        signatureValid: true,
        eventType: input.eventType,
        payloadHash,
        payload: input,
        processingStatus: 'PROCESSED',
      });

      await tx.enqueueOutboxEvent(
        createDomainEvent({
          eventType: EVENT_TYPES.PAYMENT_FAILED,
          aggregateId: updatedPayment.id,
          correlationId,
          producer: 'application-service',
          payload: {
            paymentId: updatedPayment.id,
            applicationId: application.id,
            candidateId: application.candidateId,
            amountInMinorUnits: updatedPayment.amountInMinorUnits,
            currency: 'INR',
            idempotencyKey: updatedPayment.idempotencyKey,
            failureReason: updatedPayment.failureReason ?? undefined,
          },
        })
      );

      return { outcome: 'PAYMENT_FAILED', paymentId: updatedPayment.id, duplicate: false };
    });
  }

  async getPayment(id: string): Promise<PaymentRecord> {
    const payment = await this.repository.findPaymentById(id);
    if (!payment) {
      throw new NotFoundError('Payment not found');
    }
    return payment;
  }
}
