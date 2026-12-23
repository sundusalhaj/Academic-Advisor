import {
  BookOpen,
  CalendarDays,
  House,
  LayoutDashboard,
  ListChecks,
  MessageSquareText,
  Route,
  UserCheck,
  UserRound,
  type LucideIcon,
} from 'lucide-react'
import type { Role } from '../api/types'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
  soon?: boolean
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

export const navigation: Record<Role, NavGroup[]> = {
  student: [
    {
      label: 'عام',
      items: [{ to: '/', label: 'الرئيسية', icon: House, end: true }],
    },
    {
      label: 'الدراسة',
      items: [
        { to: '/profile', label: 'الملف الأكاديمي', icon: UserRound },
        { to: '/courses', label: 'المقررات الدراسية', icon: BookOpen },
        { to: '/recommendations', label: 'المقررات التالية', icon: ListChecks, soon: true },
        { to: '/plans', label: 'الخطة الدراسية', icon: CalendarDays, soon: true },
      ],
    },
    {
      label: 'المستقبل المهني',
      items: [{ to: '/career-paths', label: 'المسارات المهنية', icon: Route, soon: true }],
    },
  ],
  admin: [
    {
      label: 'عام',
      items: [{ to: '/admin', label: 'لوحة التحكم', icon: LayoutDashboard, end: true, soon: true }],
    },
    {
      label: 'شؤون الطلاب',
      items: [{ to: '/admin/students', label: 'طلبات التسجيل', icon: UserCheck, soon: true }],
    },
    {
      label: 'المحتوى الأكاديمي',
      items: [
        { to: '/admin/courses', label: 'المقررات الدراسية', icon: BookOpen, soon: true },
        { to: '/admin/career-paths', label: 'المسارات المهنية', icon: Route, soon: true },
      ],
    },
    {
      label: 'الجودة',
      items: [
        { to: '/admin/evaluations', label: 'تقييمات المقررات', icon: MessageSquareText, soon: true },
      ],
    },
  ],
}

export const roleLabels: Record<Role, string> = { student: 'طالب', admin: 'مدير النظام' }
