import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { ConfirmProvider } from '@/context/ConfirmContext';
import ProtectedRoute from '@/routes/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';

import LandingPage from '@/pages/LandingPage';
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import ForgotPasswordPage from '@/pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '@/pages/auth/ResetPasswordPage';
import VerifyEmailPage from '@/pages/auth/VerifyEmailPage';

import AdminDashboardPage from '@/pages/admin/AdminDashboardPage';
import WaterPointsPage from '@/pages/admin/WaterPointsPage';
import WaterPointDetailPage from '@/pages/admin/WaterPointDetailPage';
import ComplaintsPage from '@/pages/admin/ComplaintsPage';
import MaintenancePage from '@/pages/admin/MaintenancePage';
import UsersPage from '@/pages/admin/UsersPage';
import AnnouncementsPage from '@/pages/admin/AnnouncementsPage';
import AnalyticsPage from '@/pages/admin/AnalyticsPage';
import MapPage from '@/pages/admin/MapPage';

import OfficerDashboardPage from '@/pages/officer/OfficerDashboardPage';
import OfficerComplaintsPage from '@/pages/officer/OfficerComplaintsPage';
import OfficerMaintenancePage from '@/pages/officer/OfficerMaintenancePage';

import PublicHomePage from '@/pages/public/PublicHomePage';
import PublicMapPage from '@/pages/public/PublicMapPage';
import PublicReportsPage from '@/pages/public/PublicReportsPage';
import PublicAnnouncementsPage from '@/pages/public/PublicAnnouncementsPage';

import UnauthorizedPage from '@/pages/UnauthorizedPage';
import NotFoundPage from '@/pages/NotFoundPage';

function HomeRoute() {
  const { user } = useAuth();
  if (!user) return <LandingPage />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (user.role === 'field_officer') return <Navigate to="/officer" replace />;
  return <Navigate to="/portal" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <ConfirmProvider>
          <AuthProvider>
            <Routes>
              <Route path="/" element={<HomeRoute />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/unauthorized" element={<UnauthorizedPage />} />

              <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/admin" element={<AdminDashboardPage />} />
                  <Route path="/admin/water-points" element={<WaterPointsPage />} />
                  <Route path="/admin/water-points/:id" element={<WaterPointDetailPage />} />
                  <Route path="/admin/complaints" element={<ComplaintsPage />} />
                  <Route path="/admin/maintenance" element={<MaintenancePage />} />
                  <Route path="/admin/users" element={<UsersPage />} />
                  <Route path="/admin/announcements" element={<AnnouncementsPage />} />
                  <Route path="/admin/analytics" element={<AnalyticsPage />} />
                  <Route path="/admin/map" element={<MapPage />} />
                </Route>
              </Route>

              <Route element={<ProtectedRoute allowedRoles={['field_officer']} />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/officer" element={<OfficerDashboardPage />} />
                  <Route path="/officer/complaints" element={<OfficerComplaintsPage />} />
                  <Route path="/officer/maintenance" element={<OfficerMaintenancePage />} />
                </Route>
              </Route>

              <Route element={<ProtectedRoute allowedRoles={['public_user']} />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/portal" element={<PublicHomePage />} />
                  <Route path="/portal/map" element={<PublicMapPage />} />
                  <Route path="/portal/reports" element={<PublicReportsPage />} />
                  <Route path="/portal/announcements" element={<PublicAnnouncementsPage />} />
                </Route>
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </AuthProvider>
        </ConfirmProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
