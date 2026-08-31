export type ArticleStatus = 'DRAFT' | 'PUBLISHED'

export interface ArticleAuthor {
  id: number
  username: string
}

export interface Category {
  id: number
  name: string
  slug: string
}

export interface Tag {
  id: number
  name: string
  slug: string
}

export interface CategoryWithCount extends Category {
  articleCount: number
}

export interface TagWithCount extends Tag {
  articleCount: number
}

export interface Article {
  id: number
  title: string
  summary: string | null
  content: string
  coverImage: string | null
  status: ArticleStatus
  authorId: number
  author: ArticleAuthor
  category: Category | null
  tags: Tag[]
  createdAt: string
  updatedAt: string
}

export interface Pagination {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface ArticleListData {
  items: Article[]
  pagination: Pagination
}

export interface ArticleQuery {
  page?: number
  pageSize?: number
  categoryId?: number
  tag?: string
  keyword?: string
}

export interface ArticleInput {
  title: string
  summary?: string
  content: string
  // null 表示清除封面（编辑时）
  coverImage?: string | null
  status?: ArticleStatus
  categoryId?: number | null
  tags?: string[]
}
