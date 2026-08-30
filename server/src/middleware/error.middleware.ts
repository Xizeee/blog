import type { NextFunction, Request, Response } from 'express'
import { ZodError } from 'zod'
import { env } from '../config/env.js'
import { AppError } from '../utils/app-error.js'

// 统一错误处理：业务错误按状态码返回，未知错误统一 500 且不暴露内部细节
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      data: null,
      message: err.message,
    })
    return
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      data: null,
      message: err.issues[0]?.message ?? '参数错误',
    })
    return
  }

  if (env.nodeEnv === 'development') {
    console.error(err)
  }

  res.status(500).json({
    success: false,
    data: null,
    message: '服务器内部错误',
  })
}
