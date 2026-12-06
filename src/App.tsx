import React from 'react';
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { PublicSite } from './pages/public/PublicSite';
import { TradingStorePage } from './pages/public/TradingStorePage';
import { EducationHubPage } from './pages/public/EducationHubPage';
import { CheckoutPage } from './pages/public/CheckoutPage';
import { CourseAccessPage } from './pages/public/CourseAccessPage';
import { AdminRouteGuard } from './components/admin/AdminRouteGuard';
import { RoleGuard } from './components/admin/RoleGuard';
import { AdminLayout } from './components/admin/AdminLayout';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { ResetPasswordPage } from './pages/admin/ResetPasswordPage';
import { DashboardOverviewPage } from './pages/admin/DashboardOverviewPage';
import { CustomersPage } from './pages/admin/CustomersPage';
import { LeadsPage } from './pages/admin/LeadsPage';
import { ProjectsPage } from './pages/admin/ProjectsPage';
import { FinancePage } from './pages/admin/FinancePage';
import { TeamPage } from './pages/admin/TeamPage';
import { ContentCmsPage } from './pages/admin/ContentCmsPage';
import { ClassroomAdminPage } from './pages/admin/ClassroomAdminPage';
import { SettingsPage } from './pages/admin/SettingsPage';

const useHashFallback =
  typeof window !== 'undefined' &&
  (window.location.protocol === 'file:' ||
    window.location.protocol === 'about:' ||
    window.location.protocol === 'blob:' ||
    window.location.pathname.endsWith('.html'));

const AppRouter: React.FC<{ children: React.ReactNode }> = ({ children }) =>
  useHashFallback ? <HashRouter>{children}</HashRouter> : <BrowserRouter>{children}</BrowserRouter>;

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppRouter>
          <Routes>
            {/* Public Website, Storefront, Education Hub, Checkout & Verified Access Routes */}
            <Route path="/" element={<PublicSite />} />
            <Route path="/home" element={<PublicSite />} />
            <Route path="/about" element={<PublicSite initialSection="about" />} />
            <Route path="/services" element={<PublicSite initialSection="services" />} />
            <Route path="/contact" element={<PublicSite initialSection="connect" />} />
            <Route path="/trading" element={<TradingStorePage />} />
            <Route path="/education" element={<EducationHubPage />} />
            <Route path="/checkout/:courseId" element={<CheckoutPage />} />
            <Route path="/access/:accessToken" element={<CourseAccessPage />} />

            {/* Hidden Admin Auth Routes */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin/reset-password" element={<ResetPasswordPage />} />

            {/* Protected Admin Dashboard Routes */}
            <Route path="/admin" element={<AdminRouteGuard />}>
              <Route element={<AdminLayout />}>
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<DashboardOverviewPage />} />
                <Route path="customers" element={<CustomersPage />} />
                <Route path="leads" element={<LeadsPage />} />
                <Route path="projects" element={<ProjectsPage />} />
                <Route
                  path="finance"
                  element={
                    <RoleGuard allowedRoles={['super_admin', 'manager']}>
                      <FinancePage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="team"
                  element={
                    <RoleGuard allowedRoles={['super_admin']}>
                      <TeamPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="classroom"
                  element={
                    <RoleGuard allowedRoles={['super_admin', 'manager']}>
                      <ClassroomAdminPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="content"
                  element={
                    <RoleGuard allowedRoles={['super_admin', 'manager']}>
                      <ContentCmsPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="settings"
                  element={
                    <RoleGuard allowedRoles={['super_admin', 'manager']}>
                      <SettingsPage />
                    </RoleGuard>
                  }
                />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppRouter>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
