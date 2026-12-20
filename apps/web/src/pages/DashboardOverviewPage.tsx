import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  Building2,
  Eye,
  IdCard,
  Layers,
  MessageSquareWarning,
  Search,
  Server,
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
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Modal,
  SampleDataBanner,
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
import {
  SAMPLE_ACTIVITY_FEED,
  SAMPLE_APPLICATIONS,
  SAMPLE_KPI_METRICS,
  SAMPLE_PIPELINE_UNITS,
  SAMPLE_VOLUME_BARS,
  type ApplicationRowStatus,
  type SampleApplicationRecord,
} from '@/data/samplePresentationData';

const KPI_ICONS = {
  applications: Users,
  centres: Building2,
  'admit-cards': IdCard,
  objections: MessageSquareWarning,
} as const;

const STATUS_BADGE_MAP: Record<ApplicationRowStatus, BadgeVariant> = {
  'Admit Card Ready': 'success',
  Confirmed: 'primary',
  'Payment Pending': 'warning',
  'Under Review': 'neutral',
  Flagged: 'danger',
};

const FEE_BADGE_MAP: Record<SampleApplicationRecord['feeStatus'], BadgeVariant> = {
  Paid: 'success',
  Pending: 'warning',
  Failed: 'danger',
};

const STATUS_FILTER_OPTIONS = [
  { label: 'All Statuses', value: 'ALL' },
  { label: 'Admit Card Ready', value: 'Admit Card Ready' },
  { label: 'Confirmed', value: 'Confirmed' },
  { label: 'Payment Pending', value: 'Payment Pending' },
  { label: 'Under Review', value: 'Under Review' },
  { label: 'Flagged', value: 'Flagged' },
];

export function DashboardOverviewPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedRecord, setSelectedRecord] = useState<SampleApplicationRecord | null>(null);
  const [statesModalOpen, setStatesModalOpen] = useState(false);
  const [previewState, setPreviewState] = useState<'loading' | 'empty' | 'error'>('loading');

  const filteredApplications = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return SAMPLE_APPLICATIONS.filter((row) => {
      const matchesStatus = statusFilter === 'ALL' || row.status === statusFilter;
      const matchesQuery =
        query.length === 0 ||
        row.applicationNo.toLowerCase().includes(query) ||
        row.candidateName.toLowerCase().includes(query) ||
        row.preferredCity.toLowerCase().includes(query) ||
        row.examCycle.toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });
  }, [searchQuery, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Explicit Sample Presentation Data Notice */}
      <SampleDataBanner />

      {/* Heading Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-navy">Operations Overview</h2>
          <p className="mt-0.5 text-[13px] text-navy-500">
            Unified command view across Application, Exam Operations, and Evaluation services.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Layers className="h-3.5 w-3.5" />}
            onClick={() => setStatesModalOpen(true)}
          >
            Preview UI States
          </Button>
          <Link to="/dashboard/health">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Activity className="h-3.5 w-3.5" />}
            >
              Check Live Services
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <section aria-label="Sample key performance indicators" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {SAMPLE_KPI_METRICS.map((metric) => {
          const Icon = KPI_ICONS[metric.id as keyof typeof KPI_ICONS] ?? Users;
          const badgeVariant: BadgeVariant =
            metric.deltaTone === 'positive'
              ? 'success'
              : metric.deltaTone === 'warning'
                ? 'warning'
                : 'neutral';
          return (
            <Card key={metric.id} className="transition-shadow duration-150 hover:shadow-elevated">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-medium text-navy-500">{metric.label}</p>
                    <p className="mt-2 text-2xl font-bold tracking-tight text-navy tabular-nums">
                      {metric.value}
                    </p>
                  </div>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand border border-brand-100">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>
                <div className="mt-3.5 flex items-center justify-between gap-2 pt-3 border-t border-surface-border/70">
                  <span className="text-[11px] text-navy-500 truncate">{metric.subtitle}</span>
                  <Badge variant={badgeVariant}>{metric.delta}</Badge>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </section>

      {/* Main Analytics + Architecture Row */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Sample Weekly Volume Visualization */}
        <Card className="xl:col-span-7 flex flex-col">
          <CardHeader>
            <div>
              <CardTitle>Registration vs Seat Allocation Trend</CardTitle>
              <CardDescription>
                Illustrative 7-day intake chart (sample presentation data, not live metrics)
              </CardDescription>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-medium text-navy-600 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-brand" aria-hidden="true" />
                Applications
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-navy" aria-hidden="true" />
                Allocated
              </span>
            </div>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-end pt-6">
            <div className="grid grid-cols-7 gap-3 sm:gap-5 items-end h-52">
              {SAMPLE_VOLUME_BARS.map((day) => (
                <div key={day.label} className="flex flex-col items-center gap-2 h-full justify-end">
                  <div className="flex items-end gap-1 sm:gap-1.5 w-full justify-center h-full pt-2">
                    <div
                      className="w-3 sm:w-4 rounded-t bg-brand transition-all duration-300 hover:bg-brand-700"
                      style={{ height: `${day.applications}%` }}
                      title={`${day.label}: ${day.applications}% relative sample intake`}
                    />
                    <div
                      className="w-3 sm:w-4 rounded-t bg-navy transition-all duration-300 hover:bg-navy-700"
                      style={{ height: `${day.allocated}%` }}
                      title={`${day.label}: ${day.allocated}% relative sample allocation`}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-navy-500">{day.label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Service & Worker Topology Card */}
        <Card className="xl:col-span-5 flex flex-col">
          <CardHeader>
            <div>
              <CardTitle>Service & Worker Topology</CardTitle>
              <CardDescription>
                Phase 1 scaffold inventory across monorepo workspaces
              </CardDescription>
            </div>
            <Link
              to="/dashboard/health"
              className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline shrink-0"
            >
              Health
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <div className="divide-y divide-surface-border/80">
            {SAMPLE_PIPELINE_UNITS.map((unit) => (
              <div
                key={unit.id}
                className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-surface-canvas/70 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-navy-700">
                    <Server className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-navy truncate">{unit.name}</p>
                    <p className="text-[11px] text-navy-500 truncate">
                      {unit.portOrQueue} · {unit.databaseOrBroker}
                    </p>
                  </div>
                </div>
                <Badge variant={unit.kind === 'Service' ? 'primary' : 'neutral'}>
                  {unit.kind}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Applications Data Table + Activity Feed */}
      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <CardHeader className="flex-col sm:flex-row sm:items-center">
            <div>
              <CardTitle>Recent Applications Queue</CardTitle>
              <CardDescription>
                Sample presentation records — click View to inspect the reusable Modal component
              </CardDescription>
            </div>
            <Badge variant="warning" dot>
              Sample Data
            </Badge>
          </CardHeader>

          {/* Filter bar */}
          <div className="flex flex-col sm:flex-row gap-3 border-b border-surface-border/80 bg-surface-canvas/50 px-5 py-3.5">
            <div className="flex-1">
              <Input
                placeholder="Filter by name, ID, exam cycle, or city…"
                aria-label="Filter sample applications"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>
            <div className="sm:w-52">
              <Select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={STATUS_FILTER_OPTIONS}
              />
            </div>
          </div>

          {filteredApplications.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No matching sample records"
                description="Try clearing your search term or selecting a different status filter."
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('ALL');
                    }}
                  >
                    Clear filters
                  </Button>
                }
              />
            </div>
          ) : (
            <TableContainer>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Application ID</TableHead>
                    <TableHead>Candidate</TableHead>
                    <TableHead>City</TableHead>
                    <TableHead>Fee</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredApplications.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-mono text-xs font-medium text-navy whitespace-nowrap">
                        {row.applicationNo}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-navy">{row.candidateName}</div>
                        <div className="text-[11px] text-navy-500">{row.examCycle}</div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{row.preferredCity}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        <div className="font-medium text-navy tabular-nums">
                          {row.amountFormatted}
                        </div>
                        <Badge variant={FEE_BADGE_MAP[row.feeStatus]} className="mt-1">
                          {row.feeStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge variant={STATUS_BADGE_MAP[row.status]} dot>
                          {row.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <Button
                          variant="ghost"
                          size="sm"
                          leftIcon={<Eye className="h-3.5 w-3.5" />}
                          onClick={() => setSelectedRecord(row)}
                        >
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Card>

        {/* Activity Feed */}
        <Card className="xl:col-span-4 flex flex-col">
          <CardHeader>
            <div>
              <CardTitle>Pipeline Activity</CardTitle>
              <CardDescription>Illustrative event stream preview</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {SAMPLE_ACTIVITY_FEED.map((item) => {
              const dotColor =
                item.tone === 'success'
                  ? 'bg-success'
                  : item.tone === 'warning'
                    ? 'bg-warning'
                    : 'bg-brand';
              return (
                <div key={item.id} className="flex items-start gap-3">
                  <span
                    className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${dotColor}`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1 border-b border-surface-border/70 pb-3.5 last:border-b-0 last:pb-0">
                    <p className="text-[13px] font-medium text-navy">{item.title}</p>
                    <p className="mt-0.5 text-xs text-navy-500 leading-5">{item.detail}</p>
                    <p className="mt-1 text-[11px] font-medium text-slate-400">
                      {item.timestamp}
                    </p>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Record Inspection Modal */}
      <Modal
        open={Boolean(selectedRecord)}
        onClose={() => setSelectedRecord(null)}
        title={selectedRecord?.applicationNo ?? 'Application Record'}
        description="Illustrative sample presentation record — not retrieved from PostgreSQL."
        footer={
          <Button variant="outline" size="sm" onClick={() => setSelectedRecord(null)}>
            Close
          </Button>
        }
      >
        {selectedRecord && (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
            <div>
              <dt className="text-xs font-medium text-navy-500">Candidate Name</dt>
              <dd className="mt-0.5 font-semibold text-navy">{selectedRecord.candidateName}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-navy-500">Exam Cycle</dt>
              <dd className="mt-0.5 font-medium text-navy">{selectedRecord.examCycle}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-navy-500">Category</dt>
              <dd className="mt-0.5 text-navy-700">{selectedRecord.category}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-navy-500">Preferred City</dt>
              <dd className="mt-0.5 text-navy-700">{selectedRecord.preferredCity}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-navy-500">Fee Amount</dt>
              <dd className="mt-0.5 font-medium text-navy tabular-nums">
                {selectedRecord.amountFormatted}{' '}
                <Badge variant={FEE_BADGE_MAP[selectedRecord.feeStatus]} className="ml-1.5">
                  {selectedRecord.feeStatus}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-navy-500">Application Status</dt>
              <dd className="mt-1">
                <Badge variant={STATUS_BADGE_MAP[selectedRecord.status]} dot>
                  {selectedRecord.status}
                </Badge>
              </dd>
            </div>
            <div className="sm:col-span-2 pt-2 border-t border-surface-border">
              <dt className="text-xs font-medium text-navy-500">Submitted Timestamp (Sample)</dt>
              <dd className="mt-0.5 text-navy-700">{selectedRecord.submittedAt}</dd>
            </div>
          </dl>
        )}
      </Modal>

      {/* Design System States Preview Modal */}
      <Modal
        open={statesModalOpen}
        onClose={() => setStatesModalOpen(false)}
        title="Reusable Feedback States"
        description="Preview the shared Loading, Empty, and Error components in the design system."
        size="lg"
        footer={
          <Button variant="primary" size="sm" onClick={() => setStatesModalOpen(false)}>
            Done
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['loading', 'empty', 'error'] as const).map((mode) => (
              <Button
                key={mode}
                size="sm"
                variant={previewState === mode ? 'primary' : 'outline'}
                onClick={() => setPreviewState(mode)}
              >
                {mode.charAt(0).toUpperCase() + mode.slice(1)} State
              </Button>
            ))}
          </div>

          {previewState === 'loading' && (
            <LoadingState
              title="Fetching examination cycle records…"
              description="Skeleton loaders preserve visual stability while API requests complete."
            />
          )}
          {previewState === 'empty' && (
            <EmptyState
              title="No admit cards queued yet"
              description="Once payment verification events arrive in Phase 2, generated batches will appear here."
              action={
                <Button variant="outline" size="sm" onClick={() => setPreviewState('loading')}>
                  Switch to Loading
                </Button>
              }
            />
          )}
          {previewState === 'error' && (
            <ErrorState
              title="Could not connect to exam-operations-service"
              description="Ensure the service is running locally on port 4002 and retry the request."
              onRetry={() => setPreviewState('loading')}
            />
          )}
        </div>
      </Modal>
    </div>
  );
}
