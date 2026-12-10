import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { formatDate, studentsApi } from '../api'
import ConfirmDialog from '../components/ConfirmDialog'
import { useToast } from '../components/Toast'
import {
  Avatar,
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

export default function StudentsPage() {
  const [students, setStudents] = useState([])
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
          const data = await studentsApi.list({ search: term })
          if (!cancelled) {
            setStudents(data)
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
      await studentsApi.remove(pendingDelete.id)
      notify(`Student “${pendingDelete.name}” deleted.`)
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
        eyebrow="Directory"
        title="Students"
        subtitle={`${students.length} ${
          students.length === 1 ? 'student' : 'students'
        }${isSearching ? ' matching your search' : ' in the directory'}`}
        actions={
          <ButtonLink to="/students/new" className="w-full sm:w-auto">
            Add student
          </ButtonLink>
        }
      />

      <div className="mb-5">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search name or email"
          label="Search students"
        />
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : loading && students.length === 0 ? (
        <LoadingState label="Loading students…" rows={4} />
      ) : students.length === 0 ? (
        <EmptyState
          title={isSearching ? 'No students match that search.' : 'No students yet.'}
          description={
            isSearching
              ? 'Try a different name or email address.'
              : 'Add your first student to start building the directory.'
          }
          action={
            isSearching ? (
              <Button variant="secondary" onClick={() => setSearch('')}>
                Clear search
              </Button>
            ) : (
              <ButtonLink to="/students/new">Add the first student</ButtonLink>
            )
          }
        />
      ) : (
        <Card className={`overflow-hidden transition-opacity ${loading ? 'opacity-60' : ''}`}>
          {/* Phones: stacked cards */}
          <ul className="divide-y divide-slate-100 md:hidden">
            {students.map((student) => (
              <li key={student.id} className="p-4">
                <div className="flex items-start gap-3">
                  <Avatar name={student.name} />
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/students/${student.id}`}
                      className="block truncate text-sm font-semibold text-slate-900"
                    >
                      {student.name}
                    </Link>
                    <a
                      href={`mailto:${student.email}`}
                      className="block truncate text-xs text-slate-500"
                    >
                      {student.email}
                    </a>
                  </div>
                  <span className="shrink-0 text-[11px] font-medium text-slate-400">
                    {formatDate(student.enrolled_at)}
                  </span>
                </div>

                {student.courses.length > 0 ? (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {student.courses.map((course) => (
                      <Badge key={course.id} to={`/courses/${course.id}`}>
                        {course.title}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2.5 text-xs text-slate-400">No courses yet</p>
                )}

                <div className="mt-3 flex gap-2">
                  <ButtonLink
                    to={`/students/${student.id}/edit`}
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
                    onClick={() => setPendingDelete(student)}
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
                    Student
                  </th>
                  <th scope="col" className="px-5 py-3">
                    Courses
                  </th>
                  <th scope="col" className="px-5 py-3 whitespace-nowrap">
                    Joined
                  </th>
                  <th scope="col" className="px-5 py-3 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((student) => (
                  <tr key={student.id} className="transition hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={student.name} size="sm" />
                        <div className="min-w-0">
                          <Link
                            to={`/students/${student.id}`}
                            className="block font-semibold text-slate-900 hover:text-indigo-700"
                          >
                            {student.name}
                          </Link>
                          <a
                            href={`mailto:${student.email}`}
                            className="block text-xs text-slate-500 hover:text-slate-700"
                          >
                            {student.email}
                          </a>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      {student.courses.length === 0 ? (
                        <span className="text-slate-400">—</span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {student.courses.map((course) => (
                            <Badge key={course.id} to={`/courses/${course.id}`}>
                              {course.title}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs whitespace-nowrap text-slate-500">
                      {formatDate(student.enrolled_at)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-2">
                        <ButtonLink
                          to={`/students/${student.id}/edit`}
                          variant="secondary"
                          size="sm"
                        >
                          Edit
                        </ButtonLink>
                        <Button
                          variant="dangerGhost"
                          size="sm"
                          onClick={() => setPendingDelete(student)}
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
        title="Delete student?"
        description={
          pendingDelete
            ? `Are you sure you want to delete “${pendingDelete.name}” (${pendingDelete.email})?`
            : ''
        }
        confirmLabel="Yes, delete student"
        busyLabel="Deleting…"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  )
}
