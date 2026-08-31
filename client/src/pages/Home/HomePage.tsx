import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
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

// 筛选文字链接：当前项正文色 + 下划线，其余 muted
function filterLinkClass(active: boolean): string {
  return active
    ? 'text-sm text-text underline decoration-accent decoration-2 underline-offset-4'
    : 'text-sm text-muted hover:text-text'
}

// 首页：公开文章列表（已发布）+ 关键词搜索（标题/摘要）+ 分类/标签筛选 + 分页
// 搜索词、筛选与页码放在 URL 上，刷新/分享后状态不丢失；切换条件时重置回第 1 页
export function HomePage() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()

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

  // 顶栏「分类 / 标签」链接带 #taxonomy 锚点：滚动到筛选区
  useEffect(() => {
    if (location.hash === '#taxonomy') {
      document.getElementById('taxonomy')?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [location.hash])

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
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-10">
        <p className="text-meta text-faint">Latest</p>
        <h1 className="mt-1 font-heading text-3xl font-bold tracking-tight text-text sm:text-4xl">
          最新文章
        </h1>
        {!isAuthenticated && (
          <p className="mt-3 text-sm text-muted">
            <Link to="/login" className="text-text underline underline-offset-4">
              登录
            </Link>
            后即可发布自己的文章
          </p>
        )}
      </div>

      {/* 搜索：底线式输入，无框无圆角 */}
      <div className="mb-6 flex items-center gap-3 border-b border-border pb-2">
        <span aria-hidden="true" className="text-sm text-faint">
          搜索
        </span>
        <input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') applyKeyword(searchInput)
          }}
          maxLength={100}
          placeholder="文章标题或摘要"
          aria-label="搜索文章"
          className="w-full bg-transparent text-sm text-text placeholder:text-faint focus:outline-none"
        />
        {searchInput && (
          <button
            type="button"
            onClick={() => {
              setSearchInput('')
              applyKeyword('')
            }}
            className="shrink-0 text-sm text-faint hover:text-text"
          >
            清空
          </button>
        )}
      </div>

      {/* 筛选：文字链接，克制的分组小标题 */}
      {(categories.length > 0 || tags.length > 0) && (
        <div id="taxonomy" className="mb-10 space-y-3 scroll-mt-16">
          {categories.length > 0 && (
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="w-8 shrink-0 text-meta text-faint">分类</span>
              <button type="button" onClick={() => updateFilter('', tag)} className={filterLinkClass(!categoryId)}>
                全部
              </button>
              {categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  onClick={() =>
                    updateFilter(categoryId === String(category.id) ? '' : String(category.id), tag)
                  }
                  className={filterLinkClass(categoryId === String(category.id))}
                >
                  {category.name}
                </button>
              ))}
            </div>
          )}
          {tags.length > 0 && (
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="w-8 shrink-0 text-meta text-faint">标签</span>
              <button
                type="button"
                onClick={() => updateFilter(categoryId, '')}
                className={filterLinkClass(!tag)}
              >
                全部
              </button>
              {tags.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => updateFilter(categoryId, tag === item.name ? '' : item.name)}
                  className={filterLinkClass(tag === item.name)}
                >
                  #{item.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {hasCondition && (
        <p className="mb-6 text-meta text-faint">
          当前筛选：
          {keyword ? `「${keyword}」` : ''}
          {keyword && activeCategory ? ' · ' : ''}
          {activeCategory ? `分类「${activeCategory.name}」` : ''}
          {(keyword || activeCategory) && tag ? ' · ' : ''}
          {tag ? `标签「${tag}」` : ''}
        </p>
      )}

      {error && <p className="text-center text-sm text-accent">{error}</p>}

      {!error && !data && (
        <div className="divide-y divide-border border-t border-border">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-3 py-8">
              <div className="h-6 w-2/3 animate-pulse rounded-sm bg-border" />
              <div className="h-4 w-5/6 animate-pulse rounded-sm bg-border" />
              <div className="h-3 w-1/3 animate-pulse rounded-sm bg-border" />
            </div>
          ))}
        </div>
      )}

      {data && data.items.length === 0 && (
        <div className="border-t border-border py-24 text-center">
          <p className="font-heading text-lg text-text">
            {hasCondition ? '没有找到相关文章' : '还没有文章'}
          </p>
          {hasCondition ? (
            <button
              type="button"
              onClick={() => {
                setSearchInput('')
                setSearchParams({}, { preventScrollReset: true })
              }}
              className="mt-3 text-sm text-muted underline underline-offset-4 hover:text-text"
            >
              清除全部筛选
            </button>
          ) : (
            <p className="mt-2 text-sm text-faint">登录后写下第一篇吧</p>
          )}
        </div>
      )}

      {data && data.items.length > 0 && (
        <div className="border-t border-border">
          {data.items.map((article, i) => (
            <ArticleCard
              key={article.id}
              article={article}
              index={(page - 1) * PAGE_SIZE + i + 1}
            />
          ))}
        </div>
      )}

      {data && (
        <div className="mt-10">
          <Pagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            onChange={updatePage}
          />
        </div>
      )}
    </div>
  )
}
