import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { MarkdownEditor } from '../../components/Editor/MarkdownEditor'
import { createArticle, getArticle, updateArticle } from '../../services/article'
import { getApiErrorMessage } from '../../services/article'
import { getCategories } from '../../services/taxonomy'
import { useAuthStore } from '../../stores/auth.store'
import type { ArticleStatus, CategoryWithCount } from '../../types/article'

const MAX_TAGS = 10
const MAX_TAG_NAME_LENGTH = 50

// 写文章 / 编辑文章共用页面：有 id 参数时为编辑模式（仅作者本人，后端负责校验）
// 状态由提交按钮决定（发布 / 存为草稿），编辑时可在两种状态间切换
export function ArticleEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)

  const isEdit = Boolean(id)

  const [title, setTitle] = useState('')
  const [summary, setSummary] = useState('')
  const [coverImage, setCoverImage] = useState('')
  const [content, setContent] = useState('')
  const [categories, setCategories] = useState<CategoryWithCount[]>([])
  const [categoryId, setCategoryId] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [loading, setLoading] = useState(isEdit)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getCategories()
      .then((data) => {
        if (!cancelled) setCategories(data)
      })
      .catch(() => {
        // 分类加载失败不阻塞写作，提交时后端仍会校验
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!id) return
    let cancelled = false

    getArticle(Number(id))
      .then((article) => {
        if (cancelled) return
        // 编辑入口仅作者本人可见；直接访问他人文章时后端会拒绝保存
        if (!user || article.authorId !== user.id) {
          setError('只能编辑自己的文章')
          return
        }
        setTitle(article.title)
        setSummary(article.summary ?? '')
        setCoverImage(article.coverImage ?? '')
        setContent(article.content)
        setCategoryId(article.category ? String(article.category.id) : '')
        setTags(article.tags.map((t) => t.name))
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
  }, [id, user])

  function validate(): string {
    if (!title.trim()) return '标题不能为空'
    if (title.trim().length > 200) return '标题最多 200 字'
    if (!content.trim()) return '内容不能为空'
    if (summary.length > 500) return '摘要最多 500 字'
    if (coverImage && !/^https?:\/\//.test(coverImage)) return '封面图必须是合法 URL'
    if (tags.length > MAX_TAGS) return `最多 ${MAX_TAGS} 个标签`
    if (tags.some((tag) => tag.length > MAX_TAG_NAME_LENGTH))
      return `标签名最多 ${MAX_TAG_NAME_LENGTH} 字`
    return ''
  }

  function addTag(raw: string): void {
    const name = raw.trim().replace(/,+$/, '')
    if (!name) return
    if (tags.length >= MAX_TAGS) {
      setError(`最多 ${MAX_TAGS} 个标签`)
      return
    }
    if (name.length > MAX_TAG_NAME_LENGTH) {
      setError(`标签名最多 ${MAX_TAG_NAME_LENGTH} 字`)
      return
    }
    if (tags.includes(name)) return
    setTags([...tags, name])
  }

  function handleTagInputKeyDown(key: string): void {
    if (key === 'Enter' || key === ',') {
      addTag(tagInput)
      setTagInput('')
    } else if (key === 'Backspace' && !tagInput && tags.length > 0) {
      setTags(tags.slice(0, -1))
    }
  }

  async function handleSubmit(publishStatus: ArticleStatus) {
    if (submitting) return
    const message = validate()
    if (message) {
      setError(message)
      return
    }

    setError('')
    setSubmitting(true)
    try {
      const input = {
        title: title.trim(),
        summary: summary.trim() || undefined,
        coverImage: coverImage.trim() || undefined,
        content,
        status: publishStatus,
        categoryId: categoryId ? Number(categoryId) : null,
        tags,
      }

      const article = isEdit
        ? await updateArticle(Number(id), input)
        : await createArticle(input)

      navigate(`/articles/${article.id}`, { replace: true })
    } catch (err) {
      setError(getApiErrorMessage(err, isEdit ? '保存失败，请稍后重试' : '发布失败，请稍后重试'))
      setSubmitting(false)
    }
  }

  if (loading) {
    return <main className="mx-auto max-w-3xl px-4 py-8 text-sm text-gray-400">加载中...</main>
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">{isEdit ? '编辑文章' : '写文章'}</h1>
        <Link to={isEdit ? `/articles/${id}` : '/'} className="text-sm text-gray-500 underline">
          取消
        </Link>
      </div>

      <div className="space-y-4">
        <div>
          <label htmlFor="title" className="mb-1 block text-sm font-medium text-gray-700">
            标题
          </label>
          <input
            id="title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            placeholder="文章标题"
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="summary" className="mb-1 block text-sm font-medium text-gray-700">
            摘要（选填）
          </label>
          <textarea
            id="summary"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            maxLength={500}
            rows={2}
            placeholder="文章摘要，最多 500 字"
            className="w-full resize-y rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="coverImage" className="mb-1 block text-sm font-medium text-gray-700">
            封面图 URL（选填）
          </label>
          <input
            id="coverImage"
            type="url"
            value={coverImage}
            onChange={(e) => setCoverImage(e.target.value)}
            placeholder="https://example.com/cover.jpg"
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="categoryId" className="mb-1 block text-sm font-medium text-gray-700">
            分类（选填）
          </label>
          <select
            id="categoryId"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
          >
            <option value="">不设置分类</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="tagInput" className="mb-1 block text-sm font-medium text-gray-700">
            标签（选填，最多 {MAX_TAGS} 个）
          </label>
          {tags.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-2">
              {tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setTags(tags.filter((t) => t !== tag))}
                  className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-700 hover:bg-gray-200"
                >
                  {tag} ×
                </button>
              ))}
            </div>
          )}
          <input
            id="tagInput"
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ',') e.preventDefault()
              handleTagInputKeyDown(e.key)
            }}
            onBlur={() => {
              addTag(tagInput)
              setTagInput('')
            }}
            maxLength={MAX_TAG_NAME_LENGTH}
            placeholder="输入标签名后回车添加"
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">正文（Markdown）</label>
          <MarkdownEditor value={content} onChange={setContent} />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => handleSubmit('PUBLISHED')}
            disabled={submitting}
            className="rounded-md bg-gray-900 px-5 py-2 text-sm text-white hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? '保存中...' : '发布'}
          </button>
          <button
            type="button"
            onClick={() => handleSubmit('DRAFT')}
            disabled={submitting}
            className="rounded-md border border-gray-300 px-5 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            存为草稿
          </button>
        </div>
      </div>
    </main>
  )
}
