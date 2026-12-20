import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  ClipboardCheck,
  Play,
  RefreshCw,
  ShieldAlert,
  Users,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  LoadingState,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import {
  getAllocationSummary,
  triggerAllocationRun,
  type AllocationSummaryResponse,
} from '@/lib/examOpsApi';

export function AdminAllocationDashboardPage() {
  const [summary, setSummary] = useState<AllocationSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAllocationSummary('CSE-2026');
      setSummary(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load live allocation summary.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const handleTriggerRun = async () => {
    setRunning(true);
    setError(null);
    try {
      await triggerAllocationRun({
        examCycleCode: 'CSE-2026',
        triggerBulkAdmitCards: true,
      });
      await loadSummary();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Allocation trigger failed (requires EXAM_ADMIN authorization & PostgreSQL).'
      );
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold tracking-tight text-navy">
              Admin Seat Allocation Dashboard
            </h2>
            <Badge variant="primary" dot>
              Live API
            </Badge>
          </div>
          <p className="mt-0.5 text-[13px] text-navy-500">
            Reads live deterministic allocation metrics from{' '}
            <code className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-xs">
              exam-operations-service
            </code>
            . Never displays hardcoded mock data on errors.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button
            variant="outline"
            size="sm"
            isLoading={loading}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={() => void loadSummary()}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            isLoading={running}
            leftIcon={<Play className="h-3.5 w-3.5" />}
            onClick={() => void handleTriggerRun()}
          >
            Run Allocation
          </Button>
        </div>
      </div>

      {loading && !summary ? (
        <LoadingState
          title="Fetching allocation telemetry…"
          description="Requesting /api/allocations/summary from exam-operations-service (port 4002)."
        />
      ) : error ? (
        <ErrorState
          title="Live allocation data unavailable"
          description={`${error} Ensure PostgreSQL is running, migrations are applied, and an EXAM_ADMIN auth context is configured.`}
          onRetry={() => void loadSummary()}
        />
      ) : summary ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: 'Total Eligible', value: summary.totalEligible, icon: Users, tone: 'neutral' as const },
              { label: 'Allocated Seats', value: summary.totalAllocated, icon: ClipboardCheck, tone: 'success' as const },
              { label: 'Waitlisted', value: summary.totalWaitlisted, icon: ShieldAlert, tone: 'warning' as const },
              { label: 'Unallocated', value: summary.totalUnallocated, icon: Building2, tone: 'danger' as const },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <Card key={kpi.label}>
                  <CardContent className="p-5 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[13px] font-medium text-navy-500">{kpi.label}</p>
                      <p className="mt-2 text-2xl font-bold text-navy tabular-nums">
                        {kpi.value.toLocaleString()}
                      </p>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand">
                      <Icon className="h-5 w-5" />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="grid gap-6 xl:grid-cols-12">
            <Card className="xl:col-span-8">
              <CardHeader>
                <div>
                  <CardTitle>Shift-Wise Capacity Utilization</CardTitle>
                  <CardDescription>
                    Overall utilization: {summary.utilizationPercent}% ({summary.totalSeatsUsed.toLocaleString()} / {summary.totalCapacity.toLocaleString()} seats)
                  </CardDescription>
                </div>
              </CardHeader>
              <TableContainer>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Shift</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Allocated</TableHead>
                      <TableHead>Total Capacity</TableHead>
                      <TableHead>Utilization</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {summary.shiftSummary.map((shift) => (
                      <TableRow key={shift.shiftCode}>
                        <TableCell className="font-medium text-navy">
                          {shift.shiftLabel} ({shift.shiftCode})
                        </TableCell>
                        <TableCell>{shift.examDate}</TableCell>
                        <TableCell className="tabular-nums">{shift.allocatedSeats.toLocaleString()}</TableCell>
                        <TableCell className="tabular-nums">{shift.totalSeats.toLocaleString()}</TableCell>
                        <TableCell>
                          <Badge variant={shift.utilizationPercent > 90 ? 'warning' : 'success'}>
                            {shift.utilizationPercent}%
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Card>

            <Card className="xl:col-span-4">
              <CardHeader>
                <div>
                  <CardTitle>Admit Card Pipeline</CardTitle>
                  <CardDescription>Background worker generation status</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-[13px]">
                <div className="flex justify-between">
                  <span className="text-navy-500">Generated (Active)</span>
                  <span className="font-semibold text-success-700 tabular-nums">{summary.admitCardStats.generated}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-navy-500">Pending / Queued</span>
                  <span className="font-semibold text-navy tabular-nums">{summary.admitCardStats.pending}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-navy-500">Generating</span>
                  <span className="font-semibold text-brand tabular-nums">{summary.admitCardStats.generating}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-navy-500">Replaced (Audit)</span>
                  <span className="font-semibold text-navy-600 tabular-nums">{summary.admitCardStats.replaced}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-surface-border">
                  <span className="text-navy-500">Failed Jobs (Retry Queue)</span>
                  <Badge variant={summary.failedJobsCount > 0 ? 'danger' : 'success'}>
                    {summary.failedJobsCount}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
