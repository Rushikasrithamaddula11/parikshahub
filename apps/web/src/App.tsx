import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { canRoleAccessPath } from '@/components/layout/navigation';
import { Button, Card, CardContent } from '@/components/ui';
import { DemoDbProvider } from '@/data/demoDatabase';
import { RoleProvider, useRole } from '@/lib/roleContext';
import { AdminAllocationDashboardPage } from '@/pages/AdminAllocationDashboardPage';
import { AdmitCardPage } from '@/pages/AdmitCardPage';
import { AnswerKeysPage } from '@/pages/AnswerKeysPage';
import { ApplicationsPage } from '@/pages/ApplicationsPage';
import { CandidateApplicationPage } from '@/pages/CandidateApplicationPage';
import { DashboardOverviewPage } from '@/pages/DashboardOverviewPage';
import { ExamCentresPage } from '@/pages/ExamCentresPage';
import { HelpdeskPage } from '@/pages/HelpdeskPage';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { ModulePreviewPage } from '@/pages/ModulePreviewPage';
import { DepartmentOperationsPage, NotificationOperationsPage } from '@/pages/NotificationOperationsPage';
import { ObjectionsPage } from '@/pages/ObjectionsPage';
import { PaymentsPage } from '@/pages/PaymentsPage';
import { ResultsPublicationPage } from '@/pages/ResultsPublicationPage';
import { ScanningDashboardPage } from '@/pages/ScanningDashboardPage';
import { ScoringNormalisationPage } from '@/pages/ScoringNormalisationPage';
import { SystemHealthPage } from '@/pages/SystemHealthPage';

function RoleProtected({ children }: { children: JSX.Element }) {
  const { role, roleMeta } = useRole();
  const { pathname } = useLocation();

  if (!canRoleAccessPath(role, pathname)) {
    return (
      <Card className="max-w-xl mx-auto mt-10 border-red-200 bg-danger-50/40">
        <CardContent className="p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-100 text-danger">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-navy">403 — Access Restricted</h2>
          <p className="text-sm text-navy-600">
            Your active role (<strong>{roleMeta.label}</strong>) is not authorized to access{' '}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs border border-red-200">
              {pathname}
            </code>
            . Switch roles from the top-right header selector or return to your portal dashboard.
          </p>
          <Link to={roleMeta.homePath}>
            <Button size="sm">Return to {roleMeta.shortLabel} Dashboard</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return children;
}

export function App() {
  return (
    <RoleProvider>
      <DemoDbProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />

            {/* Keep each role's advertised home URL routable after sign-in. */}
            <Route path="/student" element={<DashboardLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<RoleProtected><DashboardOverviewPage /></RoleProtected>} />
              <Route path="application" element={<RoleProtected><CandidateApplicationPage /></RoleProtected>} />
              <Route path="payment" element={<RoleProtected><PaymentsPage /></RoleProtected>} />
              <Route path="admit-card" element={<RoleProtected><AdmitCardPage /></RoleProtected>} />
              <Route path="objections" element={<RoleProtected><AnswerKeysPage /></RoleProtected>} />
              <Route path="support" element={<RoleProtected><HelpdeskPage /></RoleProtected>} />
              <Route path="*" element={<RoleProtected><ModulePreviewPage /></RoleProtected>} />
            </Route>

            <Route path="/admin" element={<DashboardLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<RoleProtected><DashboardOverviewPage /></RoleProtected>} />
              <Route path="applications" element={<RoleProtected><ApplicationsPage /></RoleProtected>} />
              <Route path="payments" element={<RoleProtected><PaymentsPage /></RoleProtected>} />
              <Route path="centres" element={<RoleProtected><ExamCentresPage /></RoleProtected>} />
              <Route path="allocation" element={<RoleProtected><AdminAllocationDashboardPage /></RoleProtected>} />
              <Route path="admit-cards" element={<RoleProtected><AdmitCardPage /></RoleProtected>} />
              <Route path="scanning" element={<RoleProtected><ScanningDashboardPage /></RoleProtected>} />
              <Route path="answer-keys" element={<RoleProtected><AnswerKeysPage /></RoleProtected>} />
              <Route path="objections" element={<RoleProtected><ObjectionsPage /></RoleProtected>} />
              <Route path="scoring" element={<RoleProtected><ScoringNormalisationPage /></RoleProtected>} />
              <Route path="results" element={<RoleProtected><ResultsPublicationPage /></RoleProtected>} />
              <Route path="helpdesk" element={<RoleProtected><HelpdeskPage /></RoleProtected>} />
              <Route path="notifications" element={<RoleProtected><NotificationOperationsPage /></RoleProtected>} />
              <Route path="departments" element={<RoleProtected><DepartmentOperationsPage /></RoleProtected>} />
            </Route>

            <Route path="/super-admin" element={<DashboardLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<RoleProtected><SystemHealthPage /></RoleProtected>} />
              <Route path="health" element={<RoleProtected><SystemHealthPage /></RoleProtected>} />
              <Route path="users" element={<RoleProtected><ModulePreviewPage /></RoleProtected>} />
              <Route path="roles" element={<RoleProtected><ModulePreviewPage /></RoleProtected>} />
              <Route path="audit" element={<RoleProtected><ModulePreviewPage /></RoleProtected>} />
              <Route path="*" element={<RoleProtected><ModulePreviewPage /></RoleProtected>} />
            </Route>

            <Route path="/dashboard" element={<DashboardLayout />}>
              <Route index element={<RoleProtected><DashboardOverviewPage /></RoleProtected>} />
              <Route path="register" element={<RoleProtected><CandidateApplicationPage /></RoleProtected>} />
              <Route path="applications" element={<RoleProtected><ApplicationsPage /></RoleProtected>} />
              <Route path="payments" element={<RoleProtected><PaymentsPage /></RoleProtected>} />
              <Route path="centres" element={<RoleProtected><ExamCentresPage /></RoleProtected>} />
              <Route path="allocation" element={<RoleProtected><AdminAllocationDashboardPage /></RoleProtected>} />
              <Route path="admit-cards" element={<RoleProtected><AdmitCardPage /></RoleProtected>} />
              <Route path="scanning" element={<RoleProtected><ScanningDashboardPage /></RoleProtected>} />
              <Route path="answer-keys" element={<RoleProtected><AnswerKeysPage /></RoleProtected>} />
              <Route path="objections" element={<RoleProtected><ObjectionsPage /></RoleProtected>} />
              <Route path="scoring" element={<RoleProtected><ScoringNormalisationPage /></RoleProtected>} />
              <Route path="results" element={<RoleProtected><ResultsPublicationPage /></RoleProtected>} />
              <Route path="helpdesk" element={<RoleProtected><HelpdeskPage /></RoleProtected>} />
              <Route path="notifications" element={<RoleProtected><NotificationOperationsPage /></RoleProtected>} />
              <Route path="departments" element={<RoleProtected><DepartmentOperationsPage /></RoleProtected>} />
              <Route path="health" element={<RoleProtected><SystemHealthPage /></RoleProtected>} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </DemoDbProvider>
    </RoleProvider>
  );
}
