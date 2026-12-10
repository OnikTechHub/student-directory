import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { formatDate, studentsApi } from '../api'
import ConfirmDialog from '../components/ConfirmDialog'
import { useToast } from '../components/Toast'
import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  Card,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../components/ui'

export default function StudentDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { notify } = useToast()

  const [student, setStudent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)

    studentsApi
      .get(id)
      .then((data) => {
        if (!cancelled) {
          setStudent(data)
          setError(null)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err.status === 404 ? 'That student does not exist any more.' : err.message,
          )
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id])

  async function handleDelete() {
    setDeleting(true)
    try {
      await studentsApi.remove(student.id)
      notify(`Student “${student.name}” deleted.`)
      navigate('/')
    } catch (err) {
      notify(err.message, 'error')
      setDeleting(false)
      setConfirming(false)
    }
  }

  return (
    <>
      <Link
        to="/"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-indigo-700"
      >
        <span aria-hidden="true">←</span> All students
      </Link>

      {loading ? (
        <LoadingState label="Loading student…" rows={2} />
      ) : error ? (
        <ErrorState message={error} />
      ) : (
        <>
          <PageHeader
            eyebrow="Student record"
            title={student.name}
            subtitle="Contact details and course enrolments."
            actions={
              <>
                <ButtonLink
                  to={`/students/${student.id}/edit`}
                  variant="secondary"
                  className="flex-1 sm:flex-none"
                >
                  Edit student
                </ButtonLink>
                <Button
                  variant="dangerGhost"
                  className="flex-1 sm:flex-none"
                  onClick={() => setConfirming(true)}
                >
                  Delete
                </Button>
              </>
            }
          />

          <div className="grid gap-5 lg:grid-cols-3">
            <Card className="p-5 sm:p-6 lg:col-span-1">
              <div className="flex items-center gap-4">
                <Avatar name={student.name} size="lg" />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900">{student.name}</p>
                  <a
                    href={`mailto:${student.email}`}
                    className="block truncate text-sm text-slate-500 hover:text-indigo-700 hover:underline"
                  >
                    {student.email}
                  </a>
                </div>
              </div>

              <dl className="mt-5 space-y-3 border-t border-slate-100 pt-5 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Joined</dt>
                  <dd className="font-medium text-slate-800">
                    {formatDate(student.enrolled_at)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Courses</dt>
                  <dd className="font-medium text-slate-800">{student.courses.length}</dd>
                </div>
              </dl>

              <a
                href={`mailto:${student.email}`}
                className="mt-5 flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
              >
                Send email
              </a>
            </Card>

            <Card className="overflow-hidden lg:col-span-2">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
                <h2 className="text-sm font-semibold text-slate-900">Enrolled courses</h2>
                <span className="text-xs font-medium text-slate-500">
                  {student.courses.length} total
                </span>
              </div>

              {student.courses.length === 0 ? (
                <div className="px-5 py-10 text-center">
                  <p className="text-sm font-semibold text-slate-700">
                    Not enrolled in any course yet.
                  </p>
                  <p className="mx-auto mt-1 max-w-xs text-xs text-slate-500">
                    Edit this student to pick the courses they are taking.
                  </p>
                  <ButtonLink
                    to={`/students/${student.id}/edit`}
                    variant="secondary"
                    size="sm"
                    className="mt-4"
                  >
                    Add enrolments
                  </ButtonLink>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {student.courses.map((course) => (
                    <li key={course.id}>
                      <Link
                        to={`/courses/${course.id}`}
                        className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50"
                      >
                        <span className="min-w-0 font-semibold text-slate-800">
                          {course.title}
                        </span>
                        <Badge tone="slate">{course.credits} credits</Badge>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </>
      )}

      {student ? (
        <ConfirmDialog
          open={confirming}
          title="Delete student?"
          description={`Are you sure you want to delete “${student.name}” (${student.email})?`}
          confirmLabel="Yes, delete student"
          busyLabel="Deleting…"
          busy={deleting}
          onConfirm={handleDelete}
          onCancel={() => setConfirming(false)}
        />
      ) : null}
    </>
  )
}
