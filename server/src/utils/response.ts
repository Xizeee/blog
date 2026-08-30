import type { Response } from 'express'

// PRD 11：API 统一成功响应格式
export function sendSuccess<T>(
  res: Response,
  data: T,
  message = '操作成功',
  statusCode = 200,
): void {
  res.status(statusCode).json({
    success: true,
    data,
    message,
  })
}
