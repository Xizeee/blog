import type { ApiResponse } from '../types/api'
import type { Article, ArticleInput, ArticleListData, ArticleQuery } from '../types/article'
import api from './api'

// 提取后端统一响应中的业务错误信息（网络错误由调用方兜底）
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { message?: string } } }).response
    if (response?.data?.message) {
      return response.data.message
    }
  }
  return fallback
}

export async function getArticles(
  query: ArticleQuery = {},
): Promise<ArticleListData> {
  const res = await api.get<ApiResponse<ArticleListData>>('/articles', { params: query })
  return res.data.data
}

export async function getArticle(id: number): Promise<Article> {
  const res = await api.get<ApiResponse<Article>>(`/articles/${id}`)
  return res.data.data
}

export async function createArticle(input: ArticleInput): Promise<Article> {
  const res = await api.post<ApiResponse<Article>>('/articles', input)
  return res.data.data
}

export async function updateArticle(id: number, input: Partial<ArticleInput>): Promise<Article> {
  const res = await api.put<ApiResponse<Article>>(`/articles/${id}`, input)
  return res.data.data
}

export async function deleteArticle(id: number): Promise<void> {
  await api.delete<ApiResponse<null>>(`/articles/${id}`)
}

export async function getMyArticles(query: ArticleQuery = {}): Promise<ArticleListData> {
  const res = await api.get<ApiResponse<ArticleListData>>('/articles/my', { params: query })
  return res.data.data
}
