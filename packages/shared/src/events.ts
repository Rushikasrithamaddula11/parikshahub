import crypto from 'node:crypto';
import { z } from 'zod';

export const EXCHANGES = {
  DOMAIN_EVENTS: 'parikshahub.events',
  RETRY: 'parikshahub.retry',
  DEAD_LETTER: 'parikshahub.dlx',
} as const;

export const QUEUES = {
  APPLICATION_EVENTS: 'application.domain.events',
  ALLOCATION_JOBS: 'exam-ops.allocation.jobs',
  ADMIT_CARD_JOBS: 'exam-ops.admit-card.jobs',
  ADMIT_CARD_REISSUE_HIGH_PRIORITY: 'exam-ops.admit-card.reissue.high-priority',
  EXAM_OPS_EVENTS: 'exam-ops.domain.events',
  SCANNING_JOBS: 'evaluation.scanning.jobs',
  SCORING_JOBS: 'evaluation.scoring.jobs',
  RESULT_RECALCULATION_JOBS: 'evaluation.recalculation.jobs',
  RESULT_NOTIFICATIONS: 'evaluation.result.notifications',
  DEAD_LETTER: 'parikshahub.dead-letter',
} as const;

/**
 * Canonical versioned domain events across Phases 2–7.
 */
export const EVENT_TYPES = {
  CANDIDATE_REGISTERED: 'CandidateRegistered',
  APPLICATION_SUBMITTED: 'ApplicationSubmitted',
  PAYMENT_INITIATED: 'PaymentInitiated',
  PAYMENT_CONFIRMED: 'PaymentConfirmed',
  PAYMENT_FAILED: 'PaymentFailed',
  APPLICATION_APPROVED: 'ApplicationApproved',
  ALLOCATION_REQUESTED: 'AllocationRequested',
  ALLOCATION_COMPLETED: 'AllocationCompleted',
  ALLOCATION_FAILED: 'AllocationFailed',
  ADMIT_CARD_GENERATION_REQUESTED: 'AdmitCardGenerationRequested',
  ADMIT_CARD_GENERATED: 'AdmitCardGenerated',
  ADMIT_CARD_GENERATION_FAILED: 'AdmitCardGenerationFailed',
  ADMIT_CARD_REISSUED: 'AdmitCardReissued',
  ANSWER_SHEET_UPLOADED: 'AnswerSheetUploaded',
  ANSWER_SHEET_RECEIVED: 'AnswerSheetReceived',
  ANSWER_SHEET_PROCESSING_REQUESTED: 'AnswerSheetProcessingRequested',
  ANSWER_SHEET_PROCESSED: 'AnswerSheetProcessed',
  ANSWER_SHEET_REVIEW_REQUIRED: 'AnswerSheetReviewRequired',
  ANSWER_SHEET_PROCESSING_FAILED: 'AnswerSheetProcessingFailed',
  SCORING_REQUESTED: 'ScoringRequested',
  SHEET_SCORED: 'SheetScored',
  SCORING_FAILED: 'ScoringFailed',
  ANSWER_KEY_REVISED: 'AnswerKeyRevised',
  RESULT_RECALCULATION_REQUESTED: 'ResultRecalculationRequested',
  RESULT_READINESS_VALIDATED: 'ResultReadinessValidated',
  MERIT_LIST_GENERATED: 'MeritListGenerated',
  RESULT_PUBLICATION_SCHEDULED: 'ResultPublicationScheduled',
  RESULT_PUBLISHED: 'ResultPublished',
  RESULT_REVISION_PUBLISHED: 'ResultRevisionPublished',
  CANDIDATE_RESULT_NOTIFICATION_REQUESTED: 'CandidateResultNotificationRequested',
  NOTIFICATION_QUEUED: 'NotificationQueued',
  NOTIFICATION_DELIVERY_REQUESTED: 'NotificationDeliveryRequested',
  NOTIFICATION_DELIVERY_ATTEMPTED: 'NotificationDeliveryAttempted',
  NOTIFICATION_DELIVERED: 'NotificationDelivered',
  NOTIFICATION_FAILED: 'NotificationFailed',
  NOTIFICATION_DELIVERY_UNKNOWN: 'NotificationDeliveryUnknown',
  NOTIFICATION_RETRY_SCHEDULED: 'NotificationRetryScheduled',
  NOTIFICATION_DELIVERY_EXHAUSTED: 'NotificationDeliveryExhausted',
  SELECTION_NOTIFICATION_CREATED: 'SelectionNotificationCreated',
  SELECTION_NOTIFICATION_SIGNED: 'SelectionNotificationSigned',
  DEPARTMENT_DELIVERY_REQUESTED: 'DepartmentDeliveryRequested',
  DEPARTMENT_DELIVERY_SUCCEEDED: 'DepartmentDeliverySucceeded',
  DEPARTMENT_DELIVERY_FAILED: 'DepartmentDeliveryFailed',
  SUPPORT_TICKET_CREATED: 'SupportTicketCreated',
  SUPPORT_TICKET_ASSIGNED: 'SupportTicketAssigned',
  SUPPORT_TICKET_UPDATED: 'SupportTicketUpdated',
  SUPPORT_TICKET_ESCALATED: 'SupportTicketEscalated',
  SUPPORT_TICKET_MESSAGE_ADDED: 'SupportTicketMessageAdded',
  SUPPORT_TICKET_RESOLVED: 'SupportTicketResolved',
  SUPPORT_TICKET_REOPENED: 'SupportTicketReopened',
  SUPPORT_FEEDBACK_SUBMITTED: 'SupportFeedbackSubmitted',
} as const;

export type EventType = (typeof EVENT_TYPES)[keyof typeof EVENT_TYPES];

/** Backward-compatible routing keys mapped cleanly to canonical topic keys. */
export const ROUTING_KEYS: Record<keyof typeof EVENT_TYPES, string> = {
  CANDIDATE_REGISTERED: 'application.candidate.registered',
  APPLICATION_SUBMITTED: 'application.submitted',
  PAYMENT_INITIATED: 'application.payment.initiated',
  PAYMENT_CONFIRMED: 'application.payment.confirmed',
  PAYMENT_FAILED: 'application.payment.failed',
  APPLICATION_APPROVED: 'application.approved',
  ALLOCATION_REQUESTED: 'exam_ops.allocation.requested',
  ALLOCATION_COMPLETED: 'exam_ops.allocation.completed',
  ALLOCATION_FAILED: 'exam_ops.allocation.failed',
  ADMIT_CARD_GENERATION_REQUESTED: 'exam_ops.admit_card.generation_requested',
  ADMIT_CARD_GENERATED: 'exam_ops.admit_card.generated',
  ADMIT_CARD_GENERATION_FAILED: 'exam_ops.admit_card.generation_failed',
  ADMIT_CARD_REISSUED: 'exam_ops.admit_card.reissued',
  ANSWER_SHEET_UPLOADED: 'exam_ops.answer_sheet.uploaded',
  ANSWER_SHEET_RECEIVED: 'evaluation.answer_sheet.received',
  ANSWER_SHEET_PROCESSING_REQUESTED: 'evaluation.answer_sheet.processing_requested',
  ANSWER_SHEET_PROCESSED: 'evaluation.answer_sheet.processed',
  ANSWER_SHEET_REVIEW_REQUIRED: 'evaluation.answer_sheet.review_required',
  ANSWER_SHEET_PROCESSING_FAILED: 'evaluation.answer_sheet.processing_failed',
  SCORING_REQUESTED: 'evaluation.scoring.requested',
  SHEET_SCORED: 'evaluation.sheet.scored',
  SCORING_FAILED: 'evaluation.scoring.failed',
  ANSWER_KEY_REVISED: 'evaluation.answer_key.revised',
  RESULT_RECALCULATION_REQUESTED: 'evaluation.result.recalculation_requested',
  RESULT_READINESS_VALIDATED: 'evaluation.result.readiness_validated',
  MERIT_LIST_GENERATED: 'evaluation.merit_list.generated',
  RESULT_PUBLICATION_SCHEDULED: 'evaluation.result.publication_scheduled',
  RESULT_PUBLISHED: 'evaluation.result.published',
  RESULT_REVISION_PUBLISHED: 'evaluation.result.revision_published',
  CANDIDATE_RESULT_NOTIFICATION_REQUESTED: 'evaluation.result.notification_requested',
  NOTIFICATION_QUEUED: 'notification.queued',
  NOTIFICATION_DELIVERY_REQUESTED: 'notification.delivery.requested',
  NOTIFICATION_DELIVERY_ATTEMPTED: 'notification.delivery.attempted',
  NOTIFICATION_DELIVERED: 'notification.delivered',
  NOTIFICATION_FAILED: 'notification.failed',
  NOTIFICATION_DELIVERY_UNKNOWN: 'notification.delivery.unknown',
  NOTIFICATION_RETRY_SCHEDULED: 'notification.retry.scheduled',
  NOTIFICATION_DELIVERY_EXHAUSTED: 'notification.delivery.exhausted',
  SELECTION_NOTIFICATION_CREATED: 'selection_notification.created',
  SELECTION_NOTIFICATION_SIGNED: 'selection_notification.signed',
  DEPARTMENT_DELIVERY_REQUESTED: 'department.delivery.requested',
  DEPARTMENT_DELIVERY_SUCCEEDED: 'department.delivery.succeeded',
  DEPARTMENT_DELIVERY_FAILED: 'department.delivery.failed',
  SUPPORT_TICKET_CREATED: 'support.ticket.created',
  SUPPORT_TICKET_ASSIGNED: 'support.ticket.assigned',
  SUPPORT_TICKET_UPDATED: 'support.ticket.updated',
  SUPPORT_TICKET_ESCALATED: 'support.ticket.escalated',
  SUPPORT_TICKET_MESSAGE_ADDED: 'support.ticket.message_added',
  SUPPORT_TICKET_RESOLVED: 'support.ticket.resolved',
  SUPPORT_TICKET_REOPENED: 'support.ticket.reopened',
  SUPPORT_FEEDBACK_SUBMITTED: 'support.feedback.submitted',
};

export const EVENT_TYPE_TO_ROUTING_KEY: Record<EventType, string> = {
  CandidateRegistered: ROUTING_KEYS.CANDIDATE_REGISTERED,
  ApplicationSubmitted: ROUTING_KEYS.APPLICATION_SUBMITTED,
  PaymentInitiated: ROUTING_KEYS.PAYMENT_INITIATED,
  PaymentConfirmed: ROUTING_KEYS.PAYMENT_CONFIRMED,
  PaymentFailed: ROUTING_KEYS.PAYMENT_FAILED,
  ApplicationApproved: ROUTING_KEYS.APPLICATION_APPROVED,
  AllocationRequested: ROUTING_KEYS.ALLOCATION_REQUESTED,
  AllocationCompleted: ROUTING_KEYS.ALLOCATION_COMPLETED,
  AllocationFailed: ROUTING_KEYS.ALLOCATION_FAILED,
  AdmitCardGenerationRequested: ROUTING_KEYS.ADMIT_CARD_GENERATION_REQUESTED,
  AdmitCardGenerated: ROUTING_KEYS.ADMIT_CARD_GENERATED,
  AdmitCardGenerationFailed: ROUTING_KEYS.ADMIT_CARD_GENERATION_FAILED,
  AdmitCardReissued: ROUTING_KEYS.ADMIT_CARD_REISSUED,
  AnswerSheetUploaded: ROUTING_KEYS.ANSWER_SHEET_UPLOADED,
  AnswerSheetReceived: ROUTING_KEYS.ANSWER_SHEET_RECEIVED,
  AnswerSheetProcessingRequested: ROUTING_KEYS.ANSWER_SHEET_PROCESSING_REQUESTED,
  AnswerSheetProcessed: ROUTING_KEYS.ANSWER_SHEET_PROCESSED,
  AnswerSheetReviewRequired: ROUTING_KEYS.ANSWER_SHEET_REVIEW_REQUIRED,
  AnswerSheetProcessingFailed: ROUTING_KEYS.ANSWER_SHEET_PROCESSING_FAILED,
  ScoringRequested: ROUTING_KEYS.SCORING_REQUESTED,
  SheetScored: ROUTING_KEYS.SHEET_SCORED,
  ScoringFailed: ROUTING_KEYS.SCORING_FAILED,
  AnswerKeyRevised: ROUTING_KEYS.ANSWER_KEY_REVISED,
  ResultRecalculationRequested: ROUTING_KEYS.RESULT_RECALCULATION_REQUESTED,
  ResultReadinessValidated: ROUTING_KEYS.RESULT_READINESS_VALIDATED,
  MeritListGenerated: ROUTING_KEYS.MERIT_LIST_GENERATED,
  ResultPublicationScheduled: ROUTING_KEYS.RESULT_PUBLICATION_SCHEDULED,
  ResultPublished: ROUTING_KEYS.RESULT_PUBLISHED,
  ResultRevisionPublished: ROUTING_KEYS.RESULT_REVISION_PUBLISHED,
  CandidateResultNotificationRequested: ROUTING_KEYS.CANDIDATE_RESULT_NOTIFICATION_REQUESTED,
  NotificationQueued: ROUTING_KEYS.NOTIFICATION_QUEUED,
  NotificationDeliveryRequested: ROUTING_KEYS.NOTIFICATION_DELIVERY_REQUESTED,
  NotificationDeliveryAttempted: ROUTING_KEYS.NOTIFICATION_DELIVERY_ATTEMPTED,
  NotificationDelivered: ROUTING_KEYS.NOTIFICATION_DELIVERED,
  NotificationFailed: ROUTING_KEYS.NOTIFICATION_FAILED,
  NotificationDeliveryUnknown: ROUTING_KEYS.NOTIFICATION_DELIVERY_UNKNOWN,
  NotificationRetryScheduled: ROUTING_KEYS.NOTIFICATION_RETRY_SCHEDULED,
  NotificationDeliveryExhausted: ROUTING_KEYS.NOTIFICATION_DELIVERY_EXHAUSTED,
  SelectionNotificationCreated: ROUTING_KEYS.SELECTION_NOTIFICATION_CREATED,
  SelectionNotificationSigned: ROUTING_KEYS.SELECTION_NOTIFICATION_SIGNED,
  DepartmentDeliveryRequested: ROUTING_KEYS.DEPARTMENT_DELIVERY_REQUESTED,
  DepartmentDeliverySucceeded: ROUTING_KEYS.DEPARTMENT_DELIVERY_SUCCEEDED,
  DepartmentDeliveryFailed: ROUTING_KEYS.DEPARTMENT_DELIVERY_FAILED,
  SupportTicketCreated: ROUTING_KEYS.SUPPORT_TICKET_CREATED,
  SupportTicketAssigned: ROUTING_KEYS.SUPPORT_TICKET_ASSIGNED,
  SupportTicketUpdated: ROUTING_KEYS.SUPPORT_TICKET_UPDATED,
  SupportTicketEscalated: ROUTING_KEYS.SUPPORT_TICKET_ESCALATED,
  SupportTicketMessageAdded: ROUTING_KEYS.SUPPORT_TICKET_MESSAGE_ADDED,
  SupportTicketResolved: ROUTING_KEYS.SUPPORT_TICKET_RESOLVED,
  SupportTicketReopened: ROUTING_KEYS.SUPPORT_TICKET_REOPENED,
  SupportFeedbackSubmitted: ROUTING_KEYS.SUPPORT_FEEDBACK_SUBMITTED,
};

export const eventTypeValues = Object.values(EVENT_TYPES) as [EventType, ...EventType[]];

export const domainEventSchema = z.object({
  eventId: z.string().uuid(),
  eventType: z.enum(eventTypeValues),
  eventVersion: z.number().int().positive(),
  occurredAt: z.string().datetime(),
  correlationId: z.string().min(1),
  aggregateId: z.string().min(1),
  producer: z.string().min(1).optional(),
  payload: z.record(z.unknown()),
});

export interface DomainEvent<TPayload extends Record<string, unknown> = Record<string, unknown>> {
  eventId: string;
  eventType: EventType;
  eventVersion: number;
  occurredAt: string;
  correlationId: string;
  aggregateId: string;
  producer?: string;
  payload: TPayload;
}

export interface CandidateRegisteredPayload extends Record<string, unknown> {
  candidateId: string;
  registrationNo: string;
  category: string;
}

export interface ApplicationSubmittedPayload extends Record<string, unknown> {
  applicationId: string;
  applicationNo: string;
  candidateId: string;
  examCycleCode: string;
  feeWaived: boolean;
  districtPreferences: string[];
}

export interface PaymentEventPayload extends Record<string, unknown> {
  paymentId: string;
  applicationId: string;
  candidateId: string;
  amountInMinorUnits: number;
  currency: 'INR';
  idempotencyKey: string;
  gatewayReference?: string;
  failureReason?: string;
}

export interface ApplicationApprovedPayload extends Record<string, unknown> {
  applicationId: string;
  applicationNo: string;
  candidateId: string;
  examCycleCode: string;
  approvalReason: 'PAYMENT_CONFIRMED' | 'FEE_WAIVED';
  districtPreferences: string[];
  requiresGroundFloor: boolean;
  requiresScribe: boolean;
}

export interface AllocationRequestedPayload extends Record<string, unknown> {
  runId: string;
  examCycleCode: string;
  deterministicSeed: string;
  applicationIds: string[];
}

export interface AnswerSheetUploadedPayload extends Record<string, unknown> {
  answerSheetId: string;
  batchId: string;
  examCycleCode: string;
  centreCode: string;
  storageBucket: string;
  storageObjectKey: string;
  checksumSha256: string;
}

export interface AnswerKeyRevisedPayload extends Record<string, unknown> {
  answerKeyId: string;
  answerKeyVersionId: string;
  examCycleCode: string;
  paperCode: string;
  versionNumber: number;
  droppedQuestionCount: number;
}

export function createDomainEvent<TPayload extends Record<string, unknown>>(params: {
  eventType: EventType;
  aggregateId: string;
  payload: TPayload;
  correlationId?: string;
  producer?: string;
  eventVersion?: number;
}): DomainEvent<TPayload> {
  return {
    eventId: crypto.randomUUID(),
    eventType: params.eventType,
    eventVersion: params.eventVersion ?? 1,
    occurredAt: new Date().toISOString(),
    correlationId: params.correlationId ?? crypto.randomUUID(),
    aggregateId: params.aggregateId,
    ...(params.producer ? { producer: params.producer } : {}),
    payload: params.payload,
  };
}

export function validateDomainEvent(raw: unknown): DomainEvent {
  return domainEventSchema.parse(raw) as DomainEvent;
}
