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

  const date = new Date(ts)
  const year = date.getFullYear()
  const sameYear = year === new Date(now).getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return sameYear ? `${month}-${d}` : `${year}-${month}-${d}`
}
