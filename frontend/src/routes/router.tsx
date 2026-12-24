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
import { CareerPathDetailPage } from '../pages/student/career-paths/CareerPathDetailPage'
import { CareerPathsPage } from '../pages/student/career-paths/CareerPathsPage'
import { CourseDetailPage } from '../pages/student/courses/CourseDetailPage'
import { CoursesPage } from '../pages/student/courses/CoursesPage'
import { DashboardPage } from '../pages/student/DashboardPage'
import { PlanBuilderPage } from '../pages/student/plans/PlanBuilderPage'
import { PlanDetailPage } from '../pages/student/plans/PlanDetailPage'
import { PlansPage } from '../pages/student/plans/PlansPage'
import { CompletedCoursesPage } from '../pages/student/profile/CompletedCoursesPage'
import { ProfileLayout } from '../pages/student/profile/ProfileLayout'
import { ProfilePage } from '../pages/student/profile/ProfilePage'
import { RecommendationsPage } from '../pages/student/recommendations/RecommendationsPage'
import { GuestOnly, RequireRole } from './guards'
import type { RouteHandle } from './handle'

const crumb = (label: string): RouteHandle => ({ crumb: label })

export const router = createBrowserRouter([
  {
    errorElement: <ErrorPage />,
    children: [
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

      {
        path: '/',
        element: <RequireRole role="student" />,
        handle: crumb('بوابة الطالب'),
        children: [
          {
            element: <AppLayout />,
            children: [
              { index: true, element: <DashboardPage />, handle: crumb('الرئيسية') },
              {
                path: 'profile',
                element: <ProfileLayout />,
                handle: crumb('الملف الأكاديمي'),
                children: [
                  { index: true, element: <ProfilePage /> },
                  { path: 'courses', element: <CompletedCoursesPage />, handle: crumb('المقررات المنجزة') },
                ],
              },
              {
                path: 'courses',
                handle: crumb('المقررات الدراسية'),
                children: [
                  { index: true, element: <CoursesPage /> },
                  { path: ':courseId', element: <CourseDetailPage />, handle: crumb('تفاصيل المقرر') },
                ],
              },
              {
                path: 'recommendations',
                element: <RecommendationsPage />,
                handle: crumb('المقررات التالية'),
              },
              {
                path: 'plans',
                handle: crumb('الخطة الدراسية'),
                children: [
                  { index: true, element: <PlansPage /> },
                  { path: 'new', element: <PlanBuilderPage />, handle: crumb('خطة جديدة') },
                  { path: ':planId', element: <PlanDetailPage />, handle: crumb('تفاصيل الخطة') },
                ],
              },
              {
                path: 'career-paths',
                handle: crumb('المسارات المهنية'),
                children: [
                  { index: true, element: <CareerPathsPage /> },
                  { path: ':pathId', element: <CareerPathDetailPage />, handle: crumb('تفاصيل المسار') },
                ],
              },
            ],
          },
        ],
      },

      {
        path: 'admin',
        element: <RequireRole role="admin" />,
        handle: crumb('الإدارة'),
        children: [
          {
            element: <AppLayout />,
            children: [
              { index: true, element: <AdminHomePage />, handle: crumb('لوحة التحكم') },
              {
                path: 'students',
                element: <ComingSoon title="طلبات التسجيل" />,
                handle: crumb('طلبات التسجيل'),
              },
              {
                path: 'courses',
                element: <ComingSoon title="المقررات الدراسية" />,
                handle: crumb('المقررات الدراسية'),
              },
              {
                path: 'career-paths',
                element: <ComingSoon title="المسارات المهنية" />,
                handle: crumb('المسارات المهنية'),
              },
              {
                path: 'evaluations',
                element: <ComingSoon title="تقييمات المقررات" />,
                handle: crumb('تقييمات المقررات'),
              },
            ],
          },
        ],
      },

      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
