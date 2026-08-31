import { Link } from 'react-router-dom'
import type { Article } from '../../types/article'
import { formatDate, readingMinutes } from '../../utils/markdown'

interface ArticleCardProps {
  article: Article
  // 列表内序号（编辑出版物风格的条目编号）
  index: number
}

// 文章列表条目：编号 + 衬线标题 + 摘要 + 元信息一行，hairline 分隔
// 交互反馈仅标题 hover 下划线，整条无卡片、无阴影
export function ArticleCard({ article, index }: ArticleCardProps) {
  const number = String(index).padStart(2, '0')

  return (
    <article className="border-b border-border py-8">
      <div className="flex items-baseline gap-3">
        <span
          aria-hidden="true"
          className="shrink-0 font-mono text-meta text-faint tabular-nums"
        >
          {number}
        </span>
        <h2 className="font-heading text-xl leading-snug font-semibold tracking-tight text-text sm:text-2xl">
          <Link to={`/articles/${article.id}`} className="hover:underline">
            {article.title}
          </Link>
        </h2>
      </div>

      {article.summary && (
        <p className="mt-2 line-clamp-2 pl-0 text-sm leading-relaxed text-muted sm:pl-9">
          {article.summary}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-faint sm:pl-9">
        {article.category && <span>{article.category.name}</span>}
        {article.tags.slice(0, 3).map((tag) => (
          <span key={tag.id}>#{tag.name}</span>
        ))}
        <span aria-hidden="true">·</span>
        <span>{article.author.username}</span>
        <span>{formatDate(article.createdAt)}</span>
        <span aria-hidden="true">·</span>
        <span>{readingMinutes(article.content)} 分钟阅读</span>
      </div>
    </article>
  )
}
