import type { NextFunction, Request, Response } from 'express'
import { AppError } from '../utils/app-error.js'
import { verifyToken } from '../utils/jwt.js'

// 强制登录：token 缺失/无效/过期一律 401，不区分具体原因，避免泄露信息
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    next(new AppError(401, '请先登录'))
    return
  }

  try {
    const payload = verifyToken(header.slice('Bearer '.length))
    req.user = {
      id: payload.userId,
      username: payload.username,
      role: payload.role,
    }
    next()
  } catch {
    next(new AppError(401, '请先登录'))
  }
}
