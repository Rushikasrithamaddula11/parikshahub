/**
 * ============================================================================
 * SAMPLE PRESENTATION DATA — PHASE 1 UI PREVIEW ONLY
 * ============================================================================
 * This file contains static, illustrative data strictly for demonstrating
 * the PARIKSHAHUB design system, tables, KPI cards, and dashboard layout.
 *
 * It does NOT represent live backend records, real candidates, or active
 * database/queue integrations.
 * Replace with typed calls from `src/lib/apiClient.ts` during Phase 2.
 */

export const IS_SAMPLE_DATA = true;

export type ApplicationRowStatus =
  | 'Confirmed'
  | 'Payment Pending'
  | 'Admit Card Ready'
  | 'Under Review'
  | 'Flagged';

export interface SampleApplicationRecord {
  id: string;
  applicationNo: string;
  candidateName: string;
  examCycle: string;
  category: string;
  preferredCity: string;
  feeStatus: 'Paid' | 'Pending' | 'Failed';
  amountFormatted: string;
  status: ApplicationRowStatus;
  submittedAt: string;
}

export interface SampleKpiMetric {
  id: string;
  label: string;
  value: string;
  delta: string;
  deltaTone: 'positive' | 'neutral' | 'warning';
  subtitle: string;
}

export interface SamplePipelineUnit {
  id: string;
  name: string;
  kind: 'Service' | 'Worker';
  portOrQueue: string;
  databaseOrBroker: string;
  description: string;
  phaseStatus: 'Scaffold Ready';
}

export interface SampleActivityItem {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  tone: 'info' | 'success' | 'warning';
}

export const SAMPLE_KPI_METRICS: SampleKpiMetric[] = [
  {
    id: 'applications',
    label: 'Total Applications',
    value: '1,24,850',
    delta: '+8.4%',
    deltaTone: 'positive',
    subtitle: 'Illustrative cycle volume (CSE-2026)',
  },
  {
    id: 'centres',
    label: 'Active Exam Centres',
    value: '412',
    delta: '28 States',
    deltaTone: 'neutral',
    subtitle: 'Sample venue readiness count',
  },
  {
    id: 'admit-cards',
    label: 'Admit Cards Queued',
    value: '96,420',
    delta: '77.2%',
    deltaTone: 'positive',
    subtitle: 'Sample async worker batch',
  },
  {
    id: 'objections',
    label: 'Open Objections',
    value: '148',
    delta: 'Review Due',
    deltaTone: 'warning',
    subtitle: 'Sample provisional key window',
  },
];

export const SAMPLE_APPLICATIONS: SampleApplicationRecord[] = [
  {
    id: 'app-01',
    applicationNo: 'PH-2026-004182',
    candidateName: 'Aarav Kulkarni',
    examCycle: 'State Services Prelims 2026',
    category: 'General',
    preferredCity: 'Pune',
    feeStatus: 'Paid',
    amountFormatted: '₹500.00',
    status: 'Admit Card Ready',
    submittedAt: '18 Dec 2026, 10:14 AM',
  },
  {
    id: 'app-02',
    applicationNo: 'PH-2026-004183',
    candidateName: 'Priya Nair',
    examCycle: 'State Services Prelims 2026',
    category: 'OBC-NCL',
    preferredCity: 'Bengaluru',
    feeStatus: 'Paid',
    amountFormatted: '₹250.00',
    status: 'Confirmed',
    submittedAt: '18 Dec 2026, 11:02 AM',
  },
  {
    id: 'app-03',
    applicationNo: 'PH-2026-004184',
    candidateName: 'Rohan Deshmukh',
    examCycle: 'Technical Officer Grade-II',
    category: 'General',
    preferredCity: 'Hyderabad',
    feeStatus: 'Pending',
    amountFormatted: '₹500.00',
    status: 'Payment Pending',
    submittedAt: '18 Dec 2026, 11:45 AM',
  },
  {
    id: 'app-04',
    applicationNo: 'PH-2026-004185',
    candidateName: 'Meera Iyer',
    examCycle: 'State Services Prelims 2026',
    category: 'EWS',
    preferredCity: 'Chennai',
    feeStatus: 'Paid',
    amountFormatted: '₹250.00',
    status: 'Under Review',
    submittedAt: '18 Dec 2026, 12:20 PM',
  },
  {
    id: 'app-05',
    applicationNo: 'PH-2026-004186',
    candidateName: 'Kabir Sharma',
    examCycle: 'Junior Audit Officer 2026',
    category: 'General',
    preferredCity: 'New Delhi',
    feeStatus: 'Failed',
    amountFormatted: '₹500.00',
    status: 'Flagged',
    submittedAt: '18 Dec 2026, 01:08 PM',
  },
  {
    id: 'app-06',
    applicationNo: 'PH-2026-004187',
    candidateName: 'Ananya Verma',
    examCycle: 'State Services Prelims 2026',
    category: 'SC',
    preferredCity: 'Lucknow',
    feeStatus: 'Paid',
    amountFormatted: '₹125.00',
    status: 'Admit Card Ready',
    submittedAt: '18 Dec 2026, 02:15 PM',
  },
  {
    id: 'app-07',
    applicationNo: 'PH-2026-004188',
    candidateName: 'Vikramjit Singh',
    examCycle: 'Technical Officer Grade-II',
    category: 'OBC-NCL',
    preferredCity: 'Chandigarh',
    feeStatus: 'Paid',
    amountFormatted: '₹250.00',
    status: 'Confirmed',
    submittedAt: '18 Dec 2026, 03:42 PM',
  },
];

export const SAMPLE_PIPELINE_UNITS: SamplePipelineUnit[] = [
  {
    id: 'svc-app',
    name: 'application-service',
    kind: 'Service',
    portOrQueue: 'Port 4001',
    databaseOrBroker: 'parikshahub_application',
    description: 'Candidate registration, applications & payment processing',
    phaseStatus: 'Scaffold Ready',
  },
  {
    id: 'svc-ops',
    name: 'exam-operations-service',
    kind: 'Service',
    portOrQueue: 'Port 4002',
    databaseOrBroker: 'parikshahub_exam_ops',
    description: 'Centres, seat allocation, admit cards & answer sheet scans',
    phaseStatus: 'Scaffold Ready',
  },
  {
    id: 'svc-eval',
    name: 'evaluation-service',
    kind: 'Service',
    portOrQueue: 'Port 4003',
    databaseOrBroker: 'parikshahub_evaluation',
    description: 'Answer keys, objections, scoring, normalisation & results',
    phaseStatus: 'Scaffold Ready',
  },
  {
    id: 'wrk-alloc',
    name: 'allocation-worker',
    kind: 'Worker',
    portOrQueue: 'exam-ops.allocation.jobs',
    databaseOrBroker: 'RabbitMQ + MinIO',
    description: 'Async seat allocation & PDF admit card generation',
    phaseStatus: 'Scaffold Ready',
  },
  {
    id: 'wrk-scan',
    name: 'scanning-scoring-worker',
    kind: 'Worker',
    portOrQueue: 'evaluation.scoring.jobs',
    databaseOrBroker: 'RabbitMQ + MinIO',
    description: 'Async answer sheet scanning & scoring pipeline',
    phaseStatus: 'Scaffold Ready',
  },
];

export const SAMPLE_ACTIVITY_FEED: SampleActivityItem[] = [
  {
    id: 'act-1',
    title: 'Sample event: payment.completed',
    detail: 'Illustrative handoff from application-service to exam-ops.allocation.jobs',
    timestamp: '2 min ago',
    tone: 'success',
  },
  {
    id: 'act-2',
    title: 'Sample batch: Admit Card Generation',
    detail: 'Preview of allocation-worker processing regional PDF queue',
    timestamp: '14 min ago',
    tone: 'info',
  },
  {
    id: 'act-3',
    title: 'Sample alert: Objection Window Review',
    detail: 'Provisional key dispute review queued under evaluation-service',
    timestamp: '48 min ago',
    tone: 'warning',
  },
  {
    id: 'act-4',
    title: 'Architecture note: DB-per-service enforced',
    detail: 'Each backend service maintains its own isolated Prisma schema',
    timestamp: 'Phase 1',
    tone: 'info',
  },
];

export const SAMPLE_VOLUME_BARS = [
  { label: 'Mon', applications: 62, allocated: 44 },
  { label: 'Tue', applications: 78, allocated: 58 },
  { label: 'Wed', applications: 91, allocated: 72 },
  { label: 'Thu', applications: 84, allocated: 69 },
  { label: 'Fri', applications: 96, allocated: 83 },
  { label: 'Sat', applications: 70, allocated: 64 },
  { label: 'Sun', applications: 54, allocated: 51 },
];
