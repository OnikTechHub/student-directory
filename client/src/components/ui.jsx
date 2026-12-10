import { Link } from 'react-router-dom'

const VARIANTS = {
  primary:
    'bg-indigo-600 text-white shadow-sm shadow-indigo-600/25 hover:bg-indigo-700 active:bg-indigo-800 border border-transparent',
  secondary:
    'bg-white text-slate-700 border border-slate-200 shadow-sm hover:border-indigo-300 hover:text-indigo-700 active:bg-slate-50',
  ghost:
    'bg-transparent text-slate-600 border border-transparent hover:bg-slate-100 hover:text-slate-900',
  danger: 'bg-rose-600 text-white shadow-sm hover:bg-rose-700 border border-transparent',
  dangerGhost:
    'bg-white text-rose-600 border border-slate-200 shadow-sm hover:border-rose-300 hover:bg-rose-50 active:bg-rose-100',
}

const SIZES = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2.5 text-sm sm:py-2',
  lg: 'px-4 py-3 text-sm',
}

/** Shared button styling, usable on <button> and <Link>. */
export function buttonStyles(variant = 'primary', size = 'md', extra = '') {
  return [
    'inline-flex items-center justify-center gap-1.5 rounded-xl font-semibold transition',
    'disabled:cursor-not-allowed disabled:opacity-60',
    VARIANTS[variant] ?? VARIANTS.primary,
    SIZES[size] ?? SIZES.md,
    extra,
  ]
    .filter(Boolean)
    .join(' ')
}

export function Button({ variant = 'primary', size = 'md', className = '', ...props }) {
  return <button className={buttonStyles(variant, size, className)} {...props} />
}

export function ButtonLink({ to, variant = 'primary', size = 'md', className = '', ...props }) {
  return (
    <Link to={to} className={buttonStyles(variant, size, className)} {...props} />
  )
}

export function Card({ className = '', children }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-900/5 ${className}`}
    >
      {children}
    </div>
  )
}

export function PageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-1.5 text-[11px] font-semibold tracking-[0.14em] text-indigo-600 uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {title}
        </h1>
        {subtitle ? <p className="mt-1 text-sm text-slate-500">{subtitle}</p> : null}
      </div>
      {actions ? (
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
          {actions}
        </div>
      ) : null}
    </div>
  )
}

export function Badge({ to, children, tone = 'indigo' }) {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100',
    slate: 'bg-slate-100 text-slate-600 hover:bg-slate-200',
  }
  const classes = `inline-flex max-w-full items-center truncate rounded-full px-2.5 py-1 text-xs font-semibold transition ${
    tones[tone] ?? tones.indigo
  }`

  if (!to) return <span className={classes}>{children}</span>
  return (
    <Link to={to} className={classes}>
      {children}
    </Link>
  )
}

const AVATAR_TONES = [
  'bg-indigo-100 text-indigo-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-sky-100 text-sky-700',
  'bg-rose-100 text-rose-700',
  'bg-violet-100 text-violet-700',
]

export function initialsOf(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function Avatar({ name = '', size = 'md' }) {
  const sizes = {
    sm: 'size-9 text-[11px]',
    md: 'size-11 text-sm',
    lg: 'size-14 text-base',
    xl: 'size-16 text-lg',
  }
  const toneIndex = [...name].reduce((total, char) => total + char.charCodeAt(0), 0)
  const tone = AVATAR_TONES[toneIndex % AVATAR_TONES.length]

  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full font-bold tracking-wide ${tone} ${
        sizes[size] ?? sizes.md
      }`}
      aria-hidden="true"
    >
      {initialsOf(name)}
    </span>
  )
}

export function SearchInput({ value, onChange, placeholder, label }) {
  return (
    <div className="relative w-full sm:max-w-xs">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3 pl-10 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 focus:outline-none"
      />
    </div>
  )
}

export function LoadingState({ label = 'Loading…', rows = 3 }) {
  return (
    <Card className="p-4 sm:p-5">
      <span className="sr-only">{label}</span>
      <div className="space-y-4" aria-hidden="true">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="flex items-center gap-4">
            <div className="size-10 animate-pulse rounded-full bg-slate-100" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-1/3 animate-pulse rounded-full bg-slate-100" />
              <div className="h-3 w-1/2 animate-pulse rounded-full bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800">
      <p className="font-semibold">Something went wrong</p>
      <p className="mt-1">{message}</p>
      {onRetry ? (
        <Button variant="secondary" size="sm" className="mt-3" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  )
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <p className="text-base font-semibold text-slate-700">{title}</p>
      {description ? (
        <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">{description}</p>
      ) : null}
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  )
}
