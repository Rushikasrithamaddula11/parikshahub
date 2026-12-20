import { useMemo, useState } from 'react';
import { CheckCircle2, Search, XCircle } from 'lucide-react';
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
} from '@/components/ui';
import { useDemoDb, type DemoObjection, type ObjectionStatus } from '@/data/demoDatabase';

export function ObjectionsPage() {
  const { db, updateDemoObjection } = useDemoDb();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [selected, setSelected] = useState<DemoObjection | null>(null);
  const [notes, setNotes] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.objections.filter((o) => {
      const okStatus = filter === 'ALL' || o.status === filter;
      const okQuery =
        !q ||
        o.candidateName.toLowerCase().includes(q) ||
        o.objectionNo.toLowerCase().includes(q) ||
        String(o.questionNo).includes(q);
      return okStatus && okQuery;
    });
  }, [db.objections, search, filter]);

  const decide = (status: ObjectionStatus) => {
    if (!selected) return;
    updateDemoObjection(
      selected.id,
      status,
      notes.trim() || (status === 'ACCEPTED' ? 'Upheld; ₹100 objection fee refunded.' : 'Rejected after expert review.')
    );
    setNotice(`${selected.objectionNo} updated to ${status}${status === 'ACCEPTED' ? ' (₹100 fee refunded)' : ''}.`);
    setSelected(null);
    setNotes('');
  };

  const badgeVar = (s: ObjectionStatus) =>
    s === 'ACCEPTED' ? 'success' : s === 'REJECTED' ? 'danger' : s === 'UNDER_REVIEW' ? 'warning' : 'primary';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-navy">Answer Key Objections & Refunds</h2>
        <p className="mt-0.5 text-[13px] text-navy-500">
          Review ₹100 candidate question challenges, record expert committee decisions, and trigger automatic refunds for upheld objections.
        </p>
      </div>

      {notice && (
        <div role="status" className="rounded-lg border border-green-200 bg-success-50 px-4 py-2.5 text-[13px] text-success-700">
          {notice}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card><CardContent className="p-5"><p className="text-[13px] text-navy-500">Total Objections</p><p className="mt-2 text-2xl font-bold text-navy tabular-nums">{db.objections.length}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-[13px] text-navy-500">Open / Under Review</p><p className="mt-2 text-2xl font-bold text-warning-700 tabular-nums">{db.objections.filter((o) => o.status === 'OPEN' || o.status === 'UNDER_REVIEW').length}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-[13px] text-navy-500">Accepted (Refunded)</p><p className="mt-2 text-2xl font-bold text-success-700 tabular-nums">{db.objections.filter((o) => o.status === 'ACCEPTED').length}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-[13px] text-navy-500">Fees Refunded</p><p className="mt-2 text-2xl font-bold text-brand tabular-nums">₹{db.objections.filter((o) => o.feeStatus === 'REFUNDED').reduce((s, o) => s + o.amount, 0)}</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader className="flex-col sm:flex-row sm:items-center gap-3">
          <CardTitle>Objection Queue ({filtered.length})</CardTitle>
          <div className="flex gap-2.5 w-full sm:w-auto">
            <div className="sm:w-64"><Input placeholder="Search objection, Q#, name…" value={search} onChange={(e) => setSearch(e.target.value)} leftIcon={<Search className="h-4 w-4" />} /></div>
            <div className="sm:w-44">
              <Select value={filter} onChange={(e) => setFilter(e.target.value)} options={[
                { label: 'All Statuses', value: 'ALL' },
                { label: 'Open', value: 'OPEN' },
                { label: 'Under Review', value: 'UNDER_REVIEW' },
                { label: 'Accepted', value: 'ACCEPTED' },
                { label: 'Rejected', value: 'REJECTED' },
              ]} />
            </div>
          </div>
        </CardHeader>
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Objection / Candidate</TableHead>
                <TableHead>Question</TableHead>
                <TableHead>Proposed</TableHead>
                <TableHead>₹100 Fee</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((o) => (
                <TableRow key={o.id}>
                  <TableCell>
                    <div className="font-mono text-xs font-semibold text-navy">{o.objectionNo}</div>
                    <div className="text-xs text-navy-500">{o.candidateName} ({o.applicationNo})</div>
                  </TableCell>
                  <TableCell className="font-mono font-medium">Q{o.questionNo}</TableCell>
                  <TableCell><Badge variant="neutral">{o.proposedOption}</Badge></TableCell>
                  <TableCell><Badge variant={o.feeStatus === 'REFUNDED' ? 'primary' : 'success'}>{o.feeStatus}</Badge></TableCell>
                  <TableCell><Badge variant={badgeVar(o.status)} dot>{o.status.replace('_', ' ')}</Badge></TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" onClick={() => { setSelected(o); setNotes(o.resolutionNotes ?? ''); }}>
                      Review
                    </Button>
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
        title={selected ? `${selected.objectionNo} — Question ${selected.questionNo}` : 'Objection'}
        description="Accepting an objection automatically flags the ₹100 fee as REFUNDED."
        footer={
          selected && (
            <div className="flex flex-wrap justify-between w-full gap-2">
              <div className="flex gap-2">
                <Button size="sm" variant="primary" leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />} onClick={() => decide('ACCEPTED')}>Accept & Refund ₹100</Button>
                <Button size="sm" variant="danger" leftIcon={<XCircle className="h-3.5 w-3.5" />} onClick={() => decide('REJECTED')}>Reject</Button>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setSelected(null)}>Close</Button>
            </div>
          )
        }
      >
        {selected && (
          <div className="space-y-4 text-[13px]">
            <div className="rounded-lg bg-surface-canvas border border-surface-border p-3.5">
              <p className="text-xs font-semibold text-navy-500">Candidate Rationale</p>
              <p className="mt-1 text-navy">{selected.rationale}</p>
            </div>
            <Input label="Resolution Notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Record expert committee justification…" />
          </div>
        )}
      </Modal>
    </div>
  );
}
