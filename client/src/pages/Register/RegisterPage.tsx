import { useState } from 'react'
import { Link, useNavigate, Navigate } from 'react-router-dom'
import * as authService from '../../services/auth'
import { useAuthStore } from '../../stores/auth.store'

// PRD 5.1：密码最低 8 位
const MIN_PASSWORD_LENGTH = 8

export function RegisterPage() {
  const navigate = useNavigate()
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  function validate(): string {
    if (username.trim().length < 2) return '用户名至少 2 个字符'
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return '邮箱格式不正确'
    if (password.length < MIN_PASSWORD_LENGTH) return `密码至少 ${MIN_PASSWORD_LENGTH} 位`
    if (password !== confirmPassword) return '两次输入的密码不一致'
    return ''
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    const message = validate()
    if (message) {
      setError(message)
      return
    }

    setLoading(true)
    try {
      await authService.register({
        username: username.trim(),
        email: email.trim() || undefined,
        password,
      })
      // PRD 5.1.4：注册成功跳转登录页，第一版本不自动登录
      navigate('/login', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? '用户名或邮箱已被使用' : '注册失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-sm flex-col justify-center px-4 py-16 sm:py-24">
      <div className="w-full">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-text">注册</h1>
        <p className="mt-2 text-sm text-muted">创建账号，开始发布文章</p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
          <div>
            <label htmlFor="username" className="mb-1.5 block text-meta font-medium tracking-wide text-muted">
              用户名
            </label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-sm border border-border bg-background px-3 py-2 text-sm text-text placeholder:text-faint focus:border-text focus:outline-none"
              placeholder="用户名"
              autoComplete="username"
            />
          </div>

          <div>
            <label htmlFor="email" className="mb-1.5 block text-meta font-medium tracking-wide text-muted">
              邮箱（选填）
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-sm border border-border bg-background px-3 py-2 text-sm text-text placeholder:text-faint focus:border-text focus:outline-none"
              placeholder="email@example.com"
              autoComplete="email"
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
              placeholder="至少 8 位"
              autoComplete="new-password"
            />
          </div>

          <div>
            <label htmlFor="confirmPassword" className="mb-1.5 block text-meta font-medium tracking-wide text-muted">
              确认密码
            </label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-sm border border-border bg-background px-3 py-2 text-sm text-text placeholder:text-faint focus:border-text focus:outline-none"
              placeholder="再次输入密码"
              autoComplete="new-password"
            />
          </div>

          {error && <p className="text-sm text-accent">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-sm bg-text py-2 text-sm text-background hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? '注册中...' : '注册'}
          </button>
        </form>

        <p className="mt-6 text-sm text-muted">
          已有账号？
          <Link to="/login" className="ml-1 text-text underline underline-offset-4">
            立即登录
          </Link>
        </p>
      </div>
    </div>
  )
}
