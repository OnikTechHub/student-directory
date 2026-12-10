import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { fieldErrorMessages } from '../api'
import { useAuth } from '../auth'
import AuthShell from '../components/AuthShell'
import { PasswordField, TextField } from '../components/FormField'
import { Button } from '../components/ui'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    password_confirm: '',
  })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [busy, setBusy] = useState(false)

  function update(field) {
    return (event) => {
      setForm((current) => ({ ...current, [field]: event.target.value }))
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError(null)
    setErrors({})

    if (form.password !== form.password_confirm) {
      setErrors({ password_confirm: 'The two passwords do not match.' })
      return
    }

    setBusy(true)
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        password_confirm: form.password_confirm,
      })
      navigate('/', { replace: true })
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
      title="Create your account"
      subtitle="It takes a moment — then the whole directory is yours to manage."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
          >
            Sign in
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
          id="name"
          label="Your name"
          value={form.name}
          onChange={update('name')}
          placeholder="e.g. Safa Ahmed"
          autoComplete="name"
          error={errors.name}
        />

        <TextField
          id="email"
          type="email"
          label="Email"
          value={form.email}
          onChange={update('email')}
          placeholder="you@example.com"
          hint="You will sign in with this address."
          autoComplete="email"
          autoFocus
          error={errors.email}
          required
        />

        <PasswordField
          id="password"
          label="Password"
          value={form.password}
          onChange={update('password')}
          placeholder="At least 8 characters"
          hint="Mix letters and numbers; common passwords are rejected."
          autoComplete="new-password"
          error={errors.password}
          required
        />

        <PasswordField
          id="password_confirm"
          label="Confirm password"
          value={form.password_confirm}
          onChange={update('password_confirm')}
          placeholder="Repeat your password"
          autoComplete="new-password"
          error={errors.password_confirm}
          required
        />

        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
    </AuthShell>
  )
}
