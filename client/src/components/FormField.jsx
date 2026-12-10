import { useState } from 'react'

const baseInput =
  'w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:outline-none focus:ring-4 disabled:bg-slate-50 disabled:text-slate-500'

function ring(hasError) {
  return hasError
    ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
    : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-100'
}

function FieldShell({ id, label, hint, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-slate-700">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-rose-600">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export function TextField({ id, label, hint, error, className = '', ...props }) {
  return (
    <div className={className}>
      <FieldShell id={id} label={label} hint={hint} error={error}>
        <input
          id={id}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={`${baseInput} ${ring(Boolean(error))}`}
          {...props}
        />
      </FieldShell>
    </div>
  )
}

export function TextareaField({
  id,
  label,
  hint,
  error,
  className = '',
  rows = 4,
  ...props
}) {
  return (
    <div className={className}>
      <FieldShell id={id} label={label} hint={hint} error={error}>
        <textarea
          id={id}
          rows={rows}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={`${baseInput} ${ring(Boolean(error))}`}
          {...props}
        />
      </FieldShell>
    </div>
  )
}

export { baseInput }

export function PasswordField({ id, label, hint, error, className = '', ...props }) {
  const [visible, setVisible] = useState(false)

  return (
    <div className={className}>
      <FieldShell id={id} label={label} hint={hint} error={error}>
        <div className="relative">
          <input
            id={id}
            type={visible ? 'text' : 'password'}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
            className={`${baseInput} pr-16 ${ring(Boolean(error))}`}
            {...props}
          />
          <button
            type="button"
            onClick={() => setVisible((current) => !current)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            className="absolute inset-y-0 right-1.5 my-auto h-8 rounded-lg px-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
          >
            {visible ? 'Hide' : 'Show'}
          </button>
        </div>
      </FieldShell>
    </div>
  )
}
