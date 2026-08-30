import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { MarkdownRenderer } from '../../components/Markdown/MarkdownRenderer'
import { deleteArticle, getArticle } from '../../services/article'
import { useAuthStore } from '../../stores/auth.store'
import type { Article } from '../../types/article'
import { formatTime } from '../../utils/markdown'

// 文章详情：Markdown 原文渲染 + 作者本人可见编辑/删除入口（后端负责最终权限校验）
export function ArticleDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)

  const [article, setArticle] = useState<Article | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')

    getArticle(Number(id))
      .then((data) => {
        if (!cancelled) setArticle(data)
      })
      .catch(() => {
        if (!cancelled) setError('文章不存在或暂不可见')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id])

  async function handleDelete() {
    if (!article || deleting) return
    if (!window.confirm(`确定删除「${article.title}」吗？此操作不可恢复。`)) return

    setDeleting(true)
    try {
      await deleteArticle(article.id)
      navigate('/', { replace: true })
    } catch {
      setError('删除失败，请稍后重试')
      setDeleting(false)
    }
  }

  const isOwner = article && user && article.authorId === user.id

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">
        <div className="h-10 w-2/3 animate-pulse rounded bg-gray-200" />
        <div className="mt-4 h-4 w-1/3 animate-pulse rounded bg-gray-200" />
        <div className="mt-8 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-4 animate-pulse rounded bg-gray-200" />
          ))}
        </div>
      </main>
    )
  }

  if (error || !article) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-20 text-center">
        <p className="text-sm text-red-600">{error || '文章不存在'}</p>
        <Link to="/" className="mt-4 inline-block text-sm text-gray-700 underline">
          返回首页
        </Link>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      {article.coverImage && (
        <img
          src={article.coverImage}
          alt={article.title}
          className="mb-6 h-64 w-full rounded-lg object-cover"
        />
      )}

      <h1 className="text-3xl font-bold text-gray-900">{article.title}</h1>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-gray-400">
        <span className="text-gray-600">{article.author.username}</span>
        <span>·</span>
        <span>{formatTime(article.createdAt)}</span>
        {article.status === 'DRAFT' && (
          <span className="rounded bg-yellow-100 px-2 py-0.5 text-xs text-yellow-700">草稿</span>
        )}
      </div>

      {(article.category || article.tags.length > 0) && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {article.category && (
            <Link
              to={`/?categoryId=${article.category.id}`}
              className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600 hover:bg-gray-200"
            >
              {article.category.name}
            </Link>
          )}
          {article.tags.map((tag) => (
            <Link
              key={tag.id}
              to={`/?tag=${encodeURIComponent(tag.name)}`}
              className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600 hover:bg-gray-200"
            >
              #{tag.name}
            </Link>
          ))}
        </div>
      )}

      {isOwner && (
        <div className="mt-4 flex gap-3">
          <Link
            to={`/articles/${article.id}/edit`}
            className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100"
          >
            编辑
          </Link>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="rounded-md border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {deleting ? '删除中...' : '删除'}
          </button>
        </div>
      )}

      <div className="mt-8">
        <MarkdownRenderer content={article.content} />
      </div>

      <div className="mt-12 border-t border-gray-200 pt-6">
        <Link to="/" className="text-sm text-gray-700 underline">
          ← 返回文章列表
        </Link>
      </div>
    </main>
  )
}
