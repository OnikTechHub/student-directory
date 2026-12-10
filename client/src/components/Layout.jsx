import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'

import { useAuth } from '../auth'
import { Avatar } from './ui'

function CapIcon(props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M22 10 12 5 2 10l10 5 10-5Z" />
      <path d="M6 12v4.5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V12" />
      <path d="M22 10v5" />
    </svg>
  )
}

function UsersIcon(props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1" />
      <path d="M16.5 4.6a3.5 3.5 0 0 1 0 6.8" />
      <path d="M18 14.2a5 5 0 0 1 3.5 4.8v1" />
    </svg>
  )
}

function BookIcon(props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
    </svg>
  )
}

function MenuIcon(props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M4 7h16M4 12h16M4 17h11" />
    </svg>
  )
}

function CloseIcon(props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      aria-hidden="true"
      {...props}
    >
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  )
}

function LogoutIcon(props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  )
}

const NAV = [
  { to: '/', label: 'Students', hint: 'Directory records', icon: UsersIcon, end: true },
  { to: '/courses', label: 'Courses', hint: 'Curriculum', icon: BookIcon },
]

function Brand() {
  return (
    <Link to="/" className="flex min-w-0 items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-600/25">
        <CapIcon className="size-5" />
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-sm font-bold tracking-tight text-slate-900">
          Student Directory
        </span>
        <span className="block truncate text-[11px] font-medium text-slate-400">
          Course &amp; enrolment panel
        </span>
      </span>
    </Link>
  )
}

function navLinkClass({ isActive }) {
  return [
    'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition',
    isActive
      ? 'bg-indigo-50 text-indigo-700'
      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
  ].join(' ')
}

function NavItems({ onNavigate }) {
  return (
    <ul className="space-y-1">
      {NAV.map(({ to, label, hint, icon: Icon, end }) => (
        <li key={to}>
          <NavLink to={to} end={end} className={navLinkClass} onClick={onNavigate}>
            {({ isActive }) => (
              <>
                <span
                  className={`grid size-9 shrink-0 place-items-center rounded-lg transition ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                      : 'bg-slate-100 text-slate-500 group-hover:bg-white group-hover:text-slate-700'
                  }`}
                >
                  <Icon className="size-4.5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate">{label}</span>
                  <span
                    className={`block truncate text-[11px] font-medium ${
                      isActive ? 'text-indigo-500' : 'text-slate-400'
                    }`}
                  >
                    {hint}
                  </span>
                </span>
              </>
            )}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}

function AccountCard({ onLogout }) {
  const { user } = useAuth()
  const displayName = user?.name || user?.email || 'Signed in'

  return (
    <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
      <Avatar name={displayName} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900">{displayName}</p>
        <p className="truncate text-xs text-slate-500">{user?.email}</p>
      </div>
      <button
        type="button"
        onClick={onLogout}
        aria-label="Sign out"
        title="Sign out"
        className="grid size-9 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-white hover:text-rose-600"
      >
        <LogoutIcon className="size-4" />
      </button>
    </div>
  )
}

export default function Layout({ children }) {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const { user, logout } = useAuth()

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!open) return undefined

    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    const previousOverflow = document.body.style.overflow

    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  const adminLink = user?.is_staff ? (
    <a
      href="/admin/"
      className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
    >
      Django admin
      <span aria-hidden="true">↗</span>
    </a>
  ) : null

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-72 shrink-0 border-r border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <div className="flex h-20 items-center px-6">
          <Brand />
        </div>
        <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pb-4">
          <p className="px-3 pb-2 text-[11px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
            Workspace
          </p>
          <NavItems />
        </nav>
        <div className="space-y-2 border-t border-slate-100 p-3">
          {adminLink}
          <AccountCard onLogout={logout} />
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        {/* Mobile app bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-lg lg:hidden">
          <div className="flex h-16 items-center gap-3 px-4">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open navigation"
              className="grid size-10 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-600 transition active:bg-slate-100"
            >
              <MenuIcon className="size-5" />
            </button>
            <div className="min-w-0 flex-1">
              <Brand />
            </div>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Account menu"
              className="shrink-0 rounded-full transition active:opacity-70"
            >
              <Avatar name={user?.name || user?.email} size="sm" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
          <div className="animate-rise">{children ?? <Outlet />}</div>
        </main>

        <footer className="border-t border-slate-200/80 px-4 py-5 text-xs text-slate-400 sm:px-6 lg:px-10">
          Student Directory · Django REST API + React &amp; Tailwind CSS
        </footer>
      </div>

      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="animate-fade-in absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="animate-slide-in-left relative flex h-full w-72 max-w-[85%] flex-col bg-white shadow-2xl"
          >
            <div className="flex h-20 items-center justify-between gap-3 px-4">
              <Brand />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close navigation"
                className="grid size-9 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100"
              >
                <CloseIcon className="size-5" />
              </button>
            </div>
            <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pb-4">
              <NavItems onNavigate={() => setOpen(false)} />
            </nav>
            <div className="space-y-2 border-t border-slate-100 p-3">
              {adminLink}
              <AccountCard onLogout={logout} />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
