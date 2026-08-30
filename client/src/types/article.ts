export type ArticleStatus = 'DRAFT' | 'PUBLISHED'

export interface ArticleAuthor {
  id: number
  username: string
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
}

export interface ArticleInput {
  title: string
  summary?: string
  content: string
  coverImage?: string
  status?: ArticleStatus
}
