import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { PageLoader } from './components/common/Skeleton';
import { useAuth } from './hooks/useAuth';
import { UserLayout } from './layouts/UserLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { LoginPage, RegisterPage } from './pages/auth/AuthPages';
import { DashboardPage, ItemsPage, ItemDetailsPage, ReportPage, MyReportsPage, ClaimsPage, NotificationsPage, ProfilePage, HandoverPage } from './pages/user/UserPages';
import { AdminDashboardPage, AdminItemsPage, AdminClaimsPage, AdminUsersPage, AdminLocationsPage, AdminHandoversPage, AdminAnalyticsPage, AdminAuditPage } from './pages/admin/AdminPages';

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  return user ? children : <Navigate to="/login" replace state={{ from: location }} />;
}

function RequireAdmin({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return user.role === 'ADMIN' ? children : <Navigate to="/dashboard" replace />;
}

function App() {
  return <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route element={<RequireAuth><UserLayout /></RequireAuth>}>
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/items" element={<ItemsPage />} />
      <Route path="/items/:id" element={<ItemDetailsPage />} />
      <Route path="/report/lost" element={<ReportPage type="LOST" />} />
      <Route path="/report/found" element={<ReportPage type="FOUND" />} />
      <Route path="/my-reports" element={<MyReportsPage />} />
      <Route path="/my-claims" element={<ClaimsPage />} />
      <Route path="/notifications" element={<NotificationsPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/handovers/:id" element={<HandoverPage />} />
    </Route>
    <Route element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
      <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
      <Route path="/admin/items" element={<AdminItemsPage />} />
      <Route path="/admin/claims" element={<AdminClaimsPage />} />
      <Route path="/admin/users" element={<AdminUsersPage />} />
      <Route path="/admin/locations" element={<AdminLocationsPage />} />
      <Route path="/admin/handovers" element={<AdminHandoversPage />} />
      <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
      <Route path="/admin/audit-logs" element={<AdminAuditPage />} />
    </Route>
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>;
}

export default App;
