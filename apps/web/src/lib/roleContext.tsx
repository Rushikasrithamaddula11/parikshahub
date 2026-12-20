import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type PortalRole = 'STUDENT' | 'ADMIN' | 'SUPER_ADMIN';

export interface RoleDefinition {
  id: PortalRole;
  label: string;
  shortLabel: string;
  userName: string;
  email: string;
  initials: string;
  description: string;
  homePath: string;
  badgeVariant: 'primary' | 'success' | 'danger';
}

export const ROLE_DEFINITIONS: Record<PortalRole, RoleDefinition> = {
  STUDENT: {
    id: 'STUDENT',
    label: 'Student',
    shortLabel: 'Student',
    userName: 'Aarav Kulkarni',
    email: 'aarav.k@example.in',
    initials: 'AK',
    description: 'Manage your own application, payment, admit card, results & support tickets.',
    homePath: '/student/dashboard',
    badgeVariant: 'primary',
  },
  ADMIN: {
    id: 'ADMIN',
    label: 'Admin',
    shortLabel: 'Admin',
    userName: 'Dr. R. Deshmukh',
    email: 'admin@parikshahub.gov.in',
    initials: 'AD',
    description: 'Operate applications, payments, centres, allocation, evaluation & results.',
    homePath: '/admin/dashboard',
    badgeVariant: 'success',
  },
  SUPER_ADMIN: {
    id: 'SUPER_ADMIN',
    label: 'Super Admin',
    shortLabel: 'Super Admin',
    userName: 'Vikram Mehta',
    email: 'superadmin@parikshahub.gov.in',
    initials: 'SA',
    description: 'Control admins, roles, permissions, system health, queues & audit logs.',
    homePath: '/super-admin/dashboard',
    badgeVariant: 'danger',
  },
};

export const ALL_ROLES: RoleDefinition[] = [
  ROLE_DEFINITIONS.STUDENT,
  ROLE_DEFINITIONS.ADMIN,
  ROLE_DEFINITIONS.SUPER_ADMIN,
];

const ROLE_STORAGE_KEY = 'parikshahub_3role_v1';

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
  return 'STUDENT';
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
