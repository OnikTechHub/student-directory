import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { coursesApi } from '../api'
import ConfirmDialog from '../components/ConfirmDialog'
import { useToast } from '../components/Toast'
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  SearchInput,
} from '../components/ui'

export default function CoursesPage() {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const { notify } = useToast()

  useEffect(() => {
    let cancelled = false
    const term = search.trim()

    const timer = window.setTimeout(
      async () => {
        setLoading(true)
        try {
          const data = await coursesApi.list({ search: term })
          if (!cancelled) {
            setCourses(data)
            setError(null)
          }
        } catch (err) {
          if (!cancelled) setError(err.message)
        } finally {
          if (!cancelled) setLoading(false)
        }
      },
      term ? 250 : 0,
    )

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [search, reloadKey])

  async function handleDelete() {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      await coursesApi.remove(pendingDelete.id)
      notify(`Course “${pendingDelete.title}” deleted.`)
      setPendingDelete(null)
      setReloadKey((key) => key + 1)
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setDeleting(false)
    }
  }

  const isSearching = search.trim().length > 0

  return (
    <>
      <PageHeader
        eyebrow="Curriculum"
        title="Courses"
        subtitle={`${courses.length} ${courses.length === 1 ? 'course' : 'courses'}${
          isSearching ? ' matching your search' : ' offered this term'
        }`}
        actions={
          <ButtonLink to="/courses/new" className="w-full sm:w-auto">
            Add course
          </ButtonLink>
        }
      />

      <div className="mb-5">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search course title"
          label="Search courses"
        />
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : loading && courses.length === 0 ? (
        <LoadingState label="Loading courses…" rows={4} />
      ) : courses.length === 0 ? (
        <EmptyState
          title={isSearching ? 'No courses match that search.' : 'No courses yet.'}
          description={
            isSearching
              ? 'Try a different course title.'
              : 'Create a course so students have something to enrol in.'
          }
          action={
            isSearching ? (
              <Button variant="secondary" onClick={() => setSearch('')}>
                Clear search
              </Button>
            ) : (
              <ButtonLink to="/courses/new">Add the first course</ButtonLink>
            )
          }
        />
      ) : (
        <Card className={`overflow-hidden transition-opacity ${loading ? 'opacity-60' : ''}`}>
          {/* Phones: stacked cards */}
          <ul className="divide-y divide-slate-100 md:hidden">
            {courses.map((course) => (
              <li key={course.id} className="p-4">
                <Link
                  to={`/courses/${course.id}`}
                  className="block text-sm font-semibold text-slate-900"
                >
                  {course.title}
                </Link>
                {course.description ? (
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                    {course.description}
                  </p>
                ) : null}

                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                  <Badge tone="slate">{course.credits} credits</Badge>
                  <Badge tone="slate">
                    {course.student_count}{' '}
                    {course.student_count === 1 ? 'student' : 'students'}
                  </Badge>
                </div>

                <div className="mt-3 flex gap-2">
                  <ButtonLink
                    to={`/courses/${course.id}/edit`}
                    variant="secondary"
                    size="sm"
                    className="flex-1"
                  >
                    Edit
                  </ButtonLink>
                  <Button
                    variant="dangerGhost"
                    size="sm"
                    className="flex-1"
                    onClick={() => setPendingDelete(course)}
                  >
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          {/* Tablets and up: table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
                <tr>
                  <th scope="col" className="px-5 py-3">
                    Course
                  </th>
                  <th scope="col" className="px-5 py-3">
                    Credits
                  </th>
                  <th scope="col" className="px-5 py-3">
                    Students
                  </th>
                  <th scope="col" className="px-5 py-3 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {courses.map((course) => (
                  <tr key={course.id} className="transition hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <Link
                        to={`/courses/${course.id}`}
                        className="block font-semibold text-slate-900 hover:text-indigo-700"
                      >
                        {course.title}
                      </Link>
                      {course.description ? (
                        <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-slate-500">
                          {course.description}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone="slate">{course.credits}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      <span className="inline-flex min-w-8 items-center justify-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                        {course.student_count}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-2">
                        <ButtonLink
                          to={`/courses/${course.id}/edit`}
                          variant="secondary"
                          size="sm"
                        >
                          Edit
                        </ButtonLink>
                        <Button
                          variant="dangerGhost"
                          size="sm"
                          onClick={() => setPendingDelete(course)}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete course?"
        description={
          pendingDelete
            ? `Are you sure you want to delete “${pendingDelete.title}”? Students enrolled in it will simply lose this enrolment.`
            : ''
        }
        confirmLabel="Yes, delete course"
        busyLabel="Deleting…"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  )
}
