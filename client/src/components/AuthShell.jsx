import { Link } from 'react-router-dom'

const HIGHLIGHTS = [
  'One tidy record per student, with the courses they are enrolled in.',
  'Create, edit and remove students and courses in a couple of taps.',
  'Validated input and instant search — on any screen size.',
]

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
    </svg>
  )
}

function Brand({ inverted = false }) {
  return (
    <Link to="/login" className="flex items-center gap-3">
      <span className="grid size-10 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-900/30">
        <CapIcon className="size-5" />
      </span>
      <span className="leading-tight">
        <span
          className={`block text-sm font-bold tracking-tight ${
            inverted ? 'text-white' : 'text-slate-900'
          }`}
        >
          Student Directory
        </span>
        <span
          className={`block text-[11px] font-medium ${
            inverted ? 'text-indigo-200/80' : 'text-slate-400'
          }`}
        >
          Course &amp; enrolment panel
        </span>
      </span>
    </Link>
  )
}

/**
 * Two-column auth screen: a branded panel on large screens, a single
 * readable column on phones.
 */
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-slate-950 px-12 py-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -top-32 -left-24 size-[26rem] rounded-full bg-indigo-600/30 blur-3xl" />
        <div className="pointer-events-none absolute -right-40 -bottom-32 size-[26rem] rounded-full bg-violet-600/25 blur-3xl" />

        <div className="relative">
          <Brand inverted />
        </div>

        <div className="relative max-w-md">
          <h2 className="text-4xl font-bold tracking-tight text-balance">
            Everything about your students, in one calm workspace.
          </h2>
          <ul className="mt-8 space-y-4">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex gap-3 text-sm text-slate-300">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-indigo-500/20 text-indigo-300">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="size-3"
                    aria-hidden="true"
                  >
                    <path d="m5 13 4 4L19 7" />
                  </svg>
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-slate-500">
          Django REST API · React · Tailwind CSS
        </p>
      </aside>

      <main className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Brand />
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {title}
          </h1>
          <p className="mt-2 text-sm text-slate-500">{subtitle}</p>

          <div className="mt-7">{children}</div>

          {footer ? <div className="mt-6 text-sm text-slate-500">{footer}</div> : null}
        </div>
      </main>
    </div>
  )
}
