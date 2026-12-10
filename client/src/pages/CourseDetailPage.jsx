import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { coursesApi } from '../api'
import ConfirmDialog from '../components/ConfirmDialog'
import { useToast } from '../components/Toast'
import {
  Avatar,
  Button,
  ButtonLink,
  Card,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../components/ui'

export default function CourseDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { notify } = useToast()

  const [course, setCourse] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)

    coursesApi
      .get(id)
      .then((data) => {
        if (!cancelled) {
          setCourse(data)
          setError(null)
        }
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
  }, [id])

  async function handleDelete() {
    setDeleting(true)
    try {
      await coursesApi.remove(course.id)
      notify(`Course “${course.title}” deleted.`)
      navigate('/courses')
    } catch (err) {
      notify(err.message, 'error')
      setDeleting(false)
      setConfirming(false)
    }
  }

  return (
    <>
      <Link
        to="/courses"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-indigo-700"
      >
        <span aria-hidden="true">←</span> All courses
      </Link>

      {loading ? (
        <LoadingState label="Loading course…" rows={2} />
      ) : error ? (
        <ErrorState message={error} />
      ) : (
        <>
          <PageHeader
            eyebrow="Course"
            title={course.title}
            subtitle={`${course.credits} credits · ${course.student_count} ${
              course.student_count === 1 ? 'student' : 'students'
            } enrolled`}
            actions={
              <>
                <ButtonLink
                  to={`/courses/${course.id}/edit`}
                  variant="secondary"
                  className="flex-1 sm:flex-none"
                >
                  Edit course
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
            <div className="space-y-5 lg:col-span-1">
              <Card className="p-5 sm:p-6">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-indigo-50 px-4 py-3">
                    <p className="text-[11px] font-semibold tracking-wide text-indigo-500 uppercase">
                      Credits
                    </p>
                    <p className="mt-1 text-2xl font-bold text-indigo-700">
                      {course.credits}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-100 px-4 py-3">
                    <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                      Students
                    </p>
                    <p className="mt-1 text-2xl font-bold text-slate-800">
                      {course.student_count}
                    </p>
                  </div>
                </div>

                <h2 className="mt-5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  Description
                </h2>
                <p className="mt-2 text-sm whitespace-pre-line text-slate-600">
                  {course.description || (
                    <span className="text-slate-400">No description yet.</span>
                  )}
                </p>
              </Card>
            </div>

            <Card className="overflow-hidden lg:col-span-2">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
                <h2 className="text-sm font-semibold text-slate-900">Enrolled students</h2>
                <span className="text-xs font-medium text-slate-500">
                  {course.students.length} total
                </span>
              </div>

              {course.students.length === 0 ? (
                <div className="px-5 py-10 text-center">
                  <p className="text-sm font-semibold text-slate-700">
                    No students enrolled yet.
                  </p>
                  <p className="mx-auto mt-1 max-w-xs text-xs text-slate-500">
                    Add enrolments by editing a student record.
                  </p>
                  <ButtonLink to="/" variant="secondary" size="sm" className="mt-4">
                    Go to students
                  </ButtonLink>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {course.students.map((student) => (
                    <li key={student.id}>
                      <Link
                        to={`/students/${student.id}`}
                        className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-slate-50"
                      >
                        <Avatar name={student.name} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-800">
                            {student.name}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {student.email}
                          </p>
                        </div>
                        <span className="shrink-0 text-slate-300" aria-hidden="true">
                          →
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </>
      )}

      {course ? (
        <ConfirmDialog
          open={confirming}
          title="Delete course?"
          description={`Are you sure you want to delete “${course.title}”? Students enrolled in it will simply lose this enrolment.`}
          confirmLabel="Yes, delete course"
          busyLabel="Deleting…"
          busy={deleting}
          onConfirm={handleDelete}
          onCancel={() => setConfirming(false)}
        />
      ) : null}
    </>
  )
}
