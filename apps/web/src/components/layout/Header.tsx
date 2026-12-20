import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell, ChevronDown, LogOut, Menu, Search, Shield, UserCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui';
import { ALL_NAV_ITEMS } from './navigation';

interface HeaderProps {
  onOpenMobileMenu: () => void;
}

export function Header({ onOpenMobileMenu }: HeaderProps) {
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const currentItem =
    ALL_NAV_ITEMS.find((item) => item.to === pathname) ?? ALL_NAV_ITEMS[0];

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
            <Badge variant="warning" dot className="hidden sm:inline-flex">
              UI Preview
            </Badge>
          </div>
          <p className="hidden md:block text-[11px] text-navy-500 truncate">
            Examination Cycle: State Services 2026 (Sample Context)
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Global search input UI */}
        <div className="relative hidden md:block w-56 lg:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            placeholder="Search application ID, centre…"
            aria-label="Search console records"
            className="h-9 w-full rounded-lg border border-surface-border bg-surface-canvas pl-9 pr-3 text-[13px] text-navy placeholder:text-slate-400 focus:bg-white focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 transition-colors"
          />
        </div>

        {/* Notifications */}
        <Link
          to="/dashboard/health"
          aria-label="View system health and alerts"
          className="relative rounded-lg p-2 text-navy-600 hover:bg-surface-muted hover:text-navy transition-colors"
        >
          <Bell className="h-[18px] w-[18px]" />
          <span
            className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-brand ring-2 ring-white"
            aria-hidden="true"
          />
        </Link>

        {/* Divider */}
        <div className="hidden sm:block h-6 w-px bg-surface-border" aria-hidden="true" />

        {/* Profile menu */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="flex items-center gap-2.5 rounded-lg py-1.5 pl-1.5 pr-2 hover:bg-surface-muted transition-colors"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white">
              CO
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <div className="text-[13px] font-medium text-navy">Controller Preview</div>
              <div className="text-[11px] text-navy-500">Exam Admin (Demo)</div>
            </div>
            <ChevronDown className="hidden sm:block h-3.5 w-3.5 text-navy-500" aria-hidden="true" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-60 rounded-xl border border-surface-border bg-white py-1.5 shadow-elevated"
            >
              <div className="border-b border-surface-border px-3.5 py-2.5">
                <p className="text-xs font-semibold text-navy">Controller Preview</p>
                <p className="text-[11px] text-navy-500">demo.controller@parikshahub.gov.in</p>
                <Badge variant="primary" className="mt-2">
                  Phase 1 Static Profile
                </Badge>
              </div>
              <Link
                to="/dashboard/health"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-navy-700 hover:bg-surface-canvas transition-colors"
              >
                <Shield className="h-4 w-4 text-navy-500" />
                System Health Check
              </Link>
              <Link
                to="/"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-navy-700 hover:bg-surface-canvas transition-colors"
              >
                <UserCircle2 className="h-4 w-4 text-navy-500" />
                Public Landing Page
              </Link>
              <div className="my-1 border-t border-surface-border" />
              <Link
                to="/login"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-danger hover:bg-danger-50 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Return to Sign In
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
