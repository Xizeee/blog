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
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-text">我的文章</h1>
        <Link
          to="/write"
          className="rounded-sm bg-text px-4 py-2 text-sm text-background hover:opacity-80"
        >
          写文章
        </Link>
      </div>

      {error && <p className="mb-4 text-sm text-accent">{error}</p>}

      {!error && !data && <p className="py-20 text-center text-sm text-faint">加载中...</p>}

      {data && data.items.length === 0 && (
        <div className="border-t border-border py-24 text-center">
          <p className="font-heading text-lg text-text">还没有写过文章</p>
          <Link
            to="/write"
            className="mt-3 inline-block text-sm text-muted underline underline-offset-4 hover:text-text"
          >
            写第一篇文章
          </Link>
        </div>
      )}

      {data && data.items.length > 0 && (
        <ul className="divide-y divide-border border-t border-border">
          {data.items.map((article) => (
            <li key={article.id} className="flex items-center gap-4 py-5">
              <div className="min-w-0 flex-1">
                <Link
                  to={`/articles/${article.id}`}
                  className="block truncate font-heading font-semibold text-text hover:underline"
                >
                  {article.title}
                </Link>
                <div className="mt-1 flex items-center gap-2 text-meta text-faint">
                  {article.status === 'DRAFT' ? (
                    <span className="rounded-sm border border-border px-1.5 py-0.5 text-muted">草稿</span>
                  ) : (
                    <span>已发布</span>
                  )}
                  <span>{formatTime(article.updatedAt)}</span>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Link
                  to={`/articles/${article.id}/edit`}
                  className="rounded-sm border border-border px-3 py-1.5 text-sm text-muted hover:border-text hover:text-text"
                >
                  编辑
                </Link>
                <button
                  type="button"
                  onClick={() => handleDelete(article.id, article.title)}
                  disabled={deletingId === article.id}
                  className="rounded-sm border border-border px-3 py-1.5 text-sm text-muted hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {deletingId === article.id ? '删除中...' : '删除'}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {data && (
        <div className="mt-10">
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
          className="text-sm text-muted hover:text-text"
        >
          ← 返回
        </button>
      </div>
    </div>
  )
}
