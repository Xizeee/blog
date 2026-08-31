import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../stores/auth.store'

export function AccountPage() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)

  function handleLogout() {
    logout()
    navigate('/', { replace: true })
  }

  return (
    <div className="mx-auto flex max-w-sm flex-col justify-center px-4 py-16 sm:py-24">
      <div className="w-full">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-text">我的账户</h1>

        {user && (
          <dl className="mt-8 space-y-4 border-t border-border pt-6 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">用户名</dt>
              <dd className="text-text">{user.username}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">角色</dt>
              <dd className="text-text">{user.role}</dd>
            </div>
          </dl>
        )}

        <button
          type="button"
          onClick={handleLogout}
          className="mt-8 w-full rounded-sm border border-border py-2 text-sm text-muted hover:border-text hover:text-text"
        >
          退出登录
        </button>
      </div>
    </div>
  )
}
