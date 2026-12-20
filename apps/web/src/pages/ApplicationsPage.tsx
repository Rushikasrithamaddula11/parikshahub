import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Eye, Flag, Plus, Search, XCircle } from 'lucide-react';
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
import { useDemoDb, type ApplicationStatus, type DemoCandidate } from '@/data/demoDatabase';

const STATUS_BADGE: Record<ApplicationStatus, BadgeVariant> = {
  APPROVED: 'success',
  PAYMENT_PENDING: 'warning',
  UNDER_REVIEW: 'primary',
  FLAGGED: 'danger',
  REJECTED: 'danger',
};

export function ApplicationsPage() {
  const { db, updateApplicationStatus } = useDemoDb();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selected, setSelected] = useState<DemoCandidate | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.candidates.filter((c) => {
      const matchStatus = statusFilter === 'ALL' || c.applicationStatus === statusFilter;
      const matchSearch =
        !q ||
        c.fullName.toLowerCase().includes(q) ||
        c.applicationNo.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.registrationNo.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [db.candidates, search, statusFilter]);

  const counts = useMemo(
    () => ({
      total: db.candidates.length,
      approved: db.candidates.filter((c) => c.applicationStatus === 'APPROVED').length,
      pending: db.candidates.filter((c) => c.applicationStatus === 'PAYMENT_PENDING' || c.applicationStatus === 'UNDER_REVIEW').length,
      flagged: db.candidates.filter((c) => c.applicationStatus === 'FLAGGED' || c.applicationStatus === 'REJECTED').length,
    }),
    [db.candidates]
  );

  const setStatus = (cand: DemoCandidate, status: ApplicationStatus) => {
    updateApplicationStatus(cand.id, status);
    setSelected({ ...cand, applicationStatus: status });
    setNotice(`${cand.applicationNo} (${cand.fullName}) updated to ${status}.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-navy">Applications Management</h2>
          <p className="mt-0.5 text-[13px] text-navy-500">
            Review candidate submissions, 3-district preferences, accessibility accommodations, and eligibility status.
          </p>
        </div>
        <Link to="/dashboard/register">
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />}>
            New Application
          </Button>
        </Link>
      </div>

      {notice && (
        <div role="status" className="rounded-lg border border-green-200 bg-success-50 px-4 py-2.5 text-[13px] text-success-700">
          {notice}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total Applications', value: counts.total, tone: 'text-navy' },
          { label: 'Approved / Eligible', value: counts.approved, tone: 'text-success-700' },
          { label: 'Pending / Review', value: counts.pending, tone: 'text-warning-700' },
          { label: 'Flagged / Rejected', value: counts.flagged, tone: 'text-danger-700' },
        ].map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="p-5">
              <p className="text-[13px] font-medium text-navy-500">{kpi.label}</p>
              <p className={`mt-2 text-2xl font-bold tabular-nums ${kpi.tone}`}>{kpi.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="flex-col sm:flex-row sm:items-center gap-3">
          <CardTitle>Submitted Applications ({filtered.length})</CardTitle>
          <div className="flex flex-col sm:flex-row gap-2.5 w-full sm:w-auto">
            <div className="sm:w-64">
              <Input
                placeholder="Search name, app no, city…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>
            <div className="sm:w-48">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[
                  { label: 'All Statuses', value: 'ALL' },
                  { label: 'Approved', value: 'APPROVED' },
                  { label: 'Payment Pending', value: 'PAYMENT_PENDING' },
                  { label: 'Under Review', value: 'UNDER_REVIEW' },
                  { label: 'Flagged', value: 'FLAGGED' },
                  { label: 'Rejected', value: 'REJECTED' },
                ]}
              />
            </div>
          </div>
        </CardHeader>
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Application No</TableHead>
                <TableHead>Candidate</TableHead>
                <TableHead>District Preferences</TableHead>
                <TableHead>Accessibility</TableHead>
                <TableHead>Fee</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-mono text-xs font-medium text-navy whitespace-nowrap">
                    {c.applicationNo}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-navy">{c.fullName}</div>
                    <div className="text-[11px] text-navy-500">{c.category} · {c.city}, {c.state}</div>
                  </TableCell>
                  <TableCell className="text-xs font-mono text-navy-700 whitespace-nowrap">
                    {c.preferences.join(' → ')}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {c.requiresGroundFloor || c.requiresScribe ? (
                      <div className="flex gap-1.5">
                        {c.requiresGroundFloor && <Badge variant="primary">Ground Floor</Badge>}
                        {c.requiresScribe && <Badge variant="warning">Scribe</Badge>}
                      </div>
                    ) : (
                      <span className="text-xs text-navy-400">Standard</span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {c.feeWaived ? (
                      <Badge variant="success">Waived (₹0)</Badge>
                    ) : (
                      <span className="font-medium text-navy tabular-nums">₹{c.feeAmount}</span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Badge variant={STATUS_BADGE[c.applicationStatus]} dot>
                      {c.applicationStatus.replace('_', ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <Button variant="ghost" size="sm" leftIcon={<Eye className="h-3.5 w-3.5" />} onClick={() => setSelected(c)}>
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
        title={selected ? `${selected.fullName} (${selected.applicationNo})` : 'Application'}
        description="Update eligibility decision inside the interactive dummy database."
        size="lg"
        footer={
          selected && (
            <div className="flex flex-wrap justify-between w-full gap-2">
              <div className="flex gap-2">
                <Button size="sm" variant="primary" leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />} onClick={() => setStatus(selected, 'APPROVED')}>
                  Approve
                </Button>
                <Button size="sm" variant="outline" leftIcon={<Flag className="h-3.5 w-3.5" />} onClick={() => setStatus(selected, 'FLAGGED')}>
                  Flag
                </Button>
                <Button size="sm" variant="danger" leftIcon={<XCircle className="h-3.5 w-3.5" />} onClick={() => setStatus(selected, 'REJECTED')}>
                  Reject
                </Button>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setSelected(null)}>Close</Button>
            </div>
          )
        }
      >
        {selected && (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
            <div><dt className="text-xs text-navy-500">Registration No</dt><dd className="font-mono font-medium text-navy">{selected.registrationNo}</dd></div>
            <div><dt className="text-xs text-navy-500">Status</dt><dd className="mt-0.5"><Badge variant={STATUS_BADGE[selected.applicationStatus]} dot>{selected.applicationStatus}</Badge></dd></div>
            <div><dt className="text-xs text-navy-500">Date of Birth</dt><dd className="text-navy">{selected.dob}</dd></div>
            <div><dt className="text-xs text-navy-500">Category / Gender</dt><dd className="text-navy">{selected.category} · {selected.gender}</dd></div>
            <div><dt className="text-xs text-navy-500">Contact</dt><dd className="text-navy">{selected.email} · {selected.phone}</dd></div>
            <div><dt className="text-xs text-navy-500">District Preferences</dt><dd className="font-mono text-navy">{selected.preferences.join(' → ')}</dd></div>
            <div><dt className="text-xs text-navy-500">Ground Floor Required</dt><dd className="text-navy">{selected.requiresGroundFloor ? 'Yes' : 'No'}</dd></div>
            <div><dt className="text-xs text-navy-500">Scribe Required</dt><dd className="text-navy">{selected.requiresScribe ? 'Yes' : 'No'}</dd></div>
          </dl>
        )}
      </Modal>
    </div>
  );
}
