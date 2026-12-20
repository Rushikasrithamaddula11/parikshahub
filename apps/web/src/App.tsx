import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { AdminAllocationDashboardPage } from '@/pages/AdminAllocationDashboardPage';
import { AdmitCardPage } from '@/pages/AdmitCardPage';
import { AnswerKeysPage } from '@/pages/AnswerKeysPage';
import { CandidateApplicationPage } from '@/pages/CandidateApplicationPage';
import { DashboardOverviewPage } from '@/pages/DashboardOverviewPage';
import { ScanningDashboardPage } from '@/pages/ScanningDashboardPage';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { DemoOperationsPage } from '@/pages/DemoOperationsPage';
import { SystemHealthPage } from '@/pages/SystemHealthPage';
import { DepartmentOperationsPage, NotificationOperationsPage } from '@/pages/NotificationOperationsPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />

        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<DashboardOverviewPage />} />
          <Route path="register" element={<CandidateApplicationPage />} />
          <Route path="applications" element={<DemoOperationsPage />} />
          <Route path="payments" element={<DemoOperationsPage />} />
          <Route path="centres" element={<DemoOperationsPage />} />
          <Route path="allocation" element={<AdminAllocationDashboardPage />} />
          <Route path="admit-cards" element={<AdmitCardPage />} />
          <Route path="scanning" element={<ScanningDashboardPage />} />
          <Route path="answer-keys" element={<AnswerKeysPage />} />
          <Route path="objections" element={<DemoOperationsPage />} />
          <Route path="scoring" element={<DemoOperationsPage />} />
          <Route path="results" element={<DemoOperationsPage />} />
          <Route path="health" element={<SystemHealthPage />} />
          <Route path="notifications" element={<NotificationOperationsPage />} />
          <Route path="departments" element={<DepartmentOperationsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
