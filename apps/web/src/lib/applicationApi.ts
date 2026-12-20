/**
 * Typed API Client for PARIKSHAHUB Application & Payment Service (Phase 2).
 *
 * Demo-only client. No browser request is sent to application-service.
 */

let demoCandidateId = 'demo-candidate-001';

export type Gender = 'MALE' | 'FEMALE' | 'OTHER' | 'UNDISCLOSED';
export type CandidateCategory = 'GENERAL' | 'OBC_NCL' | 'SC' | 'ST' | 'EWS';

export interface RegisterCandidateRequest {
  email: string;
  phone: string;
  profile: {
    fullName: string;
    fatherOrGuardian?: string;
    dateOfBirth: string;
    gender: Gender;
    category: CandidateCategory;
    nationality: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    postalCode: string;
  };
}

export interface PublicCandidateResponse {
  id: string;
  registrationNo: string;
  emailMasked: string;
  phoneMasked: string;
  profile: {
    fullName: string;
    dateOfBirth: string;
    category: CandidateCategory;
    city: string;
    state: string;
  } | null;
}

export interface SubmitApplicationRequest {
  candidateId: string;
  examCycleCode: string;
  preferences: Array<{
    preferenceOrder: 1 | 2 | 3;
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
}

export interface SubmittedApplicationResponse {
  id: string;
  applicationNo: string;
  examCycleCode: string;
  status: string;
  feeAmountPaise: number;
  feeWaived: boolean;
  submittedAt: string;
}

export class ApiRequestError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: Array<{ path: string; message: string }>;

  constructor(
    message: string,
    statusCode: number,
    code: string,
    details?: Array<{ path: string; message: string }>
  ) {
    super(message);
    this.name = 'ApiRequestError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export async function registerCandidate(payload: RegisterCandidateRequest): Promise<PublicCandidateResponse> {
  demoCandidateId = `demo-${crypto.randomUUID()}`;
  return { id: demoCandidateId, registrationNo: 'DEMO-REG-10482', emailMasked: payload.email.replace(/^(.).+(@.*)$/, '$1***$2'), phoneMasked: `******${payload.phone.slice(-4)}`, profile: { fullName: payload.profile.fullName, dateOfBirth: payload.profile.dateOfBirth, category: payload.profile.category, city: payload.profile.city, state: payload.profile.state } };
}

export async function submitApplication(payload: SubmitApplicationRequest): Promise<SubmittedApplicationResponse> {
  return { id: `demo-app-${crypto.randomUUID()}`, applicationNo: 'DEMO-APP-2026-04821', examCycleCode: payload.examCycleCode, status: 'SUBMITTED (DEMO)', feeAmountPaise: payload.feeWaiver ? 0 : 50000, feeWaived: Boolean(payload.feeWaiver), submittedAt: new Date().toISOString() };
}
