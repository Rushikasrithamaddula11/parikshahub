import { useState, type FormEvent } from 'react';
import { BellRing, Building2, CheckCircle2, Radio, RotateCw, ShieldCheck } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { useDemoDb } from '@/data/demoDatabase';

export function NotificationOperationsPage() {
  const { db, retryDemoNotification } = useDemoDb();
  const [notice, setNotice] = useState<string | null>(null);

  const delivered = db.notifications.filter((n) => n.status === 'DELIVERED').length;
  const retry = db.notifications.filter((n) => n.status === 'RETRY_PENDING' || n.status === 'FAILED').length;
  const queued = db.notifications.filter((n) => n.status === 'QUEUED').length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-navy">Notifications Delivery Queue</h2>
        <p className="mt-0.5 text-[13px] text-navy-500">
          Multi-channel SMS, Email, and WhatsApp dispatch tracking with idempotent retry controls.
        </p>
      </div>

      {notice && <div role="status" className="rounded-lg border border-green-200 bg-success-50 px-4 py-2.5 text-[13px] text-success-700">{notice}</div>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card><CardContent className="p-5"><p className="text-[13px] text-navy-500">Total Requests</p><p className="mt-2 text-2xl font-bold text-navy tabular-nums">{db.notifications.length}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-[13px] text-navy-500">Delivered</p><p className="mt-2 text-2xl font-bold text-success-700 tabular-nums">{delivered}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-[13px] text-navy-500">Queued</p><p className="mt-2 text-2xl font-bold text-brand tabular-nums">{queued}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-[13px] text-navy-500">Retry / Failed</p><p className="mt-2 text-2xl font-bold text-danger-700 tabular-nums">{retry}</p></CardContent></Card>
      </div>

      <Card className="p-5">
        <div className="flex items-center gap-2 mb-3"><Radio className="h-4 w-4 text-brand" /><h3 className="font-semibold text-navy">Channel Providers</h3></div>
        <div className="flex flex-wrap gap-3">
          {['SMS', 'WhatsApp', 'Email'].map((c) => (
            <div key={c} className="flex min-w-44 items-center justify-between gap-4 rounded-lg border border-surface-border bg-surface-canvas px-4 py-3 text-sm font-medium text-navy">
              <span>{c}</span><Badge variant="success" dot>Demo Active</Badge>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><BellRing className="h-4 w-4 text-brand" /> Delivery Records</CardTitle></CardHeader>
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Candidate / App</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead>Template</TableHead>
                <TableHead>Attempts</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {db.notifications.map((n) => (
                <TableRow key={n.id}>
                  <TableCell><div className="font-medium text-navy">{n.candidateName}</div><div className="font-mono text-[11px] text-navy-500">{n.applicationNo}</div></TableCell>
                  <TableCell><Badge variant="neutral">{n.channel}</Badge></TableCell>
                  <TableCell className="font-mono text-xs">{n.template}</TableCell>
                  <TableCell className="tabular-nums">{n.attempts}</TableCell>
                  <TableCell><Badge variant={n.status === 'DELIVERED' ? 'success' : n.status === 'QUEUED' ? 'primary' : 'danger'} dot>{n.status}</Badge></TableCell>
                  <TableCell className="text-right">
                    {n.status !== 'DELIVERED' ? (
                      <Button size="sm" variant="outline" leftIcon={<RotateCw className="h-3.5 w-3.5" />} onClick={() => { retryDemoNotification(n.id); setNotice(`Retried ${n.channel} notification for ${n.candidateName} — marked DELIVERED.`); }}>
                        Retry
                      </Button>
                    ) : <span className="text-xs text-navy-400">—</span>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </div>
  );
}

export function DepartmentOperationsPage() {
  const { db, retryDepartmentDelivery } = useDemoDb();
  const [candidateLookup, setCandidateLookup] = useState('CAND-1001');
  const [verifiedMsg, setVerifiedMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleVerify = (e: FormEvent) => {
    e.preventDefault();
    const match = db.candidates.find(
      (c) => c.id === candidateLookup.trim().toUpperCase() || c.applicationNo === candidateLookup.trim().toUpperCase()
    );
    if (!match) {
      setVerifiedMsg(`No candidate found for "${candidateLookup}".`);
      return;
    }
    setVerifiedMsg(
      `VERIFIED · ${match.fullName} (${match.applicationNo}) · Merit Rank #${match.rank} · Normalised Score: ${(match.normalisedMarks ?? 0).toFixed(2)} · Result Rev v${db.publication.publicationVersion} · Status: ${db.publication.status}.`
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-navy">Department Selection & Verification</h2>
        <p className="mt-0.5 text-[13px] text-navy-500">
          Selection notification delivery monitoring and authorised department result authenticity verification.
        </p>
      </div>

      {notice && <div role="status" className="rounded-lg border border-green-200 bg-success-50 px-4 py-2.5 text-[13px] text-success-700">{notice}</div>}

      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-brand" /> Verify Candidate Result Authenticity</CardTitle>
            <CardDescription>Enter Candidate ID (e.g. CAND-1001) or Application No (e.g. PH-2026-004182)</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <form onSubmit={handleVerify} className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1"><Input value={candidateLookup} onChange={(e) => setCandidateLookup(e.target.value)} placeholder="CAND-1001" /></div>
            <Button type="submit">Verify Record</Button>
          </form>
          {verifiedMsg && (
            <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-success-50 px-4 py-3 text-xs font-medium text-success-700">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{verifiedMsg}</span>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Building2 className="h-4 w-4 text-brand" /> Department Notification Deliveries</CardTitle></CardHeader>
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Department</TableHead>
                <TableHead>Endpoint</TableHead>
                <TableHead>Sent / Ack</TableHead>
                <TableHead>Pending</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {db.departments.map((d) => (
                <TableRow key={d.id}>
                  <TableCell><div className="font-semibold text-navy">{d.departmentName}</div><div className="font-mono text-[11px] text-navy-500">{d.departmentCode}</div></TableCell>
                  <TableCell><Badge variant={d.endpointStatus === 'HEALTHY' ? 'success' : 'warning'}>{d.endpointStatus}</Badge></TableCell>
                  <TableCell className="tabular-nums text-xs">{d.acknowledged} / {d.candidatesSent}</TableCell>
                  <TableCell className="tabular-nums text-xs font-medium">{d.pending}</TableCell>
                  <TableCell><Badge variant={d.status === 'DELIVERED' ? 'success' : 'warning'} dot>{d.status}</Badge></TableCell>
                  <TableCell className="text-right">
                    {d.pending > 0 ? (
                      <Button size="sm" variant="outline" leftIcon={<RotateCw className="h-3.5 w-3.5" />} onClick={() => { retryDepartmentDelivery(d.id); setNotice(`Synced ${d.pending} pending notices to ${d.departmentName}.`); }}>
                        Retry Sync
                      </Button>
                    ) : <span className="text-xs text-navy-400">Synced</span>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </div>
  );
}
