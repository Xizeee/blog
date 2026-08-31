import { useState } from 'react'
import { Link, useLocation, useNavigate, Navigate } from 'react-router-dom'
import * as authService from '../../services/auth'
import { useAuthStore } from '../../stores/auth.store'

interface LocationState {
  from?: string
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const setAuth = useAuthStore((s) => s.setAuth)

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!username.trim() || !password) {
      setError('请输入用户名和密码')
      return
    }

    setLoading(true)
    try {
      const result = await authService.login({ username: username.trim(), password })
      setAuth(result)
      const from = (location.state as LocationState | null)?.from
      navigate(from ?? '/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? '用户名或密码错误' : '登录失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-sm flex-col justify-center px-4 py-16 sm:py-24">
      <div className="w-full">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-text">登录</h1>
        <p className="mt-2 text-sm text-muted">继续写作与阅读</p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
          <div>
            <label htmlFor="username" className="mb-1.5 block text-meta font-medium tracking-wide text-muted">
              用户名 / 邮箱
            </label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-sm border border-border bg-background px-3 py-2 text-sm text-text placeholder:text-faint focus:border-text focus:outline-none"
              placeholder="用户名或邮箱"
              autoComplete="username"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-meta font-medium tracking-wide text-muted">
              密码
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-sm border border-border bg-background px-3 py-2 text-sm text-text placeholder:text-faint focus:border-text focus:outline-none"
              placeholder="密码"
              autoComplete="current-password"
            />
          </div>

          {error && <p className="text-sm text-accent">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-sm bg-text py-2 text-sm text-background hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? '登录中...' : '登录'}
          </button>
        </form>

        <p className="mt-6 text-sm text-muted">
          没有账号？
          <Link to="/register" className="ml-1 text-text underline underline-offset-4">
            立即注册
          </Link>
        </p>
      </div>
    </div>
  )
}
