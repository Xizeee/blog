import { useCallback, useEffect, useRef } from 'react'
import { applyFormat, type FormatType } from '../../utils/markdown'
import { Toolbar } from './Toolbar'

interface MarkdownEditorProps {
  value: string
  onChange: (value: string) => void
}

// Markdown 编辑器：受控 textarea + 格式化工具栏与快捷键（复用自笔记项目，简化为受控组件）
export function MarkdownEditor({ value, onChange }: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // 在下一帧恢复光标选区并聚焦（onChange 更新后 DOM 已刷新）
  const restoreSelection = useCallback((start: number, end: number) => {
    requestAnimationFrame(() => {
      const t = textareaRef.current
      if (t) {
        t.selectionStart = start
        t.selectionEnd = end
        t.focus()
      }
    })
  }, [])

  // 应用 Markdown 格式化（快捷键与工具栏按钮共用入口）
  const formatText = useCallback(
    (type: FormatType) => {
      const t = textareaRef.current
      if (!t) return
      const result = applyFormat(type, t.value, t.selectionStart, t.selectionEnd)
      onChange(result.text)
      restoreSelection(result.selectionStart, result.selectionEnd)
    },
    [onChange, restoreSelection],
  )

  // 载入已有内容后聚焦
  useEffect(() => {
    textareaRef.current?.focus()
  }, [])

  // 快捷键：Ctrl/Cmd 组合键触发格式化；Tab 缩进、Shift+Tab 反缩进
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      const mod = e.ctrlKey || e.metaKey

      if (e.key === 'Tab') {
        e.preventDefault()
        const t = e.currentTarget
        const start = t.selectionStart
        if (e.shiftKey) {
          // 反缩进：去除光标所在行行首最多 2 个空格
          const lineStart = t.value.lastIndexOf('\n', start - 1) + 1
          const head = t.value.slice(lineStart, lineStart + 2)
          const removeLen = head.startsWith('  ') ? 2 : head.startsWith(' ') ? 1 : 0
          if (removeLen > 0) {
            onChange(t.value.slice(0, lineStart) + t.value.slice(lineStart + removeLen))
            restoreSelection(
              Math.max(lineStart, start - removeLen),
              Math.max(lineStart, start - removeLen),
            )
          }
        } else {
          // 缩进：光标处插入两个空格
          const indent = '  '
          const end = t.selectionEnd
          onChange(t.value.slice(0, start) + indent + t.value.slice(end))
          restoreSelection(start + indent.length, start + indent.length)
        }
        return
      }

      if (!mod) return

      const key = e.key.toLowerCase()
      let type: FormatType | null = null
      if (key === 'b') type = 'bold'
      else if (key === 'i') type = 'italic'
      else if (key === 'k' && !e.shiftKey) type = 'code'
      else if (key === 'k' && e.shiftKey) type = 'codeblock'
      else if (key === '1') type = 'h1'
      else if (key === '2') type = 'h2'
      else if (key === '3') type = 'h3'
      else if (key === 'l') type = 'link'
      else if (key === 'q' && e.shiftKey) type = 'quote'
      else if (key === 'u' && e.shiftKey) type = 'ul'
      else if (key === 'o' && e.shiftKey) type = 'ol'

      if (type) {
        e.preventDefault()
        formatText(type)
      }
    },
    [formatText, onChange, restoreSelection],
  )

  return (
    <div className="flex h-full flex-col rounded-md border border-gray-300">
      <Toolbar onFormat={formatText} />
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        spellCheck={false}
        placeholder={'在此输入 Markdown 内容...\n支持标题、列表、引用、代码块、表格等 GFM 语法'}
        className="min-h-[20rem] flex-1 resize-y rounded-b-md bg-white p-4 font-mono text-sm leading-6 text-gray-800 outline-none placeholder:text-gray-300"
        aria-label="Markdown 编辑器"
      />
    </div>
  )
}
