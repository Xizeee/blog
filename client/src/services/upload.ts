import api from './api'
import type { ApiResponse } from '../types/api'

// 上传图片（multipart）：上传大文件更易超时，放宽到 60s
export async function uploadImage(file: File): Promise<string> {
  const formData = new FormData()
  formData.append('file', file)
  const res = await api.post<ApiResponse<{ url: string }>>('/uploads/image', formData, {
    timeout: 60000,
    // axios 会为 FormData 自动设置正确的 Content-Type
  })
  return res.data.data.url
}
