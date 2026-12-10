import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { coursesApi, fieldErrorMessages, studentsApi } from '../api'
import { TextField } from '../components/FormField'
import { useToast } from '../components/Toast'
import {
  Button,
  ButtonLink,
  Card,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../components/ui'

const emptyForm = { name: '', email: '', courseIds: [] }

export default function StudentFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const { notify } = useToast()

  const [form, setForm] = useState(emptyForm)
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)

    async function load() {
      try {
        const courseList = await coursesApi.list()
        if (cancelled) return
        setCourses(courseList)

        if (isEdit) {
          const student = await studentsApi.get(id)
          if (cancelled) return
          setForm({
            name: student.name,
            email: student.email,
            courseIds: student.courses.map((course) => course.id),
          })
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.status === 404
              ? 'That student does not exist any more.'
              : err.message,
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [id, isEdit])

  function toggleCourse(courseId) {
    setForm((current) => ({
      ...current,
      courseIds: current.courseIds.includes(courseId)
        ? current.courseIds.filter((value) => value !== courseId)
        : [...current.courseIds, courseId],
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    setFieldErrors({})

    const payload = {
      name: form.name,
      email: form.email,
      course_ids: form.courseIds,
    }

    try {
      const student = isEdit
        ? await studentsApi.update(id, payload)
        : await studentsApi.create(payload)

      notify(
        isEdit
          ? `Student “${student.name}” updated.`
          : `Student “${student.name}” saved.`,
      )
      navigate(`/students/${student.id}`)
    } catch (err) {
      if (err.isValidationError) setFieldErrors(fieldErrorMessages(err))
      else setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const backTo = isEdit ? `/students/${id}` : '/'

  if (loading) return <LoadingState label="Loading student form…" rows={3} />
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
        <span aria-hidden="true">←</span> {isEdit ? 'Back to student' : 'All students'}
      </Link>

      <PageHeader
        eyebrow={isEdit ? 'Editing record' : 'New record'}
        title={isEdit ? 'Edit student' : 'Add student'}
        subtitle={
          isEdit
            ? 'Update the record and the courses this student is enrolled in.'
            : 'Create a new record and pick the courses to enrol in.'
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

            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                id="name"
                label="Full name"
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({ ...current, name: event.target.value }))
                }
                placeholder="e.g. Ayesha Rahman"
                error={fieldErrors.name}
                autoComplete="name"
                required
              />

              <TextField
                id="email"
                type="email"
                label="Email"
                value={form.email}
                onChange={(event) =>
                  setForm((current) => ({ ...current, email: event.target.value }))
                }
                placeholder="name@example.com"
                hint="Used as the unique identifier."
                error={fieldErrors.email}
                autoComplete="email"
                required
              />
            </div>

            <fieldset className="border-t border-slate-100 pt-5">
              <legend className="mb-1 text-sm font-semibold text-slate-900">
                Course enrolments
              </legend>
              <p className="mb-3 text-xs text-slate-500">
                {form.courseIds.length === 0
                  ? 'No courses selected yet.'
                  : `${form.courseIds.length} selected.`}
              </p>

              {fieldErrors.course_ids ? (
                <p className="mb-2 text-xs font-medium text-rose-600">
                  {fieldErrors.course_ids}
                </p>
              ) : null}

              {courses.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 px-4 py-3 text-sm text-slate-500">
                  No courses exist yet. You can create one from the{' '}
                  <Link to="/courses/new" className="font-semibold text-indigo-700">
                    courses page
                  </Link>
                  .
                </p>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {courses.map((course) => {
                    const checked = form.courseIds.includes(course.id)
                    return (
                      <label
                        key={course.id}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 text-sm transition ${
                          checked
                            ? 'border-indigo-300 bg-indigo-50/70'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCourse(course.id)}
                          className="mt-0.5 size-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span className="min-w-0">
                          <span className="block font-semibold text-slate-800">
                            {course.title}
                          </span>
                          <span className="block text-xs text-slate-500">
                            {course.credits} credits · {course.student_count}{' '}
                            {course.student_count === 1 ? 'student' : 'students'}
                          </span>
                        </span>
                      </label>
                    )
                  })}
                </div>
              )}
            </fieldset>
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
              {saving ? 'Saving…' : 'Save student'}
            </Button>
          </div>
        </form>
      </Card>
    </>
  )
}
