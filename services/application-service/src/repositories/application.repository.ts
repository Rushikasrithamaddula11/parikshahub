import type { DomainEvent } from '@parikshahub/shared';

export type Gender = 'MALE' | 'FEMALE' | 'OTHER' | 'UNDISCLOSED';
export type CandidateCategory = 'GENERAL' | 'OBC_NCL' | 'SC' | 'ST' | 'EWS';
export type ApplicationStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'PAYMENT_PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED';
export type PaymentStatus =
  | 'INITIATED'
  | 'PENDING'
  | 'SUCCEEDED'
  | 'FAILED'
  | 'REFUNDED'
  | 'CANCELLED';

export interface CandidateProfileRecord {
  id: string;
  candidateId: string;
  fullName: string;
  fatherOrGuardian: string | null;
  dateOfBirth: string;
  gender: Gender;
  category: CandidateCategory;
  nationality: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string;
}

export interface CandidateRecord {
  id: string;
  registrationNo: string;
  email: string;
  phone: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  profile: CandidateProfileRecord | null;
}

export interface ApplicationPreferenceRecord {
  id: string;
  preferenceOrder: number;
  districtCode: string;
  districtName: string;
}

export interface AccessibilityRecord {
  isPwbd: boolean;
  requiresGroundFloor: boolean;
  requiresScribe: boolean;
  requiresExtraTime: boolean;
  accommodationNotes: string | null;
}

export interface FeeWaiverRecord {
  id: string;
  reason: string;
  waiverCode: string;
  waivedAmountPaise: number;
  status: 'PENDING_VERIFICATION' | 'APPROVED' | 'REJECTED';
  approvedAt: Date | null;
}

export interface ApplicationRecord {
  id: string;
  applicationNo: string;
  examCycleCode: string;
  candidateId: string;
  status: ApplicationStatus;
  feeAmountPaise: number;
  feeWaived: boolean;
  submittedAt: Date;
  approvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  preferences: ApplicationPreferenceRecord[];
  accessibility: AccessibilityRecord | null;
  feeWaiver: FeeWaiverRecord | null;
}

export interface PaymentTransactionRecord {
  id: string;
  paymentId: string;
  eventType: string;
  previousStatus: PaymentStatus | null;
  newStatus: PaymentStatus;
  amountInMinorUnits: number;
  gatewayReference: string | null;
  createdAt: Date;
}

export interface PaymentRecord {
  id: string;
  applicationId: string;
  idempotencyKey: string;
  amountInMinorUnits: number;
  currency: string;
  status: PaymentStatus;
  gatewayProvider: string;
  gatewayOrderId: string | null;
  gatewayPaymentId: string | null;
  failureReason: string | null;
  confirmedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  transactions: PaymentTransactionRecord[];
}

export interface PaymentWebhookRecord {
  id: string;
  paymentId: string | null;
  gatewayProvider: string;
  gatewayEventId: string;
  signatureValid: boolean;
  eventType: string;
  payloadHash: string;
  payload: Record<string, unknown>;
  processingStatus: string;
  receivedAt: Date;
  processedAt: Date | null;
}

export interface CreateCandidateInput {
  registrationNo: string;
  email: string;
  phone: string;
  profile: Omit<CandidateProfileRecord, 'id' | 'candidateId' | 'fatherOrGuardian' | 'addressLine2'> & {
    fatherOrGuardian?: string;
    addressLine2?: string;
  };
}

export interface UpdateCandidateInput {
  phone?: string;
  profile?: Partial<{
    fullName: string;
    fatherOrGuardian: string;
    gender: Gender;
    addressLine1: string;
    addressLine2: string;
    city: string;
    state: string;
    postalCode: string;
  }>;
}

export interface CreateApplicationInput {
  applicationNo: string;
  candidateId: string;
  examCycleCode: string;
  status: ApplicationStatus;
  feeAmountPaise: number;
  feeWaived: boolean;
  approvedAt: Date | null;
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
    waivedAmountPaise: number;
    status: 'APPROVED';
    approvedAt: Date;
  };
}

export interface ApplicationTx {
  createCandidate(input: CreateCandidateInput): Promise<CandidateRecord>;
  findCandidateById(id: string): Promise<CandidateRecord | null>;
  updateCandidate(id: string, input: UpdateCandidateInput): Promise<CandidateRecord>;

  createApplication(input: CreateApplicationInput): Promise<ApplicationRecord>;
  findApplicationById(id: string): Promise<ApplicationRecord | null>;
  findApplicationByCandidateAndCycle(
    candidateId: string,
    examCycleCode: string
  ): Promise<ApplicationRecord | null>;
  updateApplicationStatus(
    id: string,
    status: ApplicationStatus,
    approvedAt?: Date | null
  ): Promise<ApplicationRecord>;
  listApplications(params: {
    page: number;
    pageSize: number;
    examCycleCode?: string;
    status?: ApplicationStatus;
    candidateId?: string;
  }): Promise<{ items: ApplicationRecord[]; total: number }>;

  findPaymentById(id: string): Promise<PaymentRecord | null>;
  findPaymentByIdempotencyKey(key: string): Promise<PaymentRecord | null>;
  findPaymentByGatewayOrderId(orderId: string): Promise<PaymentRecord | null>;
  findSucceededPaymentByApplication(applicationId: string): Promise<PaymentRecord | null>;
  createPayment(input: {
    applicationId: string;
    idempotencyKey: string;
    amountInMinorUnits: number;
    gatewayProvider: string;
    gatewayOrderId: string;
  }): Promise<PaymentRecord>;
  updatePaymentStatus(input: {
    paymentId: string;
    previousStatus: PaymentStatus;
    newStatus: PaymentStatus;
    eventType: string;
    amountInMinorUnits: number;
    gatewayPaymentId?: string;
    gatewayReference?: string;
    failureReason?: string;
    confirmedAt?: Date;
  }): Promise<PaymentRecord>;

  findWebhookByEventId(gatewayEventId: string): Promise<PaymentWebhookRecord | null>;
  recordWebhookEvent(input: {
    paymentId: string | null;
    gatewayProvider: string;
    gatewayEventId: string;
    signatureValid: boolean;
    eventType: string;
    payloadHash: string;
    payload: Record<string, unknown>;
    processingStatus: string;
  }): Promise<PaymentWebhookRecord>;

  enqueueOutboxEvent(event: DomainEvent): Promise<void>;
}

export interface ApplicationRepository {
  withTransaction<T>(fn: (tx: ApplicationTx) => Promise<T>): Promise<T>;
  findCandidateById(id: string): Promise<CandidateRecord | null>;
  findApplicationById(id: string): Promise<ApplicationRecord | null>;
  listApplications(params: {
    page: number;
    pageSize: number;
    examCycleCode?: string;
    status?: ApplicationStatus;
    candidateId?: string;
  }): Promise<{ items: ApplicationRecord[]; total: number }>;
  findPaymentById(id: string): Promise<PaymentRecord | null>;
}
