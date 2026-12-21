import type { Role } from '../api/types'

export interface NavItem {
  to: string
  label: string
  /** Match the path exactly (for index routes). */
  end?: boolean
}

export const navigation: Record<Role, NavItem[]> = {
  student: [
    { to: '/', label: 'الرئيسية', end: true },
    { to: '/profile', label: 'ملفي الأكاديمي' },
    { to: '/courses', label: 'المقررات' },
    { to: '/plans', label: 'التوصيات والخطط' },
    { to: '/career-paths', label: 'المسارات المهنية' },
  ],
  admin: [
    { to: '/admin', label: 'لوحة التحكم', end: true },
    { to: '/admin/students', label: 'طلبات التسجيل' },
    { to: '/admin/courses', label: 'المقررات' },
    { to: '/admin/career-paths', label: 'المسارات المهنية' },
    { to: '/admin/evaluations', label: 'التقييمات' },
  ],
}
