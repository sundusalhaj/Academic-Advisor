import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
import { useAuth } from '../auth/auth-context'
import { homePathFor } from '../auth/home'
import { Logo } from '../components/Logo'
import { Button } from '../components/ui'
import { cn } from '../lib/cn'
import { navigation } from './navigation'

const roleLabels = { student: 'طالب', admin: 'مدير' } as const

/** Shell for signed-in pages: header, role-based navigation, content. */
export function AppLayout() {
  const { user, logout } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)

  if (!user) return null

  const items = navigation[user.role]
  const displayName = user.profile?.full_name ?? user.email ?? ''

  async function handleLogout() {
    setLoggingOut(true)
    try {
      await logout()
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:shadow"
      >
        تخطَّ إلى المحتوى
      </a>

      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Link to={homePathFor(user.role)} className="shrink-0 rounded-lg">
            <Logo />
          </Link>

          <nav aria-label="التنقل الرئيسي" className="hidden flex-1 md:block">
            <NavList items={items} />
          </nav>

          <div className="ms-auto flex items-center gap-3">
            <div className="hidden text-end sm:block">
              <p className="max-w-40 truncate text-sm font-medium text-slate-900">{displayName}</p>
              <p className="text-xs text-slate-500">{roleLabels[user.role]}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={handleLogout} loading={loggingOut}>
              تسجيل الخروج
            </Button>
          </div>
        </div>

        <nav
          aria-label="التنقل الرئيسي"
          className="overflow-x-auto border-t border-slate-100 px-4 py-2 md:hidden"
        >
          <NavList items={items} />
        </nav>
      </header>

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        المرشد الأكاديمي التفاعلي
      </footer>
    </div>
  )
}

function NavList({ items }: { items: { to: string; label: string; end?: boolean }[] }) {
  return (
    <ul className="flex gap-1 whitespace-nowrap">
      {items.map((item) => (
        <li key={item.to}>
          <NavLink
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'block rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
              )
            }
          >
            {item.label}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}
