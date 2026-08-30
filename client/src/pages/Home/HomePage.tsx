import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../stores/auth.store'

export function HomePage() {
  const navigate = useNavigate()
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)

  function handleLogout() {
    logout()
    navigate('/', { replace: true })
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <Link to="/" className="text-lg font-bold text-gray-900">
            个人博客
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            {isAuthenticated ? (
              <>
                <span className="text-gray-500">{user?.username}</span>
                <Link to="/account" className="text-gray-700 hover:text-gray-900">
                  我的账户
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-gray-700 hover:text-gray-900"
                >
                  退出登录
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-gray-700 hover:text-gray-900">
                  登录
                </Link>
                <Link to="/register" className="text-gray-700 hover:text-gray-900">
                  注册
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto flex max-w-4xl flex-col items-center px-4 py-24 text-center">
        <h1 className="text-3xl font-bold text-gray-900">分享技术、学习与思考</h1>
        <p className="mt-2 text-gray-500">认证模块已完成，文章功能开发中</p>
      </main>
    </div>
  )
}
