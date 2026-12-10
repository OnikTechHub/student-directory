import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'

import { AuthProvider, useAuth } from './auth'
import Layout from './components/Layout'
import { ToastProvider } from './components/Toast'
import CourseDetailPage from './pages/CourseDetailPage'
import CourseFormPage from './pages/CourseFormPage'
import CoursesPage from './pages/CoursesPage'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import RegisterPage from './pages/RegisterPage'
import StudentDetailPage from './pages/StudentDetailPage'
import StudentFormPage from './pages/StudentFormPage'
import StudentsPage from './pages/StudentsPage'

function BootSplash() {
  return (
    <div className="grid min-h-screen place-items-center bg-slate-50 px-6">
      <div className="flex flex-col items-center gap-5 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-600/25">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-7"
            aria-hidden="true"
          >
            <path d="M22 10 12 5 2 10l10 5 10-5Z" />
            <path d="M6 12v4.5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V12" />
          </svg>
        </span>
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-500">
          <span
            className="size-4 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600"
            aria-hidden="true"
          />
          Loading your workspace…
        </div>
      </div>
    </div>
  )
}

/** Blocks the panel until an account is signed in. */
function RequireAuth() {
  const { ready, user } = useAuth()
  const location = useLocation()

  if (!ready) return <BootSplash />
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}

/** Sign-in and sign-up pages are pointless once a session exists. */
function GuestOnly() {
  const { ready, user } = useAuth()
  const location = useLocation()

  if (!ready) return <BootSplash />
  if (user) {
    const target = location.state?.from?.pathname ?? '/'
    return <Navigate to={target} replace />
  }
  return <Outlet />
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Routes>
          <Route element={<GuestOnly />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          <Route element={<RequireAuth />}>
            <Route element={<Layout />}>
              <Route path="/" element={<StudentsPage />} />
              <Route path="/students/new" element={<StudentFormPage />} />
              <Route path="/students/:id" element={<StudentDetailPage />} />
              <Route path="/students/:id/edit" element={<StudentFormPage />} />

              <Route path="/courses" element={<CoursesPage />} />
              <Route path="/courses/new" element={<CourseFormPage />} />
              <Route path="/courses/:id" element={<CourseDetailPage />} />
              <Route path="/courses/:id/edit" element={<CourseFormPage />} />

              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>
        </Routes>
      </ToastProvider>
    </AuthProvider>
  )
}
