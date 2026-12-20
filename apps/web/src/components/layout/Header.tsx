import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, LogOut, Menu, RotateCcw, Search, Shield, UserCheck } from 'lucide-react';
import { Badge } from '@/components/ui';
import { useDemoDb } from '@/data/demoDatabase';
import { ALL_ROLES, useRole } from '@/lib/roleContext';
import { ALL_NAV_ITEMS } from './navigation';

interface HeaderProps {
  onOpenMobileMenu: () => void;
}

export function Header({ onOpenMobileMenu }: HeaderProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { role, roleMeta, setRole } = useRole();
  const { resetDemoDb } = useDemoDb();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const currentItem =
    ALL_NAV_ITEMS.find((item) => item.to === pathname) ?? ALL_NAV_ITEMS[0];
  const notificationsPath = role === 'ADMIN' ? '/admin/notifications' : roleMeta.homePath;
  const systemPath = role === 'SUPER_ADMIN' ? '/super-admin/health' : roleMeta.homePath;

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-surface-border bg-white/95 backdrop-blur px-4 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden rounded-lg p-2 text-navy-600 hover:bg-surface-muted hover:text-navy transition-colors"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="text-[16px] font-semibold text-navy tracking-tight truncate">
              {currentItem?.label ?? 'Dashboard'}
            </h1>
            <Badge variant={roleMeta.badgeVariant} dot className="hidden sm:inline-flex">
              {roleMeta.shortLabel}
            </Badge>
          </div>
          <p className="hidden md:block text-[11px] text-navy-500 truncate">
            CSE-2026 · Interactive Dummy Database (Persisted Locally)
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div className="relative hidden xl:block w-56">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            placeholder="Quick search…"
            aria-label="Search console records"
            className="h-9 w-full rounded-lg border border-surface-border bg-surface-canvas pl-9 pr-3 text-[13px] text-navy placeholder:text-slate-400 focus:bg-white focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
        </div>

        {/* Live Role Switcher */}
        <label className="hidden sm:flex items-center gap-1.5 text-xs text-navy-500">
          <UserCheck className="h-4 w-4 text-brand shrink-0" />
          <select
            aria-label="Switch active role"
            value={role}
          onChange={(e) => {
            const nextRole = e.target.value as typeof role;
            setRole(nextRole);
            navigate(ALL_ROLES.find((r) => r.id === nextRole)!.homePath);
          }}
            className="h-9 rounded-lg border border-surface-border bg-surface-canvas px-2.5 text-xs font-medium text-navy focus:border-brand focus:bg-white focus:outline-none"
          >
            {ALL_ROLES.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </label>

        <Link
          to={notificationsPath}
          aria-label="View notifications"
          className="relative rounded-lg p-2 text-navy-600 hover:bg-surface-muted hover:text-navy transition-colors"
        >
          <Bell className="h-[18px] w-[18px]" />
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-brand ring-2 ring-white" />
        </Link>

        <div className="hidden sm:block h-6 w-px bg-surface-border" aria-hidden="true" />

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="flex items-center gap-2.5 rounded-lg py-1.5 pl-1.5 pr-2 hover:bg-surface-muted transition-colors"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white">
              {roleMeta.initials}
            </div>
            <div className="hidden md:block text-left leading-tight">
              <div className="text-[13px] font-medium text-navy">{roleMeta.userName}</div>
              <div className="text-[11px] text-navy-500">{roleMeta.label}</div>
            </div>
            <ChevronDown className="hidden sm:block h-3.5 w-3.5 text-navy-500" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-64 rounded-xl border border-surface-border bg-white py-1.5 shadow-elevated"
            >
              <div className="border-b border-surface-border px-3.5 py-2.5">
                <p className="text-xs font-semibold text-navy">{roleMeta.userName}</p>
                <p className="text-[11px] text-navy-500">{roleMeta.email}</p>
                <Badge variant={roleMeta.badgeVariant} className="mt-2">
                  {roleMeta.label}
                </Badge>
              </div>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  resetDemoDb();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-[13px] text-navy-700 hover:bg-surface-canvas transition-colors"
              >
                <RotateCcw className="h-4 w-4 text-navy-500" />
                Reset Demo Database
              </button>
              <Link
                to={systemPath}
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-navy-700 hover:bg-surface-canvas transition-colors"
              >
                <Shield className="h-4 w-4 text-navy-500" />
                System Health
              </Link>
              <div className="my-1 border-t border-surface-border" />
              <Link
                to="/login"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-danger hover:bg-danger-50 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Switch Account / Sign Out
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
