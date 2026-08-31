import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArticleCard } from '../../components/Article/ArticleCard'
import { Pagination } from '../../components/Article/Pagination'
import { useDebounce } from '../../hooks/useDebounce'
import { getArticles } from '../../services/article'
import { getCategories, getTags } from '../../services/taxonomy'
import { useAuthStore } from '../../stores/auth.store'
import type {
  ArticleListData,
  CategoryWithCount,
  TagWithCount,
} from '../../types/article'

const PAGE_SIZE = 10
const SEARCH_DEBOUNCE_MS = 300

function chipClass(active: boolean): string {
  return active
    ? 'rounded-full bg-gray-900 px-3 py-1 text-xs text-white'
    : 'rounded-full border border-gray-200 bg-white px-3 py-1 text-xs text-gray-600 hover:border-gray-400'
}

// 首页：公开文章列表（已发布）+ 关键词搜索（标题/摘要）+ 分类/标签筛选 + 分页
// 搜索词、筛选与页码放在 URL 上，刷新/分享后状态不丢失；切换条件时重置回第 1 页
export function HomePage() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const [searchParams, setSearchParams] = useSearchParams()

  const categoryId = searchParams.get('categoryId') ?? ''
  const tag = searchParams.get('tag') ?? ''
  const keyword = searchParams.get('keyword') ?? ''
  const page = Math.max(1, Number(searchParams.get('page')) || 1)

  // 搜索输入为本地状态：初始值来自 URL（刷新恢复），输入后 debounce 同步到 URL
  const [searchInput, setSearchInput] = useState(keyword)
  const debouncedInput = useDebounce(searchInput, SEARCH_DEBOUNCE_MS)

  const [data, setData] = useState<ArticleListData | null>(null)
  const [categories, setCategories] = useState<CategoryWithCount[]>([])
  const [tags, setTags] = useState<TagWithCount[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([getCategories(), getTags()])
      .then(([categoryList, tagList]) => {
        if (!cancelled) {
          setCategories(categoryList)
          setTags(tagList)
        }
      })
      .catch(() => {
        // 筛选项加载失败不阻塞文章列表
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    setError('')
    setData(null)

    getArticles({
      page,
      pageSize: PAGE_SIZE,
      categoryId: categoryId ? Number(categoryId) : undefined,
      tag: tag || undefined,
      keyword: keyword || undefined,
    })
      .then((result) => {
        if (!cancelled) setData(result)
      })
      .catch(() => {
        if (!cancelled) setError('加载文章失败，请稍后重试')
      })

    return () => {
      cancelled = true
    }
  }, [page, categoryId, tag, keyword])

  // 写入搜索词：保留现有筛选（隐含重置页码）
  function applyKeyword(nextKeyword: string): void {
    const trimmed = nextKeyword.trim()
    if (trimmed === keyword) return
    const params = new URLSearchParams()
    if (categoryId) params.set('categoryId', categoryId)
    if (tag) params.set('tag', tag)
    if (trimmed) params.set('keyword', trimmed)
    setSearchParams(params, { preventScrollReset: true })
  }

  // debounce 结束后自动同步；回车已立即同步时此处值相等，为 no-op
  useEffect(() => {
    if (debouncedInput.trim() !== keyword) {
      applyKeyword(debouncedInput)
    }
  }, [debouncedInput])

  // 切换筛选：保留搜索词，替换其余查询参数（隐含重置页码）
  function updateFilter(nextCategoryId: string, nextTag: string): void {
    const params = new URLSearchParams()
    if (nextCategoryId) params.set('categoryId', nextCategoryId)
    if (nextTag) params.set('tag', nextTag)
    if (keyword) params.set('keyword', keyword)
    setSearchParams(params, { preventScrollReset: true })
  }

  function updatePage(nextPage: number): void {
    const params = new URLSearchParams(searchParams)
    params.set('page', String(nextPage))
    setSearchParams(params, { preventScrollReset: true })
  }

  const activeCategory = categories.find((c) => String(c.id) === categoryId)
  const hasCondition = Boolean(categoryId || tag || keyword)

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <Link to="/" className="text-lg font-bold text-gray-900">
            个人博客
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            {isAuthenticated ? (
              <>
                <Link to="/write" className="rounded-md bg-gray-900 px-3 py-1.5 text-white hover:bg-gray-700">
                  写文章
                </Link>
                <Link to="/my/articles" className="text-gray-700 hover:text-gray-900">
                  我的文章
                </Link>
                <Link to="/account" className="text-gray-700 hover:text-gray-900">
                  我的账户
                </Link>
              </>
            ) : (
              <>
                <Link to="/login" className="text-gray-700 hover:text-gray-900">
                  登录
                </Link>
                <Link to="/register" className="text-gray-700 hover:text-gray-900">
                  注册
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className="mb-6 flex items-center gap-2">
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') applyKeyword(searchInput)
            }}
            maxLength={100}
            placeholder="搜索文章标题或摘要，回车立即搜索"
            aria-label="搜索文章"
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('')
                applyKeyword('')
              }}
              className="shrink-0 rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-500 hover:bg-gray-100"
            >
              清空
            </button>
          )}
        </div>

        {(categories.length > 0 || tags.length > 0) && (
          <div className="mb-6 space-y-3 rounded-lg border border-gray-200 bg-white p-4">
            {categories.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-gray-400">分类</span>
                <button type="button" onClick={() => updateFilter('', tag)} className={chipClass(!categoryId)}>
                  全部
                </button>
                {categories.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() =>
                      updateFilter(categoryId === String(category.id) ? '' : String(category.id), tag)
                    }
                    className={chipClass(categoryId === String(category.id))}
                  >
                    {category.name}
                  </button>
                ))}
              </div>
            )}
            {tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-gray-400">标签</span>
                <button
                  type="button"
                  onClick={() => updateFilter(categoryId, '')}
                  className={chipClass(!tag)}
                >
                  全部
                </button>
                {tags.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => updateFilter(categoryId, tag === item.name ? '' : item.name)}
                    className={chipClass(tag === item.name)}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {hasCondition && (
          <p className="mb-4 text-sm text-gray-500">
            筛选：
            {keyword ? `「${keyword}」` : ''}
            {keyword && activeCategory ? ' · ' : ''}
            {activeCategory ? `分类「${activeCategory.name}」` : ''}
            {(keyword || activeCategory) && tag ? ' · ' : ''}
            {tag ? `标签「${tag}」` : ''}
          </p>
        )}

        {error && <p className="text-center text-sm text-red-600">{error}</p>}

        {!error && !data && (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-lg border border-gray-200 bg-white" />
            ))}
          </div>
        )}

        {data && data.items.length === 0 && (
          <p className="py-20 text-center text-sm text-gray-400">
            {hasCondition ? '没有找到相关文章' : '还没有文章，快来写第一篇吧'}
          </p>
        )}

        {data && data.items.length > 0 && (
          <div className="space-y-4">
            {data.items.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        )}

        {data && (
          <div className="mt-8">
            <Pagination
              page={data.pagination.page}
              totalPages={data.pagination.totalPages}
              onChange={updatePage}
            />
          </div>
        )}
      </main>
    </div>
  )
}
