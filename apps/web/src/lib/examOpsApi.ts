/**
 * Typed API Client for PARIKSHAHUB Exam Operations Service (Phase 3).
 *
 * Calls real endpoints on VITE_EXAM_OPS_API_URL (default http://localhost:4002).
 * Never substitutes mock data when services or PostgreSQL are unavailable.
 */

const EXAM_OPS_BASE =
  import.meta.env.VITE_EXAM_OPS_API_URL ?? 'http://localhost:4002';

export interface AllocationSummaryResponse {
  totalEligible: number;
  totalAllocated: number;
  totalWaitlisted: number;
  totalUnallocated: number;
  totalCapacity: number;
  totalSeatsUsed: number;
  utilizationPercent: number;
  shiftSummary: Array<{
    shiftCode: string;
    shiftLabel: string;
    examDate: string;
    totalSeats: number;
    allocatedSeats: number;
    utilizationPercent: number;
  }>;
  latestRun: {
    id: string;
    examCycleCode: string;
    runNumber: number;
    algorithmVersion: string;
    status: string;
    totalRequested: number;
    totalAllocated: number;
    totalWaitlisted: number;
    totalUnallocated: number;
    createdAt: string;
  } | null;
  admitCardStats: {
    pending: number;
    generating: number;
    generated: number;
    failed: number;
    replaced: number;
  };
  failedJobsCount: number;
}

export interface AdmitCardStatusResponse {
  candidateId: string;
  allocationStatus: string;
  allocation: {
    id: string;
    examCycleCode: string;
    districtCode: string | null;
    centreName: string | null;
    centreCode: string | null;
    centreAddress: string | null;
    examDate: string | null;
    shiftLabel: string | null;
    reportingTime: string | null;
    examTime: string | null;
    roomCode: string | null;
    seatNumber: string | null;
    assignedGroundFloor: boolean;
    assignedScribeRoom: boolean;
  } | null;
  admitCard: {
    id: string;
    admitCardNumber: string;
    rollNumber: string;
    status: string;
    currentVersion: number;
    photoVersion: number;
    qrToken: string;
    generatedAt: string | null;
  } | null;
  historyCount: number;
}

export interface QrVerifyResponse {
  valid: boolean;
  status: string;
  candidateNameMasked?: string;
  admitCardNumber?: string;
  examDate?: string | null;
  shift?: string | null;
  centreName?: string | null;
  cardRevision?: number;
  message?: string;
}

async function fetchExamOps<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${EXAM_OPS_BASE}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new Error(`Unable to reach exam-operations-service at ${EXAM_OPS_BASE}.`);
  }

  const body = (await response.json().catch(() => null)) as
    | { data?: T; error?: { code?: string; message?: string } }
    | null;

  if (!response.ok) {
    throw new Error(
      body?.error?.message ?? `Request failed (${response.status})`
    );
  }
  if (!body || body.data === undefined) {
    throw new Error('Unexpected empty response from exam-operations-service.');
  }
  return body.data;
}

export function getAllocationSummary(examCycleCode?: string): Promise<AllocationSummaryResponse> {
  const qs = examCycleCode ? `?examCycleCode=${encodeURIComponent(examCycleCode)}` : '';
  return fetchExamOps<AllocationSummaryResponse>(`/api/allocations/summary${qs}`);
}

export function triggerAllocationRun(payload: {
  examCycleCode: string;
  triggerBulkAdmitCards?: boolean;
}) {
  return fetchExamOps<{ run: { id: string; status: string }; idempotentReuse: boolean }>(
    '/api/allocations/run',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export function getAdmitCardStatus(candidateId: string): Promise<AdmitCardStatusResponse> {
  return fetchExamOps<AdmitCardStatusResponse>(
    `/api/admit-cards/status/${encodeURIComponent(candidateId)}`
  );
}

export function verifyQrTokenApi(token: string): Promise<QrVerifyResponse> {
  return fetchExamOps<QrVerifyResponse>(
    `/api/admit-cards/verify/${encodeURIComponent(token)}`
  );
}

export function getAdmitCardDownloadUrl(admitCardId: string) {
  return fetchExamOps<{ downloadUrl: string; expiresInSeconds: number }>(
    `/api/admit-cards/${encodeURIComponent(admitCardId)}/download`
  );
}
