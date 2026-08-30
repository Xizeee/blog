import type { ApiResponse } from '../types/api'
import type { CategoryWithCount, TagWithCount } from '../types/article'
import api from './api'

// 分类 / 标签公共查询（公开接口，编辑页选择与首页筛选共用）
export async function getCategories(): Promise<CategoryWithCount[]> {
  const res = await api.get<ApiResponse<{ items: CategoryWithCount[] }>>('/categories')
  return res.data.data.items
}

export async function getTags(): Promise<TagWithCount[]> {
  const res = await api.get<ApiResponse<{ items: TagWithCount[] }>>('/tags')
  return res.data.data.items
}
