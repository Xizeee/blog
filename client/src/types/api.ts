// PRD 11：API 统一响应格式
export interface ApiResponse<T> {
  success: boolean
  data: T
  message: string
}
