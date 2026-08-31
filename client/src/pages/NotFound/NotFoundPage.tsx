import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <p className="font-mono text-meta text-faint">404</p>
      <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight text-text">
        页面不存在
      </h1>
      <Link
        to="/"
        className="mt-6 text-sm text-muted underline underline-offset-4 hover:text-text"
      >
        返回首页
      </Link>
    </div>
  )
}
