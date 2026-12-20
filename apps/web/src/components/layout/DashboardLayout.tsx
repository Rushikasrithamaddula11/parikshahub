import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { SampleDataBanner } from '@/components/ui/SampleDataBanner';

export function DashboardLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-surface-canvas text-navy">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onOpenMobileMenu={() => setMobileOpen(true)} />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto">
          <div className="mb-5"><SampleDataBanner compact /></div>
          <Outlet />
        </main>
        <footer className="border-t border-surface-border bg-white px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-navy-500">
            <span>PARIKSHAHUB · Government Examination Management Platform</span>
            <span>Phase 1 Foundation · Algohire Technologies Assessment</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
