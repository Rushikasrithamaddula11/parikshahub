import {
  Activity,
  Award,
  BellRing,
  Building2,
  ClipboardCheck,
  CreditCard,
  FileKey2,
  FileText,
  IdCard,
  LayoutDashboard,
  LifeBuoy,
  MessageSquareWarning,
  ScanLine,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { PortalRole } from '@/lib/roleContext';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  service?: string;
  description: string;
  allowedRoles: PortalRole[];
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

const ALL_STAFF: PortalRole[] = [
  'HELPDESK_AGENT',
  'EXAM_CONTROLLER',
  'FINANCE_ADMIN',
  'EVALUATION_ADMIN',
  'SYSTEM_ADMIN',
  'DEPARTMENT_OFFICER',
];

export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      {
        label: 'Dashboard',
        to: '/dashboard',
        icon: LayoutDashboard,
        description: 'Role-aware operational overview backed by the interactive demo database.',
        allowedRoles: ['CANDIDATE', ...ALL_STAFF],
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
        description: 'Register candidate profile, select 3 district preferences, accessibility & fee waiver.',
        allowedRoles: ['CANDIDATE', 'EXAM_CONTROLLER', 'SYSTEM_ADMIN'],
      },
      {
        label: 'Applications',
        to: '/dashboard/applications',
        icon: FileText,
        service: 'application-service',
        description: 'Review candidate submissions, eligibility verification, and application status.',
        allowedRoles: ['CANDIDATE', 'HELPDESK_AGENT', 'EXAM_CONTROLLER', 'FINANCE_ADMIN', 'SYSTEM_ADMIN'],
      },
      {
        label: 'Payments',
        to: '/dashboard/payments',
        icon: CreditCard,
        service: 'application-service',
        description: 'Idempotent ₹500 fee ledger, webhook simulator, fee waivers, and audit history.',
        allowedRoles: ['CANDIDATE', 'HELPDESK_AGENT', 'FINANCE_ADMIN', 'SYSTEM_ADMIN'],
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
        description: 'Venue registry, shift-wise capacity matrices, and accessibility readiness.',
        allowedRoles: ['EXAM_CONTROLLER', 'HELPDESK_AGENT', 'SYSTEM_ADMIN'],
      },
      {
        label: 'Seat Allocation',
        to: '/dashboard/allocation',
        icon: ClipboardCheck,
        service: 'exam-operations-service',
        description: 'Deterministic seat allocation runs, preference fallback, and capacity utilization.',
        allowedRoles: ['CANDIDATE', 'EXAM_CONTROLLER', 'HELPDESK_AGENT', 'SYSTEM_ADMIN'],
      },
      {
        label: 'Admit Cards',
        to: '/dashboard/admit-cards',
        icon: IdCard,
        service: 'exam-operations-service',
        description: 'Admit card preview, revision history, high-priority reissue, and public QR verification.',
        allowedRoles: ['CANDIDATE', 'EXAM_CONTROLLER', 'HELPDESK_AGENT', 'SYSTEM_ADMIN'],
      },
      {
        label: 'Sheet Scanning',
        to: '/dashboard/scanning',
        icon: ScanLine,
        service: 'exam-operations-service',
        description: 'Chunked batch uploads, resume interrupted batches, and manual review queue.',
        allowedRoles: ['EVALUATION_ADMIN', 'EXAM_CONTROLLER', 'HELPDESK_AGENT', 'SYSTEM_ADMIN'],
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
        description: 'Versioned provisional/final answer keys, multi-correct & dropped questions.',
        allowedRoles: ['CANDIDATE', 'EVALUATION_ADMIN', 'HELPDESK_AGENT', 'SYSTEM_ADMIN'],
      },
      {
        label: 'Objections',
        to: '/dashboard/objections',
        icon: MessageSquareWarning,
        service: 'evaluation-service',
        description: 'Candidate question challenges, ₹100 fee status, review decisions & refunds.',
        allowedRoles: ['CANDIDATE', 'FINANCE_ADMIN', 'EVALUATION_ADMIN', 'HELPDESK_AGENT', 'SYSTEM_ADMIN'],
      },
      {
        label: 'Scoring & Normalisation',
        to: '/dashboard/scoring',
        icon: FileText,
        service: 'evaluation-service',
        description: 'Shift-wise mean/stdDev statistics, z-score normalisation, and raw vs normalised marks.',
        allowedRoles: ['EVALUATION_ADMIN', 'SYSTEM_ADMIN'],
      },
      {
        label: 'Results Publication',
        to: '/dashboard/results',
        icon: Award,
        service: 'evaluation-service',
        description: 'Readiness checklist, scheduled IST release, merit list, and revision audit history.',
        allowedRoles: ['CANDIDATE', 'EVALUATION_ADMIN', 'EXAM_CONTROLLER', 'DEPARTMENT_OFFICER', 'SYSTEM_ADMIN'],
      },
    ],
  },
  {
    title: 'Support & System',
    items: [
      {
        label: 'Helpdesk',
        to: '/dashboard/helpdesk',
        icon: LifeBuoy,
        service: 'support-service',
        description: 'Support tickets, SLA tracking, internal staff notes, and escalations.',
        allowedRoles: ['CANDIDATE', 'HELPDESK_AGENT', 'EXAM_CONTROLLER', 'FINANCE_ADMIN', 'EVALUATION_ADMIN', 'SYSTEM_ADMIN'],
      },
      {
        label: 'Notifications',
        to: '/dashboard/notifications',
        icon: BellRing,
        service: 'notification-service',
        description: 'SMS, Email & WhatsApp channel status, delivery queue, and retry actions.',
        allowedRoles: ['CANDIDATE', 'HELPDESK_AGENT', 'FINANCE_ADMIN', 'EVALUATION_ADMIN', 'SYSTEM_ADMIN'],
      },
      {
        label: 'Departments',
        to: '/dashboard/departments',
        icon: Building2,
        service: 'notification-service',
        description: 'Selection notification deliveries and authorised candidate result verification.',
        allowedRoles: ['DEPARTMENT_OFFICER', 'EVALUATION_ADMIN', 'SYSTEM_ADMIN'],
      },
      {
        label: 'System Health',
        to: '/dashboard/health',
        icon: Activity,
        description: 'Service health telemetry, worker queues, and RBAC permission matrix.',
        allowedRoles: ['SYSTEM_ADMIN', 'EXAM_CONTROLLER', 'EVALUATION_ADMIN'],
      },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items);

export function getNavGroupsForRole(role: PortalRole): NavGroup[] {
  return NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.allowedRoles.includes(role)),
  })).filter((group) => group.items.length > 0);
}

export function canRoleAccessPath(role: PortalRole, pathname: string): boolean {
  const match = ALL_NAV_ITEMS.find((item) => item.to === pathname);
  if (!match) return true;
  return match.allowedRoles.includes(role);
}
