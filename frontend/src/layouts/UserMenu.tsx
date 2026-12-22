import { ChevronDown, LogOut } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { User } from '../api/types'
import { Spinner } from '../components/ui'
import { roleLabels } from './navigation'

interface UserMenuProps {
  user: User
  onLogout: () => Promise<void>
}

export function UserMenu({ user, onLogout }: UserMenuProps) {
  const [open, setOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  const name = user.profile?.full_name ?? user.email ?? roleLabels[user.role]
  const secondary = user.profile?.university_id ?? user.email
  const initial = name.trim().charAt(0)

  useEffect(() => {
    if (!open) return
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  async function handleLogout() {
    setLoggingOut(true)
    try {
      await onLogout()
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
        className="flex h-9 items-center gap-2 rounded-md px-1.5 text-start hover:bg-gray-100"
      >
        <span
          className="flex size-7 items-center justify-center rounded bg-primary-700 text-[13px] font-semibold text-white"
          aria-hidden="true"
        >
          {initial}
        </span>
        <span className="hidden max-w-44 truncate text-[13px] font-medium text-gray-800 sm:block">
          {name}
        </span>
        <ChevronDown className="size-4 text-gray-500" aria-hidden="true" />
        <span className="sr-only">قائمة المستخدم</span>
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="قائمة المستخدم"
          className="absolute end-0 top-full z-50 mt-1 w-64 rounded-md border border-gray-200 bg-white py-1 shadow-lg"
        >
          <div className="border-b border-gray-200 px-3 py-2.5">
            <p className="truncate text-[13px] font-semibold text-gray-900">{name}</p>
            {secondary && (
              <p className="truncate text-xs text-gray-500 tabular-nums" dir="auto">
                {secondary}
              </p>
            )}
            <p className="mt-1 text-xs text-gray-500">{roleLabels[user.role]}</p>
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center gap-2 px-3 py-2 text-[13px] text-gray-800 hover:bg-gray-100 disabled:opacity-60"
          >
            {loggingOut ? <Spinner label="" /> : <LogOut className="size-4" aria-hidden="true" />}
            تسجيل الخروج
          </button>
        </div>
      )}
    </div>
  )
}
