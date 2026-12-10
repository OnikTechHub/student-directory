import { ButtonLink } from '../components/ui'

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md py-12 text-center">
      <p className="text-6xl font-black tracking-tight text-slate-200">404</p>
      <h1 className="mt-3 text-xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-1 text-sm text-slate-500">
        The page you were looking for does not exist or has moved.
      </p>
      <ButtonLink to="/" className="mt-6">
        Back to students
      </ButtonLink>
    </div>
  )
}
