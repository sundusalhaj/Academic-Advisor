import { NavLink, Outlet } from 'react-router'
import { PageHeader } from '../../../components/ui'
import { cn } from '../../../lib/cn'

const tabs = [
  { to: '/profile', label: 'البيانات الأساسية', end: true },
  { to: '/profile/courses', label: 'المقررات المنجزة', end: false },
]

export function ProfileLayout() {
  return (
    <>
      <PageHeader
        title="الملف الأكاديمي"
        description="بياناتك الشخصية والأكاديمية التي تُبنى عليها التوصيات والخطط الدراسية."
        className="mb-0 border-b-0 pb-3"
      />
      <nav aria-label="أقسام الملف الأكاديمي" className="mb-5 border-b border-gray-200">
        <ul className="-mb-px flex gap-5">
          {tabs.map((tab) => (
            <li key={tab.to}>
              <NavLink
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  cn(
                    'inline-flex h-9 items-center border-b-2 text-[13px] transition-colors',
                    isActive
                      ? 'border-primary-700 font-semibold text-primary-800'
                      : 'border-transparent font-medium text-gray-600 hover:border-gray-300 hover:text-gray-900',
                  )
                }
              >
                {tab.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <Outlet />
    </>
  )
}
