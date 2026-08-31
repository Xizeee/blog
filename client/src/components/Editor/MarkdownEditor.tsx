import { useCallback, useEffect } from 'react'
import { Editor, Extension } from '@tiptap/core'
import { EditorContent, useEditor } from '@tiptap/react'
import { Markdown } from '@tiptap/markdown'
import { StarterKit } from '@tiptap/starter-kit'
import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight'
import { Image } from '@tiptap/extension-image'
import { Placeholder } from '@tiptap/extension-placeholder'
import { Table } from '@tiptap/extension-table'
import { TableRow } from '@tiptap/extension-table-row'
import { TableCell } from '@tiptap/extension-table-cell'
import { TableHeader } from '@tiptap/extension-table-header'
import { common, createLowlight } from 'lowlight'
import type { FormatType } from '../../utils/markdown'
import { Toolbar } from './Toolbar'

interface MarkdownEditorProps {
  value: string
  onChange: (value: string) => void
}

const lowlight = createLowlight(common)

// 兼容旧编辑器的快捷键：Ctrl+1/2/3 标题、Ctrl+K 行内代码、Ctrl+L 链接等
// （Tiptap 默认是 Mod-Alt-1/Mod-k 等，这里按原习惯覆盖）
const LegacyShortcuts = Extension.create({
  name: 'legacyShortcuts',
  addKeyboardShortcuts() {
    return {
      'Mod-1': () => this.editor.commands.toggleHeading({ level: 1 }),
      'Mod-2': () => this.editor.commands.toggleHeading({ level: 2 }),
      'Mod-3': () => this.editor.commands.toggleHeading({ level: 3 }),
      'Mod-k': () => this.editor.commands.toggleCode(),
      'Mod-l': () => this.editor.commands.toggleLinkPrompt(this.editor),
      'Mod-Shift-k': () => this.editor.commands.toggleCodeBlock(),
      'Mod-Shift-q': () => this.editor.commands.toggleBlockquote(),
      'Mod-Shift-u': () => this.editor.commands.toggleBulletList(),
      'Mod-Shift-o': () => this.editor.commands.toggleOrderedList(),
      'Mod-Shift-x': () => this.editor.commands.toggleStrike(),
      // 列表内 Tab 保留默认嵌套行为；普通段落插入两个空格
      Tab: () => {
        if (this.editor.isActive('listItem')) return false
        return this.editor.commands.insertContent('  ')
      },
    }
  },
})

// 链接插入命令（工具栏与 Ctrl+L 共用）：选中文字就地设置链接，无选中插入占位链接
declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    toggleLinkPrompt: {
      toggleLinkPrompt: (editor: Editor) => ReturnType
    }
  }
}

const LinkPrompt = Extension.create({
  name: 'linkPrompt',
  addCommands() {
    return {
      toggleLinkPrompt:
        (editor: Editor) =>
        ({ chain }) => {
          const { empty } = editor.state.selection
          const url = window.prompt('链接地址', 'https://')
          if (url === null) return true
          if (!url.trim()) {
            return chain().focus().unsetLink().run()
          }
          if (empty) {
            return chain()
              .focus()
              .insertContent({
                type: 'text',
                text: '链接文本',
                marks: [{ type: 'link', attrs: { href: url.trim() } }],
              })
              .run()
          }
          return chain().focus().toggleLink({ href: url.trim() }).run()
        },
    }
  },
})

// 工具栏格式命令映射
function runFormat(editor: Editor, type: FormatType): void {
  const chain = editor.chain().focus()
  switch (type) {
    case 'bold':
      chain.toggleBold().run()
      break
    case 'italic':
      chain.toggleItalic().run()
      break
    case 'strike':
      chain.toggleStrike().run()
      break
    case 'code':
      chain.toggleCode().run()
      break
    case 'h1':
      chain.toggleHeading({ level: 1 }).run()
      break
    case 'h2':
      chain.toggleHeading({ level: 2 }).run()
      break
    case 'h3':
      chain.toggleHeading({ level: 3 }).run()
      break
    case 'quote':
      chain.toggleBlockquote().run()
      break
    case 'ul':
      chain.toggleBulletList().run()
      break
    case 'ol':
      chain.toggleOrderedList().run()
      break
    case 'link':
      editor.commands.toggleLinkPrompt(editor)
      break
    case 'image': {
      const url = window.prompt('图片地址（可用上传功能获取 URL）', 'https://')
      if (url && url.trim()) {
        chain.setImage({ src: url.trim() }).run()
      }
      break
    }
    case 'codeblock':
      chain.toggleCodeBlock().run()
      break
    case 'table':
      chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
      break
  }
}

// Markdown 所见即所得编辑器（Tiptap + @tiptap/markdown）
// 内容以 Markdown 存取：value 解析为富文本编辑，编辑变化序列化回 Markdown
export function MarkdownEditor({ value, onChange }: MarkdownEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        // 用 lowlight 版代码块替换默认实现，获得与详情页一致的代码高亮
        codeBlock: false,
      }),
      CodeBlockLowlight.configure({ lowlight }),
      Markdown,
      LinkPrompt,
      LegacyShortcuts,
      Image.configure({ inline: false }),
      Table,
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({ placeholder: '开始写作吧，支持标题、粗体、列表、引用、代码块、表格…' }),
    ],
    content: value,
    contentType: 'markdown',
    onUpdate: ({ editor: current }) => {
      onChange(current.getMarkdown())
    },
  })

  // 外部 value 变化时回填（编辑已有文章异步加载；onChange 回流时值相同自动跳过）
  useEffect(() => {
    if (!editor) return
    if (value !== editor.getMarkdown()) {
      editor.commands.setContent(value, { contentType: 'markdown', emitUpdate: false })
    }
  }, [value, editor])

  const handleFormat = useCallback(
    (type: FormatType) => {
      if (editor) runFormat(editor, type)
    },
    [editor],
  )

  return (
    <div className="flex h-full flex-col rounded-md border border-gray-300">
      <Toolbar onFormat={handleFormat} />
      <EditorContent
        editor={editor}
        className="tiptap-editor prose prose-gray max-w-none min-h-[20rem] flex-1 overflow-x-auto bg-white px-4 py-3 text-sm leading-6 text-gray-800 focus-within:border-gray-900"
        aria-label="Markdown 编辑器"
      />
    </div>
  )
}
