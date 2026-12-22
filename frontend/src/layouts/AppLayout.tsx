import { ChevronLeft, Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation, useMatches } from 'react-router'
import { useAuth } from '../auth/auth-context'
import type { RouteHandle } from '../routes/handle'
import { Sidebar } from './Sidebar'
import { UserMenu } from './UserMenu'

const APP_NAME = 'المرشد الأكاديمي التفاعلي'

function useBreadcrumbs() {
  const matches = useMatches()
  return matches.flatMap((match) => {
    const crumb = (match.handle as RouteHandle | undefined)?.crumb
    return crumb ? [{ label: crumb, to: match.pathname }] : []
  })
}

export function AppLayout() {
  const { user, logout } = useAuth()
  const crumbs = useBreadcrumbs()
  const location = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const drawerRef = useRef<HTMLDivElement>(null)
  const pageTitle = crumbs.at(-1)?.label

  useEffect(() => {
    document.title = pageTitle ? `${pageTitle} | ${APP_NAME}` : APP_NAME
  }, [pageTitle])

  useEffect(() => {
    if (!drawerOpen) return
    drawerRef.current?.querySelector<HTMLElement>('a, button')?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [drawerOpen])

  if (!user) return null

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[60] focus:rounded-md focus:border focus:border-gray-300 focus:bg-white focus:px-3 focus:py-2"
      >
        تخطَّ إلى المحتوى
      </a>

      <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 border-e border-gray-200 lg:block">
        <Sidebar role={user.role} />
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="القائمة">
          <div className="absolute inset-0 bg-gray-950/40" onClick={() => setDrawerOpen(false)} />
          <div ref={drawerRef} className="absolute inset-y-0 start-0 w-72 max-w-[85%] border-e border-gray-200 shadow-xl">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="absolute end-2 top-3 z-10 rounded p-1 text-white hover:bg-primary-800"
            >
              <X className="size-5" aria-hidden="true" />
              <span className="sr-only">إغلاق القائمة</span>
            </button>
            <Sidebar role={user.role} onNavigate={() => setDrawerOpen(false)} />
          </div>
        </div>
      )}

      <div className="lg:ps-64">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-gray-200 bg-white px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="-ms-1.5 rounded-md p-1.5 text-gray-700 hover:bg-gray-100 lg:hidden"
            aria-expanded={drawerOpen}
          >
            <Menu className="size-5" aria-hidden="true" />
            <span className="sr-only">فتح القائمة</span>
          </button>

          <nav aria-label="مسار التنقل" className="min-w-0 flex-1">
            <ol className="flex items-center gap-1.5 text-[13px]">
              {crumbs.map((crumb, index) => {
                const isLast = index === crumbs.length - 1
                return (
                  <li
                    key={crumb.to + crumb.label}
                    className={isLast ? 'flex min-w-0 items-center gap-1.5' : 'hidden shrink-0 items-center gap-1.5 sm:flex'}
                  >
                    {index > 0 && (
                      <ChevronLeft className="hidden size-3.5 shrink-0 text-gray-400 sm:block" aria-hidden="true" />
                    )}
                    {isLast ? (
                      <span aria-current="page" className="truncate font-semibold text-gray-900">
                        {crumb.label}
                      </span>
                    ) : (
                      <Link to={crumb.to} className="text-gray-500 hover:text-gray-900 hover:underline">
                        {crumb.label}
                      </Link>
                    )}
                  </li>
                )
              })}
            </ol>
          </nav>

          <UserMenu key={location.pathname} user={user} onLogout={logout} />
        </header>

        <main id="main" className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
