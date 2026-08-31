/*
 * @Author: Cqs 18897653566@163.com
 * @Date: 2026-08-30 17:24:26
 * @LastEditors: Cqs 18897653566@163.com
 * @LastEditTime: 2026-08-31 12:55:01
 * @Description: 
 * Copyright (c) 2026 by 18897653566@163.com All Rights Reserved. 
 */
import { useCallback } from 'react'
import type { FormatType } from '../../utils/markdown'

interface ToolbarProps {
  onFormat: (type: FormatType) => void
}

interface FormatButton {
  type: FormatType
  label: string
  title: string
  className?: string
}

// 格式按钮配置（label + title 含快捷键提示）
const FORMAT_BUTTONS: FormatButton[] = [
  { type: 'bold', label: 'B', title: '加粗 (Ctrl+B)', className: 'font-bold' },
  { type: 'italic', label: 'I', title: '斜体 (Ctrl+I)', className: 'italic' },
  { type: 'strike', label: 'S', title: '删除线 (Ctrl+Shift+X)', className: 'line-through' },
  { type: 'code', label: 'Code', title: '行内代码 (Ctrl+K)' },
  { type: 'h1', label: 'H1', title: '一级标题 (Ctrl+1)' },
  { type: 'h2', label: 'H2', title: '二级标题 (Ctrl+2)' },
  { type: 'h3', label: 'H3', title: '三级标题 (Ctrl+3)' },
  { type: 'quote', label: '\u201C', title: '引用 (Ctrl+Shift+Q)' },
  { type: 'ul', label: '\u2022', title: '无序列表 (Ctrl+Shift+U)' },
  { type: 'ol', label: '1.', title: '有序列表 (Ctrl+Shift+O)' },
  { type: 'link', label: '链接', title: '链接 (Ctrl+L)' },
  { type: 'image', label: '图片', title: '图片' },
  { type: 'codeblock', label: '```', title: '代码块 (Ctrl+Shift+K)', className: 'font-mono' },
  { type: 'table', label: '表格', title: '插入表格' },
]

// 编辑器工具栏：格式按钮（复用自笔记项目，去掉笔记特有功能）
export function Toolbar({ onFormat }: ToolbarProps) {
  const handleClick = useCallback(
    (type: FormatType) => () => onFormat(type),
    [onFormat],
  )

  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b border-gray-200 bg-gray-50 px-2 py-1">
      {FORMAT_BUTTONS.map((btn) => (
        <button
          key={btn.type}
          type="button"
          onClick={handleClick(btn.type)}
          title={btn.title}
          className={`min-w-[1.5rem] rounded px-1.5 py-1 text-xs text-gray-600 transition hover:bg-gray-200 hover:text-gray-900 ${btn.className ?? ''}`}
        >
          {btn.label}
        </button>
      ))}
    </div>
  )
}
