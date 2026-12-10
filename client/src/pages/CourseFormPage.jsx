import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { coursesApi, fieldErrorMessages } from '../api'
import { TextareaField, TextField } from '../components/FormField'
import { useToast } from '../components/Toast'
import {
  Button,
  ButtonLink,
  Card,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../components/ui'

const emptyForm = { title: '', description: '', credits: '3' }

export default function CourseFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const { notify } = useToast()

  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(isEdit)
  const [error, setError] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!isEdit) return undefined

    let cancelled = false
    setLoading(true)

    coursesApi
      .get(id)
      .then((course) => {
        if (cancelled) return
        setForm({
          title: course.title,
          description: course.description ?? '',
          credits: String(course.credits),
        })
        setError(null)
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err.status === 404 ? 'That course does not exist any more.' : err.message,
          )
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id, isEdit])

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    setFieldErrors({})

    const payload = {
      title: form.title,
      description: form.description,
      credits: Number(form.credits),
    }

    try {
      const course = isEdit
        ? await coursesApi.update(id, payload)
        : await coursesApi.create(payload)

      notify(
        isEdit
          ? `Course “${course.title}” updated.`
          : `Course “${course.title}” saved.`,
      )
      navigate(`/courses/${course.id}`)
    } catch (err) {
      if (err.isValidationError) setFieldErrors(fieldErrorMessages(err))
      else setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const backTo = isEdit ? `/courses/${id}` : '/courses'

  if (loading) return <LoadingState label="Loading course form…" rows={3} />
  if (error) {
    return (
      <>
        <ErrorState message={error} />
        <p className="mt-5 text-sm">
          <Link to={backTo} className="text-slate-500 hover:text-indigo-700">
            ← Back
          </Link>
        </p>
      </>
    )
  }

  return (
    <>
      <Link
        to={backTo}
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-indigo-700"
      >
        <span aria-hidden="true">←</span> {isEdit ? 'Back to course' : 'All courses'}
      </Link>

      <PageHeader
        eyebrow={isEdit ? 'Editing course' : 'New course'}
        title={isEdit ? 'Edit course' : 'Add course'}
        subtitle={
          isEdit
            ? 'Update the course details shown across the directory.'
            : 'Create a course that students can enrol in.'
        }
      />

      <Card className="max-w-3xl overflow-hidden">
        <form onSubmit={handleSubmit} noValidate>
          <div className="space-y-6 p-5 sm:p-7">
            {fieldErrors.non_field_errors ? (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              >
                {fieldErrors.non_field_errors}
              </div>
            ) : null}

            <TextField
              id="title"
              label="Title"
              value={form.title}
              onChange={(event) =>
                setForm((current) => ({ ...current, title: event.target.value }))
              }
              placeholder="e.g. Django Web Applications"
              error={fieldErrors.title}
              required
            />

            <TextareaField
              id="description"
              label="Description"
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({ ...current, description: event.target.value }))
              }
              placeholder="What does this course cover?"
              error={fieldErrors.description}
              rows={5}
            />

            <TextField
              id="credits"
              type="number"
              label="Credits"
              value={form.credits}
              min={1}
              max={60}
              step={1}
              onChange={(event) =>
                setForm((current) => ({ ...current, credits: event.target.value }))
              }
              hint="Between 1 and 60."
              error={fieldErrors.credits}
              className="sm:max-w-40"
              required
            />
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
            <ButtonLink
              to={backTo}
              variant="secondary"
              size="lg"
              className="w-full sm:w-auto"
            >
              Cancel
            </ButtonLink>
            <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={saving}>
              {saving ? 'Saving…' : 'Save course'}
            </Button>
          </div>
        </form>
      </Card>
    </>
  )
}
