import { useMemo, useState } from 'react';
import {
  Building2,
  ClipboardCheck,
  Play,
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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { getShiftMeta, useDemoDb } from '@/data/demoDatabase';

export function AdminAllocationDashboardPage() {
  const { db, runDemoAllocation } = useDemoDb();
  const [notice, setNotice] = useState<string | null>(null);

  const shiftSummary = useMemo(() => {
    return (['D1-S1', 'D1-S2', 'D2-S1'] as const).map((code) => {
      const ctrs = db.centres.filter((c) => c.shiftCode === code);
      const totalSeats = ctrs.reduce((s, c) => s + c.totalSeats, 0);
      const allocatedSeats = ctrs.reduce((s, c) => s + c.allocatedSeats, 0);
      const meta = getShiftMeta(code);
      return {
        shiftCode: code,
        label: meta.label,
        examDate: meta.date,
        totalSeats,
        allocatedSeats,
        pct: totalSeats > 0 ? Math.round((allocatedSeats / totalSeats) * 1000) / 10 : 0,
      };
    });
  }, [db.centres]);

  const eligibleCount = db.candidates.filter((c) => c.applicationStatus === 'APPROVED').length;
  const allocatedCount = db.allocations.filter((a) => a.status === 'ALLOCATED').length;
  const waitlistedCount = db.allocations.filter((a) => a.status === 'WAITLISTED').length;
  const unallocatedCount = Math.max(0, eligibleCount - allocatedCount);

  const handleRun = () => {
    const run = runDemoAllocation();
    setNotice(
      `Allocation ${run.id} completed (${run.algorithmVersion}). Total allocated: ${run.totalAllocated}, waitlisted: ${run.totalWaitlisted}.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold tracking-tight text-navy">Seat Allocation Dashboard</h2>
            <Badge variant="success" dot>Interactive Demo DB</Badge>
          </div>
          <p className="mt-0.5 text-[13px] text-navy-500">
            Deterministic preference-based allocation respecting ground-floor, scribe, and shift-wise capacity constraints.
          </p>
        </div>
        <Button size="sm" leftIcon={<Play className="h-3.5 w-3.5" />} onClick={handleRun}>
          Run Allocation Engine
        </Button>
      </div>

      {notice && (
        <div role="status" className="rounded-lg border border-green-200 bg-success-50 px-4 py-2.5 text-[13px] text-success-700">
          {notice}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Eligible Applicants', value: eligibleCount, icon: Users },
          { label: 'Allocated Seats', value: allocatedCount, icon: ClipboardCheck },
          { label: 'Waitlisted', value: waitlistedCount, icon: ShieldAlert },
          { label: 'Pending Allocation', value: unallocatedCount, icon: Building2 },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label}>
              <CardContent className="p-5 flex items-start justify-between">
                <div>
                  <p className="text-[13px] font-medium text-navy-500">{kpi.label}</p>
                  <p className="mt-2 text-2xl font-bold text-navy tabular-nums">{kpi.value}</p>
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
        <Card className="xl:col-span-7">
          <CardHeader>
            <div>
              <CardTitle>Shift-Wise Capacity Utilization</CardTitle>
              <CardDescription>3 shifts across 2 examination days</CardDescription>
            </div>
          </CardHeader>
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Shift</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Allocated</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Utilization</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shiftSummary.map((s) => (
                  <TableRow key={s.shiftCode}>
                    <TableCell className="font-medium text-navy">{s.label} ({s.shiftCode})</TableCell>
                    <TableCell className="whitespace-nowrap">{s.examDate}</TableCell>
                    <TableCell className="tabular-nums">{s.allocatedSeats.toLocaleString()}</TableCell>
                    <TableCell className="tabular-nums">{s.totalSeats.toLocaleString()}</TableCell>
                    <TableCell>
                      <Badge variant={s.pct > 90 ? 'warning' : 'success'}>{s.pct}%</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader>
            <div>
              <CardTitle>Allocation Run Audit History</CardTitle>
              <CardDescription>Deterministic snapshot hashes</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {db.allocationRuns.map((run) => (
              <div key={run.id} className="rounded-lg border border-surface-border p-3.5 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-navy">{run.id} · Run #{run.runNumber}</span>
                  <Badge variant="success" dot>{run.status}</Badge>
                </div>
                <p className="font-mono text-[11px] text-navy-500">
                  {run.algorithmVersion} · hash: {run.snapshotHash}
                </p>
                <p className="text-navy-700">
                  Eligible: <strong>{run.totalEligible}</strong> · Allocated: <strong>{run.totalAllocated}</strong> · Waitlisted: <strong>{run.totalWaitlisted}</strong>
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Allocated Seats ({db.allocations.length})</CardTitle>
        </CardHeader>
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Candidate</TableHead>
                <TableHead>Centre & District</TableHead>
                <TableHead>Shift / Room</TableHead>
                <TableHead>Pref Used</TableHead>
                <TableHead>Accessibility</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {db.allocations.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>
                    <div className="font-medium text-navy">{a.candidateName}</div>
                    <div className="font-mono text-[11px] text-navy-500">{a.applicationNo}</div>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-navy">{a.centreName}</div>
                    <div className="text-[11px] font-mono text-navy-500">{a.centreCode} · {a.districtCode}</div>
                  </TableCell>
                  <TableCell className="text-xs whitespace-nowrap">
                    <div>{a.examDate} ({a.shiftCode})</div>
                    <div className="font-mono text-navy-500">{a.roomCode} / {a.seatNumber}</div>
                  </TableCell>
                  <TableCell><Badge variant="neutral">Pref #{a.preferenceRankUsed}</Badge></TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {a.assignedGroundFloor && <Badge variant="primary">GF</Badge>}
                      {a.assignedScribeRoom && <Badge variant="warning">Scribe</Badge>}
                      {!a.assignedGroundFloor && !a.assignedScribeRoom && <span className="text-xs text-navy-400">Standard</span>}
                    </div>
                  </TableCell>
                  <TableCell><Badge variant="success" dot>{a.status}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </div>
  );
}
