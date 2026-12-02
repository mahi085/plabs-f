import { Component, lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AppProvider, useApp } from './context/AppContext.jsx'
import ProtectedRoute, { StaffGuard } from './routes/ProtectedRoute.jsx'
import DashboardLayout from './layouts/DashboardLayout.jsx'
import { Button, Logo } from './components/common/UI.jsx'
import './App.css'
import './readability.css'

const Login = lazy(() => import('./pages/auth/Login.jsx'))
const Dashboard = lazy(() => import('./pages/admin/Dashboard.jsx'))
const Patients = lazy(() => import('./pages/patients/Patients.jsx'))
const Tests = lazy(() => import('./pages/tests/Tests.jsx'))
const Bookings = lazy(() => import('./pages/bookings/Bookings.jsx'))
const Samples = lazy(() => import('./pages/samples/Samples.jsx'))
const Reports = lazy(() => import('./pages/reports/Reports.jsx'))
const Billing = lazy(() => import('./pages/billing/Billing.jsx'))
const Management = lazy(() => import('./pages/super-admin/Management.jsx'))
const Analytics = lazy(() => import('./pages/admin/Analytics.jsx'))
const Notifications = lazy(() => import('./pages/admin/Notifications.jsx'))
const Settings = lazy(() => import('./pages/settings/Settings.jsx'))
const Activity = lazy(() => import('./pages/super-admin/Activity.jsx'))

function Home() {
  const { user } = useApp()
  return <Navigate to={user ? `/${user.role}/dashboard` : '/login'} replace />
}
class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  render() {
    return this.state.error ? (
      <div className="error-screen">
        <Logo />
        <h1>This workspace needs a refresh</h1>
        <p>Your locally saved demo data is still in this browser.</p>
        <Button onClick={() => window.location.reload()}>Refresh workspace</Button>
      </div>
    ) : (
      this.props.children
    )
  }
}
function Loader() {
  return (
    <div className="loading-screen">
      <Logo />
      <span className="loading-spinner" />
      <p>Preparing your workspace…</p>
    </div>
  )
}
const adminPages = {
  dashboard: Dashboard,
  patients: Patients,
  tests: Tests,
  bookings: Bookings,
  samples: Samples,
  reports: Reports,
  billing: Billing,
  analytics: Analytics,
  notifications: Notifications,
  settings: Settings,
}
const superPages = {
  dashboard: Dashboard,
  analytics: Analytics,
  notifications: Notifications,
  settings: Settings,
  activity: Activity,
}
export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppProvider>
          <Suspense fallback={<Loader />}>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute role="admin">
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="dashboard" replace />} />
                {Object.entries(adminPages).map(([slug, Page]) => (
                  <Route
                    key={slug}
                    path={slug}
                    element={
                      <StaffGuard module={slug}>
                        <Page />
                      </StaffGuard>
                    }
                  />
                ))}
                {['doctors', 'referrals', 'staff', 'inventory', 'centres'].map((slug) => (
                  <Route
                    key={slug}
                    path={slug}
                    element={
                      <StaffGuard module={slug}>
                        <Management key={slug} slug={slug} />
                      </StaffGuard>
                    }
                  />
                ))}
                <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
              </Route>
              <Route
                path="/super-admin"
                element={
                  <ProtectedRoute role="super-admin">
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="dashboard" replace />} />
                {Object.entries(superPages).map(([slug, Page]) => (
                  <Route key={slug} path={slug} element={<Page />} />
                ))}
                {[
                  'laboratories',
                  'branches',
                  'subscriptions',
                  'plans',
                  'payments',
                  'users',
                  'demo-requests',
                  'support',
                ].map((slug) => (
                  <Route key={slug} path={slug} element={<Management key={slug} slug={slug} />} />
                ))}
                <Route path="*" element={<Navigate to="/super-admin/dashboard" replace />} />
              </Route>
              <Route path="*" element={<Home />} />
            </Routes>
          </Suspense>
          <Toaster
            position="bottom-right"
            toastOptions={{
              duration: 3500,
              style: {
                fontFamily: 'inherit',
                fontSize: '14px',
                padding: '14px 18px',
                borderRadius: '12px',
                boxShadow: '0 8px 40px #102a431a',
              },
              success: { iconTheme: { primary: '#0d9985', secondary: '#fff' } },
            }}
          />
        </AppProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}
