import {
  Activity,
  Award,
  Building2,
  ClipboardCheck,
  CreditCard,
  FileKey2,
  FileText,
  IdCard,
  LayoutDashboard,
  BellRing,
  MessageSquareWarning,
  ScanLine,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  service?: string;
  phaseNote?: string;
  description: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      {
        label: 'Dashboard',
        to: '/dashboard',
        icon: LayoutDashboard,
        description: 'Operational summary with clearly labelled sample presentation data.',
      },
    ],
  },
  {
    title: 'Application & Payment',
    items: [
      {
        label: 'Candidate Registration',
        to: '/dashboard/register',
        icon: Users,
        service: 'application-service',
        description: 'Live candidate registration and application submission wired to application-service.',
      },
      {
        label: 'Applications',
        to: '/dashboard/applications',
        icon: FileText,
        service: 'application-service',
        description: 'Candidate registrations, eligibility verification, and submission lifecycle.',
      },
      {
        label: 'Payments',
        to: '/dashboard/payments',
        icon: CreditCard,
        service: 'application-service',
        description: 'Idempotent examination fee processing, reconciliation, and refunds.',
      },
    ],
  },
  {
    title: 'Exam Operations',
    items: [
      {
        label: 'Exam Centres',
        to: '/dashboard/centres',
        icon: Building2,
        service: 'exam-operations-service',
        description: 'Venue registry, seating capacity matrices, and city-level readiness.',
      },
      {
        label: 'Seat Allocation',
        to: '/dashboard/allocation',
        icon: ClipboardCheck,
        service: 'exam-operations-service',
        description: 'Asynchronous rule-based seat allocation powered by allocation-worker.',
      },
      {
        label: 'Admit Cards',
        to: '/dashboard/admit-cards',
        icon: IdCard,
        service: 'exam-operations-service',
        description: 'PDF admit card generation, SHA-256 verification, and MinIO storage.',
      },
      {
        label: 'Sheet Scanning',
        to: '/dashboard/scanning',
        icon: ScanLine,
        service: 'exam-operations-service',
        description: 'Batch answer sheet uploads and queue dispatch for scanning-scoring-worker.',
      },
    ],
  },
  {
    title: 'Evaluation & Results',
    items: [
      {
        label: 'Answer Keys',
        to: '/dashboard/answer-keys',
        icon: FileKey2,
        service: 'evaluation-service',
        description: 'Versioned provisional and final answer key governance.',
      },
      {
        label: 'Objections',
        to: '/dashboard/objections',
        icon: MessageSquareWarning,
        service: 'evaluation-service',
        description: 'Candidate challenge submission, review queue, and resolution audit trail.',
      },
      {
        label: 'Scoring & Normalisation',
        to: '/dashboard/scoring',
        icon: FileText,
        service: 'evaluation-service',
        description: 'Raw scoring runs, multi-shift normalisation formulas, and merit computation.',
      },
      {
        label: 'Results Publication',
        to: '/dashboard/results',
        icon: Award,
        service: 'evaluation-service',
        description: 'Signed result gazettes, scorecard artifacts, and controlled publication.',
      },
    ],
  },
  {
    title: 'System',
    items: [
      {
        label: 'Notifications',
        to: '/dashboard/notifications',
        icon: BellRing,
        service: 'notification-service',
        phaseNote: 'Phase 6 foundation',
        description: 'Notification channel delivery, provider receipts, and retry operations.',
      },
      {
        label: 'Departments',
        to: '/dashboard/departments',
        icon: Building2,
        service: 'notification-service',
        phaseNote: 'Phase 6 foundation',
        description: 'Signed selection notifications and department delivery recovery.',
      },
      {
        label: 'System Health',
        to: '/dashboard/health',
        icon: Activity,
        description: 'Live health probe against local backend services and infrastructure readiness.',
      },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items);
