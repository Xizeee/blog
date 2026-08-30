import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Pagination } from '../../components/Article/Pagination'
import { deleteArticle, getMyArticles } from '../../services/article'
import type { ArticleListData } from '../../types/article'
import { formatTime } from '../../utils/markdown'

const PAGE_SIZE = 10

// 我的文章：当前用户全部文章（含草稿）+ 编辑 / 删除管理
export function MyArticlesPage() {
  const navigate = useNavigate()

  const [data, setData] = useState<ArticleListData | null>(null)
  const [page, setPage] = useState(1)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    setError('')

    getMyArticles({ page, pageSize: PAGE_SIZE })
      .then((result) => {
        if (!cancelled) setData(result)
      })
      .catch(() => {
        if (!cancelled) setError('加载失败，请稍后重试')
      })

    return () => {
      cancelled = true
    }
  }, [page])

  async function handleDelete(id: number, title: string) {
    if (deletingId !== null) return
    if (!window.confirm(`确定删除「${title}」吗？此操作不可恢复。`)) return

    setDeletingId(id)
    try {
      await deleteArticle(id)
      // 刷新当前页数据
      const result = await getMyArticles({ page, pageSize: PAGE_SIZE })
      setData(result)
    } catch {
      setError('删除失败，请稍后重试')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">我的文章</h1>
        <Link
          to="/write"
          className="rounded-md bg-gray-900 px-4 py-2 text-sm text-white hover:bg-gray-700"
        >
          写文章
        </Link>
      </div>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      {!error && !data && <p className="py-20 text-center text-sm text-gray-400">加载中...</p>}

      {data && data.items.length === 0 && (
        <div className="py-20 text-center">
          <p className="text-sm text-gray-400">还没有写过文章</p>
          <Link to="/write" className="mt-4 inline-block text-sm text-gray-900 underline">
            写第一篇文章
          </Link>
        </div>
      )}

      {data && data.items.length > 0 && (
        <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
          {data.items.map((article) => (
            <li key={article.id} className="flex items-center gap-4 p-4">
              <div className="min-w-0 flex-1">
                <Link
                  to={`/articles/${article.id}`}
                  className="block truncate font-medium text-gray-900 hover:underline"
                >
                  {article.title}
                </Link>
                <div className="mt-1 flex items-center gap-2 text-xs text-gray-400">
                  {article.status === 'DRAFT' ? (
                    <span className="rounded bg-yellow-100 px-1.5 py-0.5 text-yellow-700">草稿</span>
                  ) : (
                    <span className="rounded bg-green-100 px-1.5 py-0.5 text-green-700">已发布</span>
                  )}
                  <span>{formatTime(article.updatedAt)}</span>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Link
                  to={`/articles/${article.id}/edit`}
                  className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100"
                >
                  编辑
                </Link>
                <button
                  type="button"
                  onClick={() => handleDelete(article.id, article.title)}
                  disabled={deletingId === article.id}
                  className="rounded-md border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {deletingId === article.id ? '删除中...' : '删除'}
                </button>
              </div>
            </li>
          ))}
        </ul>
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

      <div className="mt-8">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="text-sm text-gray-500 underline"
        >
          返回
        </button>
      </div>
    </main>
  )
}
