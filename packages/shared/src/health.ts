export type DependencyStatus = 'ok' | 'degraded' | 'disconnected' | 'not_configured';

export interface DependencyCheck {
  status: DependencyStatus;
  latencyMs?: number;
  message?: string;
}

export interface HealthResponse {
  status: 'ok' | 'degraded';
  service: string;
  version: string;
  phase: 'phase-1-foundation';
  timestamp: string;
  uptimeSeconds: number;
  checks: Record<string, DependencyCheck>;
}

export function buildHealthResponse(params: {
  service: string;
  version: string;
  checks: Record<string, DependencyCheck>;
}): HealthResponse {
  const hasFailure = Object.values(params.checks).some(
    (check) => check.status === 'degraded' || check.status === 'disconnected'
  );

  return {
    status: hasFailure ? 'degraded' : 'ok',
    service: params.service,
    version: params.version,
    phase: 'phase-1-foundation',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    checks: params.checks,
  };
}

export function checkConfiguredUrl(envKey: string): DependencyCheck {
  const value = process.env[envKey];
  if (!value || value.trim() === '') {
    return {
      status: 'not_configured',
      message: `${envKey} is not set in this environment`,
    };
  }
  return {
    status: 'ok',
    message: `${envKey} is configured (live connectivity probe enabled in Phase 2)`,
  };
}
