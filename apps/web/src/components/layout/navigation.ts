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
  ShieldCheck,
  UserCircle2,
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

const STUDENT_NAV: NavGroup[] = [
  {
    title: 'My Portal',
    items: [
      { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard, description: 'View your exam status at a glance.', allowedRoles: ['STUDENT'] },
      { label: 'My Profile', to: '/student/profile', icon: UserCircle2, description: 'View and update your personal details.', allowedRoles: ['STUDENT'] },
      { label: 'My Application', to: '/student/application', icon: FileText, description: 'Apply and track your application status.', allowedRoles: ['STUDENT'] },
      { label: 'Payment', to: '/student/payment', icon: CreditCard, description: 'Pay examination fee and view receipts.', allowedRoles: ['STUDENT'] },
      { label: 'Admit Card', to: '/student/admit-card', icon: IdCard, description: 'Download your admit card and QR code.', allowedRoles: ['STUDENT'] },
      { label: 'Answer Key & Objections', to: '/student/objections', icon: FileKey2, description: 'View answer keys and submit objections.', allowedRoles: ['STUDENT'] },
      { label: 'My Results', to: '/student/results', icon: Award, description: 'View your normalised marks and merit rank.', allowedRoles: ['STUDENT'] },
      { label: 'Help & Support', to: '/student/support', icon: LifeBuoy, description: 'Create and track your support tickets.', allowedRoles: ['STUDENT'] },
    ],
  },
];

const ADMIN_NAV: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Admin Dashboard', to: '/admin/dashboard', icon: LayoutDashboard, description: 'Examination operations overview.', allowedRoles: ['ADMIN'] },
    ],
  },
  {
    title: 'Candidates & Finance',
    items: [
      { label: 'Applications', to: '/admin/applications', icon: Users, description: 'Manage candidate applications and eligibility.', allowedRoles: ['ADMIN'] },
      { label: 'Payments', to: '/admin/payments', icon: CreditCard, description: 'Reconciliation, waivers, and payment audit trail.', allowedRoles: ['ADMIN'] },
    ],
  },
  {
    title: 'Examination',
    items: [
      { label: 'Exam Centres', to: '/admin/centres', icon: Building2, description: 'Manage districts, centres, shifts and capacity.', allowedRoles: ['ADMIN'] },
      { label: 'Seat Allocation', to: '/admin/allocation', icon: ClipboardCheck, description: 'Run deterministic seat allocation.', allowedRoles: ['ADMIN'] },
      { label: 'Admit Cards', to: '/admin/admit-cards', icon: IdCard, description: 'Generate, reissue and verify QR codes.', allowedRoles: ['ADMIN'] },
    ],
  },
  {
    title: 'Evaluation & Results',
    items: [
      { label: 'Sheet Scanning', to: '/admin/scanning', icon: ScanLine, description: 'Scanning batches and manual review queue.', allowedRoles: ['ADMIN'] },
      { label: 'Answer Keys', to: '/admin/answer-keys', icon: FileKey2, description: 'Versioned answer keys and dropped questions.', allowedRoles: ['ADMIN'] },
      { label: 'Objections', to: '/admin/objections', icon: MessageSquareWarning, description: 'Review challenges and process refunds.', allowedRoles: ['ADMIN'] },
      { label: 'Scoring & Normalisation', to: '/admin/scoring', icon: FileText, description: 'Shift statistics and normalised marks.', allowedRoles: ['ADMIN'] },
      { label: 'Results & Merit List', to: '/admin/results', icon: Award, description: 'Readiness checks, publication and revisions.', allowedRoles: ['ADMIN'] },
    ],
  },
  {
    title: 'Support & Delivery',
    items: [
      { label: 'Notifications', to: '/admin/notifications', icon: BellRing, description: 'SMS, WhatsApp and email delivery status.', allowedRoles: ['ADMIN'] },
      { label: 'Helpdesk Tickets', to: '/admin/helpdesk', icon: LifeBuoy, description: 'Resolve and escalate candidate tickets.', allowedRoles: ['ADMIN'] },
      { label: 'Departments', to: '/admin/departments', icon: Building2, description: 'Selection notifications and verification.', allowedRoles: ['ADMIN'] },
    ],
  },
];

const SUPER_ADMIN_NAV: NavGroup[] = [
  {
    title: 'Platform',
    items: [
      { label: 'System Dashboard', to: '/super-admin/dashboard', icon: LayoutDashboard, description: 'Platform-wide overview and status.', allowedRoles: ['SUPER_ADMIN'] },
      { label: 'Users & Admins', to: '/super-admin/users', icon: Users, description: 'Create, update, activate and deactivate accounts.', allowedRoles: ['SUPER_ADMIN'] },
      { label: 'Roles & Permissions', to: '/super-admin/roles', icon: ShieldCheck, description: 'Manage RBAC permissions across 3 roles.', allowedRoles: ['SUPER_ADMIN'] },
      { label: 'System Health', to: '/super-admin/health', icon: Activity, description: 'Monitor services, workers and queues.', allowedRoles: ['SUPER_ADMIN'] },
      { label: 'Audit Logs', to: '/super-admin/audit', icon: FileText, description: 'Review security and administrative audit logs.', allowedRoles: ['SUPER_ADMIN'] },
    ],
  },
];

export const NAV_BY_ROLE: Record<PortalRole, NavGroup[]> = {
  STUDENT: STUDENT_NAV,
  ADMIN: ADMIN_NAV,
  SUPER_ADMIN: SUPER_ADMIN_NAV,
};

export const ALL_NAV_ITEMS: NavItem[] = [
  ...STUDENT_NAV,
  ...ADMIN_NAV,
  ...SUPER_ADMIN_NAV,
].flatMap((g) => g.items);

export function getNavGroupsForRole(role: PortalRole): NavGroup[] {
  return NAV_BY_ROLE[role];
}

export function canRoleAccessPath(role: PortalRole, pathname: string): boolean {
  if (pathname.startsWith('/student/')) return role === 'STUDENT';
  if (pathname.startsWith('/admin/')) return role === 'ADMIN';
  if (pathname.startsWith('/super-admin/')) return role === 'SUPER_ADMIN';
  return true;
}
