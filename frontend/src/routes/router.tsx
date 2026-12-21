import { createBrowserRouter } from 'react-router'
import { ComingSoon } from '../components/ComingSoon'
import { AppLayout } from '../layouts/AppLayout'
import { AuthLayout } from '../layouts/AuthLayout'
import { AdminHomePage } from '../pages/admin/AdminHomePage'
import { LoginPage } from '../pages/auth/LoginPage'
import { PendingPage } from '../pages/auth/PendingPage'
import { RegisterPage } from '../pages/auth/RegisterPage'
import { ErrorPage } from '../pages/ErrorPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { DashboardPage } from '../pages/student/DashboardPage'
import { GuestOnly, RequireRole } from './guards'

export const router = createBrowserRouter([
  {
    errorElement: <ErrorPage />,
    children: [
      // Public
      {
        element: <AuthLayout />,
        children: [
          {
            element: <GuestOnly />,
            children: [
              { path: 'login', element: <LoginPage /> },
              { path: 'register', element: <RegisterPage /> },
            ],
          },
          { path: 'pending', element: <PendingPage /> },
        ],
      },

      // Student area
      {
        path: '/',
        element: <RequireRole role="student" />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { index: true, element: <DashboardPage /> },
              { path: 'profile', element: <ComingSoon title="ملفي الأكاديمي" /> },
              { path: 'courses', element: <ComingSoon title="المقررات" /> },
              { path: 'plans', element: <ComingSoon title="التوصيات والخطط" /> },
              { path: 'career-paths', element: <ComingSoon title="المسارات المهنية" /> },
            ],
          },
        ],
      },

      // Admin area
      {
        path: 'admin',
        element: <RequireRole role="admin" />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { index: true, element: <AdminHomePage /> },
              { path: 'students', element: <ComingSoon title="طلبات التسجيل" /> },
              { path: 'courses', element: <ComingSoon title="إدارة المقررات" /> },
              { path: 'career-paths', element: <ComingSoon title="إدارة المسارات المهنية" /> },
              { path: 'evaluations', element: <ComingSoon title="إدارة التقييمات" /> },
            ],
          },
        ],
      },

      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
