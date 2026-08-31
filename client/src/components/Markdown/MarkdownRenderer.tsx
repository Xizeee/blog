import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'

interface MarkdownRendererProps {
  content: string
}

// Markdown 渲染：数据库保存原文，渲染交给 react-markdown（不做任何 dangerouslySetInnerHTML）
// article-prose 与编辑器共用同一套样式 token，保证所见即所得一致
export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <div className="article-prose prose prose-gray max-w-none prose-headings:font-semibold prose-headings:tracking-tight">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          // 防止相对链接跳转破坏 SPA 路由
          a: ({ children, href }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
          img: ({ src, alt }) => (
            <img src={src} alt={alt ?? ''} className="rounded-sm border border-border" />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
