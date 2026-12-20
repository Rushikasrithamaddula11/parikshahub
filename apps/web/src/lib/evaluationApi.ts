/**
 * Typed API Client for PARIKSHAHUB Evaluation & Scanning Service (Phase 4).
 *
 * Calls real endpoints on VITE_EVALUATION_API_URL (default http://localhost:4003).
 * Never substitutes mock data when services or PostgreSQL are offline.
 */

const EVAL_API_BASE =
  import.meta.env.VITE_EVALUATION_API_URL ?? 'http://localhost:4003';

export interface ScanningSummaryResponse {
  totalBatches: number;
  uploadingBatches: number;
  completedBatches: number;
  failedBatches: number;
  duplicateBatchesDetected: number;
  totalSheetsReceived: number;
  processedSheets: number;
  pendingReviewCount: number;
}

export interface EvaluationSummaryResponse {
  sheetsAwaitingEvaluation: number;
  scoredSheets: number;
  failedSheets: number;
  activeScoringJobs: number;
  totalAnswerKeys: number;
  latestKeyVersionNo: number | null;
}

export interface ScoringPreviewResponse {
  rawScore: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  droppedCount: number;
}

async function fetchEval<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${EVAL_API_BASE}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new Error(`Unable to reach evaluation-service at ${EVAL_API_BASE}.`);
  }

  const body = (await response.json().catch(() => null)) as
    | { data?: T; error?: { code?: string; message?: string } }
    | null;

  if (!response.ok) {
    throw new Error(body?.error?.message ?? `Request failed (${response.status})`);
  }
  if (!body || body.data === undefined) {
    throw new Error('Unexpected empty response from evaluation-service.');
  }
  return body.data;
}

export function getScanningSummary(): Promise<ScanningSummaryResponse> {
  return fetchEval<ScanningSummaryResponse>('/api/scanning/summary');
}

export function getEvaluationSummary(): Promise<EvaluationSummaryResponse> {
  return fetchEval<EvaluationSummaryResponse>('/api/evaluation/summary');
}

export function previewScoringCalculation(payload: {
  rules: Array<{ questionNo: number; acceptedOptions: string[]; isDropped: boolean }>;
  responses: Record<string, string | null>;
}): Promise<ScoringPreviewResponse> {
  return fetchEval<ScoringPreviewResponse>('/api/scoring/preview', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
