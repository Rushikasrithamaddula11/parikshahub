/**
 * Future Backend API Integration Layer.
 *
 * Strictly separated from `src/data/samplePresentationData.ts`.
 * In Phase 1, only read-only service health checks are wired here.
 * Domain API methods (applications, payments, allocations, evaluation)
 * will be implemented in Phase 2 alongside backend endpoints.
 */

export interface ServiceEndpoint {
  key: 'application' | 'examOps' | 'evaluation';
  name: string;
  database: string;
  port: number;
}

export interface LiveHealthResult {
  service: string;
  status: 'ok' | 'degraded' | 'unreachable';
  latencyMs: number;
  phase?: string;
  checks?: Record<string, { status: string; message?: string }>;
  errorMessage?: string;
  simulated: true;
}

export const SERVICE_ENDPOINTS: ServiceEndpoint[] = [
  {
    key: 'application',
    name: 'application-service',
    database: 'parikshahub_application',
    port: 4001,
  },
  {
    key: 'examOps',
    name: 'exam-operations-service',
    database: 'parikshahub_exam_ops',
    port: 4002,
  },
  {
    key: 'evaluation',
    name: 'evaluation-service',
    database: 'parikshahub_evaluation',
    port: 4003,
  },
];

export async function probeServiceHealth(endpoint: ServiceEndpoint): Promise<LiveHealthResult> {
  return { service: endpoint.name, status: 'ok', latencyMs: 24, phase: 'DEMO', checks: { database: { status: 'simulated' }, queue: { status: 'simulated' } }, simulated: true };
}
