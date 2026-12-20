/**
 * Typed API Client for PARIKSHAHUB Application & Payment Service (Phase 2).
 *
 * Calls the real backend endpoints on VITE_APPLICATION_API_URL (default :4001).
 * Never substitutes mock data when requests fail or PostgreSQL is offline.
 */

const APPLICATION_API_BASE =
  import.meta.env.VITE_APPLICATION_API_URL ?? 'http://localhost:4001';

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

async function requestJson<TResponse>(path: string, init: RequestInit): Promise<TResponse> {
  let response: Response;
  try {
    response = await fetch(`${APPLICATION_API_BASE}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(init.headers ?? {}),
      },
    });
  } catch {
    throw new ApiRequestError(
      `Unable to reach application-service at ${APPLICATION_API_BASE}. Ensure the service is running locally.`,
      0,
      'NETWORK_ERROR'
    );
  }

  const body = (await response.json().catch(() => null)) as
    | {
        data?: TResponse;
        error?: {
          code?: string;
          message?: string;
          details?: Array<{ path: string; message: string }>;
        };
      }
    | null;

  if (!response.ok) {
    throw new ApiRequestError(
      body?.error?.message ?? `Request failed with HTTP ${response.status}`,
      response.status,
      body?.error?.code ?? 'API_ERROR',
      body?.error?.details
    );
  }

  if (!body || body.data === undefined) {
    throw new ApiRequestError('Unexpected empty response from server', response.status, 'INVALID_RESPONSE');
  }

  return body.data;
}

export function registerCandidate(
  payload: RegisterCandidateRequest
): Promise<PublicCandidateResponse> {
  return requestJson<PublicCandidateResponse>('/api/candidates', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function submitApplication(
  payload: SubmitApplicationRequest
): Promise<SubmittedApplicationResponse> {
  return requestJson<SubmittedApplicationResponse>('/api/applications', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
