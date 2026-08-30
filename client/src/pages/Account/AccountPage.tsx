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
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm rounded-lg bg-white p-8 shadow-sm">
        <h1 className="text-center text-2xl font-bold text-gray-900">我的账户</h1>

        {user && (
          <dl className="mt-8 space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-500">用户名</dt>
              <dd className="text-gray-900">{user.username}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">角色</dt>
              <dd className="text-gray-900">{user.role}</dd>
            </div>
          </dl>
        )}

        <button
          type="button"
          onClick={handleLogout}
          className="mt-8 w-full rounded-md border border-gray-300 py-2 text-sm text-gray-700 hover:bg-gray-100"
        >
          退出登录
        </button>
      </div>
    </main>
  )
}
