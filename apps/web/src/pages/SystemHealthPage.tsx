import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Database, RefreshCw, Server, XCircle } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  LoadingState,
} from '@/components/ui';
import {
  SERVICE_ENDPOINTS,
  probeServiceHealth,
  type LiveHealthResult,
} from '@/lib/apiClient';

export function SystemHealthPage() {
  const [results, setResults] = useState<LiveHealthResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastChecked, setLastChecked] = useState<string | null>(null);

  const runHealthChecks = useCallback(async () => {
    setLoading(true);
    const checks = await Promise.all(SERVICE_ENDPOINTS.map(probeServiceHealth));
    setResults(checks);
    setLastChecked(new Date().toLocaleTimeString());
    setLoading(false);
  }, []);

  useEffect(() => {
    void runHealthChecks();
  }, [runHealthChecks]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-navy">System Health</h2>
          <p className="mt-0.5 text-[13px] text-navy-500">
            Live browser probes against the three local backend service{' '}
            <code className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-xs">
              /health
            </code>{' '}
            endpoints. No simulated statuses are shown here.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {lastChecked && (
            <span className="text-xs text-navy-500">Last checked: {lastChecked}</span>
          )}
          <Button
            size="sm"
            variant="outline"
            isLoading={loading}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={() => void runHealthChecks()}
          >
            Re-check Services
          </Button>
        </div>
      </div>

      {loading && results.length === 0 ? (
        <LoadingState
          title="Probing backend services…"
          description="Calling /health on application-service (4001), exam-operations-service (4002), and evaluation-service (4003)."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-3">
          {SERVICE_ENDPOINTS.map((endpoint) => {
            const result = results.find((r) => r.service === endpoint.name);
            const isOk = result?.status === 'ok';
            const isDegraded = result?.status === 'degraded';

            return (
              <Card key={endpoint.key} className="flex flex-col">
                <CardHeader className="flex-col gap-2">
                  <div className="flex w-full items-center justify-between gap-2">
                    <CardTitle className="flex items-center gap-2 text-[14px] min-w-0">
                      <Server className="h-4 w-4 text-navy-500 shrink-0" />
                      <span className="truncate">{endpoint.name}</span>
                    </CardTitle>
                    <Badge
                      variant={isOk ? 'success' : isDegraded ? 'warning' : 'danger'}
                      dot
                    >
                      {isOk ? 'Online' : isDegraded ? 'Degraded' : 'Offline'}
                    </Badge>
                  </div>
                  <CardDescription className="font-mono text-[11px] truncate w-full">
                    {endpoint.baseUrl}/health
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 flex-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-navy-500">Isolated Database</span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-navy-700">
                      <Database className="h-3.5 w-3.5 text-navy-400" />
                      {endpoint.database}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-navy-500">Probe Latency</span>
                    <span className="font-medium text-navy tabular-nums">
                      {result ? `${result.latencyMs} ms` : '—'}
                    </span>
                  </div>

                  {result?.checks ? (
                    <div className="border-t border-surface-border pt-3 space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-navy-500">
                        Dependency Checks
                      </p>
                      {Object.entries(result.checks).map(([key, check]) => (
                        <div key={key} className="flex items-center justify-between gap-2 text-xs">
                          <span className="capitalize text-navy-700">{key}</span>
                          <Badge
                            variant={check.status === 'ok' ? 'success' : 'neutral'}
                          >
                            {check.status.replace('_', ' ')}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-lg border border-red-200 bg-danger-50/70 p-3 text-xs text-danger-700 flex items-start gap-2">
                      <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>
                        {result?.errorMessage ??
                          'Service is not currently reachable. Start it from the monorepo root.'}
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Background Workers (Non-HTTP)</CardTitle>
            <CardDescription>
              RabbitMQ consumer scaffolds that run as separate Node.js processes
            </CardDescription>
          </div>
          <Badge variant="neutral">Phase 1 Scaffolds</Badge>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          {[
            {
              name: 'allocation-worker',
              queues: 'exam-ops.allocation.jobs, exam-ops.admit-card.jobs',
              command: 'npm run dev:allocation-worker',
            },
            {
              name: 'scanning-scoring-worker',
              queues: 'evaluation.scanning.jobs, evaluation.scoring.jobs',
              command: 'npm run dev:scanning-worker',
            },
          ].map((worker) => (
            <div
              key={worker.name}
              className="rounded-lg border border-surface-border bg-surface-canvas/60 p-4 space-y-2"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-navy">
                <CheckCircle2 className="h-4 w-4 text-brand" />
                {worker.name}
              </div>
              <p className="text-xs text-navy-600">
                <span className="font-medium text-navy">Queues:</span>{' '}
                <code className="font-mono text-[11px]">{worker.queues}</code>
              </p>
              <p className="text-xs text-navy-600">
                <span className="font-medium text-navy">Start:</span>{' '}
                <code className="rounded bg-white border border-surface-border px-1.5 py-0.5 font-mono text-[11px]">
                  {worker.command}
                </code>
              </p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
