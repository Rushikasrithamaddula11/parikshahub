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
  baseUrl: string;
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
}

export const SERVICE_ENDPOINTS: ServiceEndpoint[] = [
  {
    key: 'application',
    name: 'application-service',
    baseUrl: import.meta.env.VITE_APPLICATION_API_URL ?? 'http://localhost:4001',
    database: 'parikshahub_application',
    port: 4001,
  },
  {
    key: 'examOps',
    name: 'exam-operations-service',
    baseUrl: import.meta.env.VITE_EXAM_OPS_API_URL ?? 'http://localhost:4002',
    database: 'parikshahub_exam_ops',
    port: 4002,
  },
  {
    key: 'evaluation',
    name: 'evaluation-service',
    baseUrl: import.meta.env.VITE_EVALUATION_API_URL ?? 'http://localhost:4003',
    database: 'parikshahub_evaluation',
    port: 4003,
  },
];

export async function probeServiceHealth(endpoint: ServiceEndpoint): Promise<LiveHealthResult> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 3000);
  const start = performance.now();

  try {
    const response = await fetch(`${endpoint.baseUrl}/health`, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });

    const latencyMs = Math.round(performance.now() - start);
    if (!response.ok) {
      return {
        service: endpoint.name,
        status: 'degraded',
        latencyMs,
        errorMessage: `HTTP ${response.status} ${response.statusText}`,
      };
    }

    const body = (await response.json()) as {
      status?: 'ok' | 'degraded';
      phase?: string;
      checks?: Record<string, { status: string; message?: string }>;
    };

    return {
      service: endpoint.name,
      status: body.status === 'degraded' ? 'degraded' : 'ok',
      latencyMs,
      phase: body.phase,
      checks: body.checks,
    };
  } catch (err) {
    return {
      service: endpoint.name,
      status: 'unreachable',
      latencyMs: Math.round(performance.now() - start),
      errorMessage:
        err instanceof DOMException && err.name === 'AbortError'
          ? 'Connection timed out (3s)'
          : 'Service not running locally or blocked by network',
    };
  } finally {
    window.clearTimeout(timeout);
  }
}
