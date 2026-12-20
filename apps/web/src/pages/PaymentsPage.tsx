import { useMemo, useState } from 'react';
import { CheckCircle2, Download, History, Search, XCircle } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Modal,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  type BadgeVariant,
} from '@/components/ui';
import { useDemoDb, type DemoPayment, type PaymentStatus } from '@/data/demoDatabase';

const PAY_BADGE: Record<PaymentStatus, BadgeVariant> = {
  SUCCEEDED: 'success',
  WAIVED: 'primary',
  INITIATED: 'warning',
  FAILED: 'danger',
};

export function PaymentsPage() {
  const { db, simulatePaymentWebhook } = useDemoDb();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [selected, setSelected] = useState<DemoPayment | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.payments.filter((p) => {
      const okStatus = filter === 'ALL' || p.status === filter;
      const okQuery =
        !q ||
        p.candidateName.toLowerCase().includes(q) ||
        p.applicationNo.toLowerCase().includes(q) ||
        p.gatewayRef.toLowerCase().includes(q) ||
        p.idempotencyKey.toLowerCase().includes(q);
      return okStatus && okQuery;
    });
  }, [db.payments, search, filter]);

  const totalCollected = db.payments
    .filter((p) => p.status === 'SUCCEEDED')
    .reduce((sum, p) => sum + p.amount, 0);

  const handleWebhook = (payment: DemoPayment, outcome: 'SUCCEEDED' | 'FAILED') => {
    const msg = simulatePaymentWebhook(payment.id, outcome);
    setNotice(msg);
    const refreshed = db.payments.find((p) => p.id === payment.id);
    if (refreshed) setSelected(null);
  };

  const handleExportCsv = () => {
    const csv = [
      'ApplicationNo,Candidate,AmountINR,Method,Status,IdempotencyKey,GatewayRef',
      ...filtered.map((p) => `${p.applicationNo},"${p.candidateName}",${p.amount},${p.method},${p.status},${p.idempotencyKey},"${p.gatewayRef}"`),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'parikshahub-demo-payments.csv';
    a.click();
    URL.revokeObjectURL(url);
    setNotice('Exported filtered payment ledger to CSV.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-navy">Payments & Reconciliation</h2>
          <p className="mt-0.5 text-[13px] text-navy-500">
            Idempotent ₹500 application fee ledger with duplicate webhook protection and immutable audit history.
          </p>
        </div>
        <Button size="sm" variant="outline" leftIcon={<Download className="h-4 w-4" />} onClick={handleExportCsv}>
          Export CSV
        </Button>
      </div>

      {notice && (
        <div role="status" className="rounded-lg border border-blue-200 bg-brand-50 px-4 py-2.5 text-[13px] text-brand-800">
          {notice}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card><CardContent className="p-5"><p className="text-[13px] text-navy-500">Collected (Demo)</p><p className="mt-2 text-2xl font-bold text-success-700 tabular-nums">₹{totalCollected.toLocaleString()}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-[13px] text-navy-500">Succeeded Payments</p><p className="mt-2 text-2xl font-bold text-navy tabular-nums">{db.payments.filter((p) => p.status === 'SUCCEEDED').length}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-[13px] text-navy-500">Awaiting Callback</p><p className="mt-2 text-2xl font-bold text-warning-700 tabular-nums">{db.payments.filter((p) => p.status === 'INITIATED').length}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-[13px] text-navy-500">Full Fee Waivers</p><p className="mt-2 text-2xl font-bold text-brand tabular-nums">{db.payments.filter((p) => p.status === 'WAIVED').length}</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader className="flex-col sm:flex-row sm:items-center gap-3">
          <CardTitle>Transaction Ledger ({filtered.length})</CardTitle>
          <div className="flex flex-col sm:flex-row gap-2.5 w-full sm:w-auto">
            <div className="sm:w-64">
              <Input placeholder="Search app no, txn, key…" value={search} onChange={(e) => setSearch(e.target.value)} leftIcon={<Search className="h-4 w-4" />} />
            </div>
            <div className="sm:w-44">
              <Select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                options={[
                  { label: 'All Statuses', value: 'ALL' },
                  { label: 'Succeeded', value: 'SUCCEEDED' },
                  { label: 'Initiated', value: 'INITIATED' },
                  { label: 'Failed', value: 'FAILED' },
                  { label: 'Waived', value: 'WAIVED' },
                ]}
              />
            </div>
          </div>
        </CardHeader>
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Application / Candidate</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Idempotency Key</TableHead>
                <TableHead>Gateway Ref</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <div className="font-medium text-navy">{p.candidateName}</div>
                    <div className="font-mono text-[11px] text-navy-500">{p.applicationNo}</div>
                  </TableCell>
                  <TableCell className="text-xs text-navy-700">{p.method}</TableCell>
                  <TableCell className="font-mono text-[11px] text-navy-500">{p.idempotencyKey}</TableCell>
                  <TableCell className="font-mono text-[11px] text-navy-700">{p.gatewayRef}</TableCell>
                  <TableCell className="font-semibold text-navy tabular-nums">₹{p.amount}.00</TableCell>
                  <TableCell>
                    <Badge variant={PAY_BADGE[p.status]} dot>{p.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      {p.status === 'INITIATED' && (
                        <>
                          <Button size="sm" variant="ghost" title="Simulate Success Webhook" onClick={() => handleWebhook(p, 'SUCCEEDED')}>
                            <CheckCircle2 className="h-4 w-4 text-success" />
                          </Button>
                          <Button size="sm" variant="ghost" title="Simulate Failed Webhook" onClick={() => handleWebhook(p, 'FAILED')}>
                            <XCircle className="h-4 w-4 text-danger" />
                          </Button>
                        </>
                      )}
                      <Button size="sm" variant="ghost" leftIcon={<History className="h-3.5 w-3.5" />} onClick={() => setSelected(p)}>
                        Audit
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Payment Audit — ${selected.applicationNo}` : 'Payment Audit'}
        description="Immutable transaction history and duplicate webhook simulator."
        footer={
          selected && (
            <div className="flex flex-wrap justify-between w-full gap-2">
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => handleWebhook(selected, 'SUCCEEDED')}>
                  Replay Success Webhook
                </Button>
                <Button size="sm" variant="ghost" onClick={() => handleWebhook(selected, 'FAILED')}>
                  Send Late Failure
                </Button>
              </div>
              <Button size="sm" variant="primary" onClick={() => setSelected(null)}>Done</Button>
            </div>
          )
        }
      >
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-xs rounded-lg bg-surface-canvas p-3 border border-surface-border">
              <div><span className="text-navy-500 block">Order ID</span><strong className="font-mono text-navy">{selected.gatewayOrderId}</strong></div>
              <div><span className="text-navy-500 block">Status</span><Badge variant={PAY_BADGE[selected.status]} className="mt-0.5">{selected.status}</Badge></div>
            </div>
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-navy-500">Transaction Trail</p>
              {selected.transactions.map((txn) => (
                <div key={txn.id} className="flex items-start justify-between rounded-lg border border-surface-border p-3 text-xs">
                  <div>
                    <p className="font-semibold text-navy">{txn.event}</p>
                    <p className="text-navy-500">{txn.fromStatus} → {txn.toStatus} · <span className="font-mono">{txn.gatewayRef}</span></p>
                  </div>
                  <span className="text-[11px] text-navy-400">{new Date(txn.timestamp).toLocaleTimeString()}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
