import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { fieldErrorMessages } from '../api'
import { useAuth } from '../auth'
import AuthShell from '../components/AuthShell'
import { PasswordField, TextField } from '../components/FormField'
import { Button } from '../components/ui'

const DEMO_CREDENTIALS = { email: 'demo@example.com', password: 'demo12345' }

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [busy, setBusy] = useState(false)

  const redirectTo = location.state?.from?.pathname ?? '/'

  function update(field) {
    return (event) => {
      setForm((current) => ({ ...current, [field]: event.target.value }))
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    setFormError(null)

    try {
      await login({ email: form.email.trim(), password: form.password })
      navigate(redirectTo, { replace: true })
    } catch (error) {
      if (error.isValidationError) {
        const messages = fieldErrorMessages(error)
        setErrors(messages)
        setFormError(messages.non_field_errors ?? null)
      } else {
        setFormError(error.message)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to open the student directory."
      footer={
        <>
          New here?{' '}
          <Link
            to="/register"
            className="font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError ? (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
          >
            {formError}
          </div>
        ) : null}

        <TextField
          id="email"
          type="email"
          label="Email or username"
          value={form.email}
          onChange={update('email')}
          placeholder="you@example.com"
          autoComplete="username"
          autoFocus
          error={errors.email}
          required
        />

        <PasswordField
          id="password"
          label="Password"
          value={form.password}
          onChange={update('password')}
          placeholder="Your password"
          autoComplete="current-password"
          error={errors.password}
          required
        />

        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-500">
        <p>
          <span className="font-semibold text-slate-700">Demo account</span> ·{' '}
          {DEMO_CREDENTIALS.email} / {DEMO_CREDENTIALS.password}
        </p>
        <button
          type="button"
          onClick={() => setForm(DEMO_CREDENTIALS)}
          className="mt-2 font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
        >
          Fill demo details
        </button>
      </div>
    </AuthShell>
  )
}
