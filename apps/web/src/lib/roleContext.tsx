import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type PortalRole =
  | 'CANDIDATE'
  | 'HELPDESK_AGENT'
  | 'EXAM_CONTROLLER'
  | 'FINANCE_ADMIN'
  | 'EVALUATION_ADMIN'
  | 'SYSTEM_ADMIN'
  | 'DEPARTMENT_OFFICER';

export interface RoleDefinition {
  id: PortalRole;
  label: string;
  shortLabel: string;
  userName: string;
  email: string;
  initials: string;
  description: string;
  homePath: string;
  badgeVariant: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
}

export const ROLE_DEFINITIONS: Record<PortalRole, RoleDefinition> = {
  CANDIDATE: {
    id: 'CANDIDATE',
    label: 'Candidate',
    shortLabel: 'Candidate',
    userName: 'Aarav Kulkarni',
    email: 'aarav.k@example.in',
    initials: 'AK',
    description: 'Applies, pays fees, downloads admit card, checks results & raises tickets.',
    homePath: '/dashboard',
    badgeVariant: 'primary',
  },
  HELPDESK_AGENT: {
    id: 'HELPDESK_AGENT',
    label: 'Helpdesk Agent',
    shortLabel: 'Helpdesk',
    userName: 'Meera Support',
    email: 'helpdesk@parikshahub.gov.in',
    initials: 'MS',
    description: 'Handles candidate tickets, payment queries, escalations & SLA tracking.',
    homePath: '/dashboard/helpdesk',
    badgeVariant: 'warning',
  },
  EXAM_CONTROLLER: {
    id: 'EXAM_CONTROLLER',
    label: 'Exam Controller',
    shortLabel: 'Controller',
    userName: 'Dr. R. Deshmukh',
    email: 'controller@parikshahub.gov.in',
    initials: 'RD',
    description: 'Manages centres, capacity, shifts, seat allocation & admit cards.',
    homePath: '/dashboard',
    badgeVariant: 'primary',
  },
  FINANCE_ADMIN: {
    id: 'FINANCE_ADMIN',
    label: 'Finance Administrator',
    shortLabel: 'Finance',
    userName: 'Priya Menon',
    email: 'finance@parikshahub.gov.in',
    initials: 'PM',
    description: 'Manages payments, waivers, reconciliation, objections & refunds.',
    homePath: '/dashboard/payments',
    badgeVariant: 'success',
  },
  EVALUATION_ADMIN: {
    id: 'EVALUATION_ADMIN',
    label: 'Evaluation Administrator',
    shortLabel: 'Evaluation',
    userName: 'Prof. S. Iyer',
    email: 'evaluation@parikshahub.gov.in',
    initials: 'SI',
    description: 'Manages scanning, manual review, answer keys, scoring, merit list & results.',
    homePath: '/dashboard/scanning',
    badgeVariant: 'primary',
  },
  SYSTEM_ADMIN: {
    id: 'SYSTEM_ADMIN',
    label: 'System Administrator',
    shortLabel: 'SysAdmin',
    userName: 'Vikram Admin',
    email: 'sysadmin@parikshahub.gov.in',
    initials: 'VA',
    description: 'Manages platform health, users, roles, queues, audit logs & integrations.',
    homePath: '/dashboard',
    badgeVariant: 'danger',
  },
  DEPARTMENT_OFFICER: {
    id: 'DEPARTMENT_OFFICER',
    label: 'Department Officer',
    shortLabel: 'Department',
    userName: 'R. Verma (Revenue)',
    email: 'dept.revenue@gov.in',
    initials: 'RV',
    description: 'Verifies selection notifications, candidate records & department acknowledgements.',
    homePath: '/dashboard/departments',
    badgeVariant: 'success',
  },
};

export const ALL_ROLES = Object.values(ROLE_DEFINITIONS);

const ROLE_STORAGE_KEY = 'parikshahub_active_role_v1';

interface RoleContextValue {
  role: PortalRole;
  roleMeta: RoleDefinition;
  setRole: (role: PortalRole) => void;
}

const RoleContext = createContext<RoleContextValue | null>(null);

function readInitialRole(): PortalRole {
  try {
    const saved = window.localStorage.getItem(ROLE_STORAGE_KEY) as PortalRole | null;
    if (saved && saved in ROLE_DEFINITIONS) return saved;
  } catch {
    // ignore
  }
  return 'SYSTEM_ADMIN';
}

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<PortalRole>(() => readInitialRole());

  useEffect(() => {
    try {
      window.localStorage.setItem(ROLE_STORAGE_KEY, role);
    } catch {
      // ignore
    }
  }, [role]);

  return (
    <RoleContext.Provider
      value={{
        role,
        roleMeta: ROLE_DEFINITIONS[role],
        setRole: setRoleState,
      }}
    >
      {children}
    </RoleContext.Provider>
  );
}

export function useRole(): RoleContextValue {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error('useRole must be used inside RoleProvider');
  return ctx;
}
