import { Link } from 'react-router-dom'
import type { Article } from '../../types/article'
import { formatTime } from '../../utils/markdown'

interface ArticleCardProps {
  article: Article
}

// 文章列表卡片：标题 + 摘要 + 作者 + 时间（详情入口）
export function ArticleCard({ article }: ArticleCardProps) {
  return (
    <article className="rounded-lg border border-gray-200 bg-white p-5 transition hover:shadow-md">
      <Link to={`/articles/${article.id}`} className="block">
        <h2 className="text-lg font-semibold text-gray-900 hover:underline">
          {article.title}
        </h2>
        {article.summary && (
          <p className="mt-2 line-clamp-2 text-sm text-gray-500">{article.summary}</p>
        )}
        <div className="mt-3 flex items-center gap-2 text-xs text-gray-400">
          <span className="text-gray-600">{article.author.username}</span>
          <span>·</span>
          <span>{formatTime(article.createdAt)}</span>
        </div>
      </Link>
    </article>
  )
}
