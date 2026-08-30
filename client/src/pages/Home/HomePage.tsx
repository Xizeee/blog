import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArticleCard } from '../../components/Article/ArticleCard'
import { Pagination } from '../../components/Article/Pagination'
import { getArticles } from '../../services/article'
import { useAuthStore } from '../../stores/auth.store'
import type { ArticleListData } from '../../types/article'

const PAGE_SIZE = 10

// 首页：公开文章列表（已发布）+ 分页
export function HomePage() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const [data, setData] = useState<ArticleListData | null>(null)
  const [page, setPage] = useState(1)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setError('')

    getArticles({ page, pageSize: PAGE_SIZE })
      .then((result) => {
        if (!cancelled) setData(result)
      })
      .catch(() => {
        if (!cancelled) setError('加载文章失败，请稍后重试')
      })

    return () => {
      cancelled = true
    }
  }, [page])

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
                <Link to="/write" className="rounded-md bg-gray-900 px-3 py-1.5 text-white hover:bg-gray-700">
                  写文章
                </Link>
                <Link to="/my/articles" className="text-gray-700 hover:text-gray-900">
                  我的文章
                </Link>
                <Link to="/account" className="text-gray-700 hover:text-gray-900">
                  我的账户
                </Link>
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

      <main className="mx-auto max-w-4xl px-4 py-8">
        {error && <p className="text-center text-sm text-red-600">{error}</p>}

        {!error && !data && (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-lg border border-gray-200 bg-white" />
            ))}
          </div>
        )}

        {data && data.items.length === 0 && (
          <p className="py-20 text-center text-sm text-gray-400">还没有文章，快来写第一篇吧</p>
        )}

        {data && data.items.length > 0 && (
          <div className="space-y-4">
            {data.items.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        )}

        {data && (
          <div className="mt-8">
            <Pagination
              page={data.pagination.page}
              totalPages={data.pagination.totalPages}
              onChange={setPage}
            />
          </div>
        )}
      </main>
    </div>
  )
}
