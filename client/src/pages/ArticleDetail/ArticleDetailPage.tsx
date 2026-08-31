import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { MarkdownRenderer } from '../../components/Markdown/MarkdownRenderer'
import { deleteArticle, getArticle } from '../../services/article'
import { useAuthStore } from '../../stores/auth.store'
import type { Article } from '../../types/article'
import { formatDate, readingMinutes } from '../../utils/markdown'

// 文章详情：出版物式阅读页（衬线大标题 + 元信息 + 阅读栏宽正文）
// 作者本人可见编辑/删除入口（后端负责最终权限校验）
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
      <div className="mx-auto max-w-[42rem] px-4 py-12 sm:px-6 sm:py-16">
        <div className="h-10 w-3/4 animate-pulse rounded-sm bg-border" />
        <div className="mt-4 h-4 w-1/3 animate-pulse rounded-sm bg-border" />
        <div className="mt-10 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-4 animate-pulse rounded-sm bg-border" />
          ))}
        </div>
      </div>
    )
  }

  if (error || !article) {
    return (
      <div className="mx-auto max-w-[42rem] px-4 py-24 text-center sm:px-6">
        <p className="font-heading text-lg text-text">{error || '文章不存在'}</p>
        <Link to="/" className="mt-4 inline-block text-sm text-muted underline underline-offset-4 hover:text-text">
          返回首页
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[42rem] px-4 py-12 sm:px-6 sm:py-16">
      {/* 元信息：分类 / 标签置于标题上方，小字一行 */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-faint">
        {article.category && (
          <Link
            to={`/?categoryId=${article.category.id}`}
            className="text-muted underline underline-offset-4 hover:text-text"
          >
            {article.category.name}
          </Link>
        )}
        {article.tags.map((tag) => (
          <Link
            key={tag.id}
            to={`/?tag=${encodeURIComponent(tag.name)}`}
            className="text-muted underline underline-offset-4 hover:text-text"
          >
            #{tag.name}
          </Link>
        ))}
      </div>

      <h1 className="mt-3 font-heading text-3xl leading-tight font-bold tracking-tight text-text sm:text-4xl">
        {article.title}
      </h1>

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
        <span className="text-text">{article.author.username}</span>
        <span aria-hidden="true" className="text-faint">·</span>
        <time dateTime={article.createdAt}>{formatDate(article.createdAt)}</time>
        <span aria-hidden="true" className="text-faint">·</span>
        <span>{readingMinutes(article.content)} 分钟阅读</span>
        {article.status === 'DRAFT' && (
          <span className="rounded-sm border border-border px-1.5 py-0.5 text-meta text-muted">
            草稿
          </span>
        )}
      </div>

      {isOwner && (
        <div className="mt-4 flex gap-4">
          <Link
            to={`/articles/${article.id}/edit`}
            className="text-sm text-muted underline underline-offset-4 hover:text-text"
          >
            编辑
          </Link>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="text-sm text-muted underline underline-offset-4 hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
          >
            {deleting ? '删除中...' : '删除'}
          </button>
        </div>
      )}

      {article.coverImage && (
        <img
          src={article.coverImage}
          alt={article.title}
          className="mt-10 w-full rounded-sm border border-border object-cover"
        />
      )}

      <div className="mt-10">
        <MarkdownRenderer content={article.content} />
      </div>

      <div className="mt-16 border-t border-border pt-6">
        <Link to="/" className="text-sm text-muted hover:text-text">
          ← 返回文章列表
        </Link>
      </div>
    </div>
  )
}
