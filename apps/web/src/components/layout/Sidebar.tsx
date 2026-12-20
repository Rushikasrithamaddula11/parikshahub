import { NavLink } from 'react-router-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useRole } from '@/lib/roleContext';
import { BrandLogo } from './BrandLogo';
import { getNavGroupsForRole } from './navigation';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const { role, roleMeta } = useRole();
  const navGroups = getNavGroupsForRole(role);

  const content = (isMobile: boolean) => (
    <div className="flex h-full flex-col bg-navy text-slate-300">
      {/* Brand header */}
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-white/10 px-4',
          collapsed && !isMobile ? 'justify-center px-2' : 'justify-between'
        )}
      >
        <NavLink to="/" onClick={onCloseMobile} className="focus-visible:ring-offset-navy rounded-lg">
          <BrandLogo tone="dark" compact={collapsed && !isMobile} />
        </NavLink>
        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          !collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {/* Expand button when collapsed */}
      {!isMobile && collapsed && (
        <div className="flex justify-center pt-3">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Navigation groups */}
      <nav
        aria-label="Primary"
        className="flex-1 overflow-y-auto px-3 py-4 space-y-5 scrollbar-subtle"
      >
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            {(!collapsed || isMobile) && (
              <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.09em] text-slate-500">
                {group.title}
              </p>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to.endsWith('/dashboard')}
                  onClick={onCloseMobile}
                  title={collapsed && !isMobile ? item.label : undefined}
                  className={({ isActive }) =>
                    cn(
                      'group flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors duration-150',
                      collapsed && !isMobile ? 'justify-center' : '',
                      isActive
                        ? 'bg-brand text-white shadow-sm'
                        : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'
                    )
                  }
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                  {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom environment badge */}
      {(!collapsed || isMobile) && (
        <div className="shrink-0 border-t border-white/10 p-4">
          <div className="rounded-lg bg-white/[0.05] px-3 py-2.5 border border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-white">{roleMeta.shortLabel} Portal</span>
              <span className="h-2 w-2 rounded-full bg-green-400" aria-hidden="true" />
            </div>
            <p className="mt-1 text-[11px] leading-4 text-slate-400">
              Interactive Demo DB · Active
            </p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 border-r border-navy-800 transition-[width] duration-200 ease-out sticky top-0 h-screen',
          collapsed ? 'w-[72px]' : 'w-[260px]'
        )}
      >
        {content(false)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-navy/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] h-full shadow-modal">
            {content(true)}
          </aside>
        </div>
      )}
    </>
  );
}
