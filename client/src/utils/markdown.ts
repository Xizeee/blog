// Markdown 格式化工具（formatTime 供列表/详情页使用；编辑器已迁移至 Tiptap WYSIWYG）

export type FormatType =
  | 'bold'
  | 'italic'
  | 'strike'
  | 'code'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'quote'
  | 'ul'
  | 'ol'
  | 'link'
  | 'image'
  | 'codeblock'
  | 'table'

// 友好时间显示
export function formatTime(iso: string): string {
  const ts = new Date(iso).getTime()
  const now = Date.now()
  const diff = now - ts
  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour

  if (diff < minute) return '刚刚'
  if (diff < hour) return `${Math.floor(diff / minute)} 分钟前`
  if (diff < day) return `${Math.floor(diff / hour)} 小时前`
  if (diff < 7 * day) return `${Math.floor(diff / day)} 天前`

  return formatDate(iso)
}

// 绝对日期（编辑出版物风格，用于文章列表/详情元信息）
export function formatDate(iso: string): string {
  const date = new Date(iso)
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日`
}

// 阅读时长估算：中文约 400 字/分钟
export function readingMinutes(content: string): number {
  return Math.max(1, Math.ceil(content.length / 400))
}
