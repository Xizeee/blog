import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../stores/auth.store'

// 顶栏导航：极简文字链接，当前页下划线；移动端自动换行（不压缩 Desktop 布局）
function NavLink({ to, children }: { to: string; children: string }) {
  const { pathname } = useLocation()
  const active = pathname === to
  return (
    <Link
      to={to}
      className={
        active
          ? 'text-sm text-text underline decoration-accent decoration-2 underline-offset-4'
          : 'text-sm text-muted hover:text-text'
      }
    >
      {children}
    </Link>
  )
}

// 全局布局：Header（hairline 底边）+ 内容 + 简短页脚
export function Layout() {
  const navigate = useNavigate()
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)

  function handleLogout() {
    logout()
    navigate('/', { replace: true })
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border">
        <div className="mx-auto max-w-3xl px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <Link
              to="/"
              className="font-heading text-lg font-semibold tracking-wide text-text"
            >
              个人博客<span className="text-accent">.</span>
            </Link>
            <nav className="flex flex-wrap items-center gap-x-5 gap-y-1">
              <NavLink to="/">首页</NavLink>
              <Link
                to="/#taxonomy"
                className="text-sm text-muted hover:text-text"
              >
                分类
              </Link>
              <Link
                to="/#taxonomy"
                className="text-sm text-muted hover:text-text"
              >
                标签
              </Link>
              {isAuthenticated ? (
                <>
                  <NavLink to="/write">写文章</NavLink>
                  <NavLink to="/my/articles">我的文章</NavLink>
                  <NavLink to="/account">{user?.username ?? '账户'}</NavLink>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="text-sm text-faint hover:text-text"
                  >
                    退出
                  </button>
                </>
              ) : (
                <>
                  <NavLink to="/login">登录</NavLink>
                  <NavLink to="/register">注册</NavLink>
                </>
              )}
            </nav>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto max-w-3xl px-4 py-6 text-meta text-faint sm:px-6">
          © {new Date().getFullYear()} 个人博客 · 写作与记录
        </div>
      </footer>
    </div>
  )
}
