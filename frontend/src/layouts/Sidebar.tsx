import { NavLink } from 'react-router'
import type { Role } from '../api/types'
import { cn } from '../lib/cn'
import { navigation } from './navigation'

interface SidebarProps {
  role: Role
  onNavigate?: () => void
}

export function Sidebar({ role, onNavigate }: SidebarProps) {
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="bg-primary-700 px-5 pt-4 pb-3.5 text-white">
        <p className="text-[15px] leading-snug font-semibold">المرشد الأكاديمي التفاعلي</p>
        <p className="mt-0.5 text-xs text-primary-100">جامعة الشام الخاصة</p>
      </div>
      <div className="h-0.5 bg-accent-500" aria-hidden="true" />

      <nav aria-label="التنقل الرئيسي" className="flex-1 overflow-y-auto px-3 py-4">
        {navigation[role].map((group) => (
          <div key={group.label} className="mb-5 last:mb-0">
            <p className="mb-1.5 px-2 text-[11px] font-semibold tracking-wide text-gray-500">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map(({ to, label, icon: Icon, end, soon }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        'relative flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors',
                        isActive
                          ? 'bg-primary-50 font-semibold text-primary-700 before:absolute before:inset-y-1.5 before:-start-3 before:w-[3px] before:rounded-e before:bg-accent-500'
                          : 'font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900',
                      )
                    }
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span className="flex-1 truncate">{label}</span>
                    {soon && <span className="text-[11px] font-normal text-gray-400">قيد التطوير</span>}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <p className="border-t border-gray-200 px-5 py-3 text-[11px] text-gray-500">الإصدار التجريبي</p>
    </div>
  )
}
