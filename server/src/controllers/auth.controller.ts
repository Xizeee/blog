import type { Request, Response } from 'express'
import { loginSchema, registerSchema } from '../schemas/auth.schema.js'
import * as authService from '../services/auth.service.js'
import { sendSuccess } from '../utils/response.js'

export async function register(req: Request, res: Response): Promise<void> {
  const input = registerSchema.parse(req.body)
  const data = await authService.register(input)
  sendSuccess(res, data, '注册成功', 201)
}

export async function login(req: Request, res: Response): Promise<void> {
  const input = loginSchema.parse(req.body)
  const data = await authService.login(input)
  sendSuccess(res, data, '登录成功')
}

export async function me(req: Request, res: Response): Promise<void> {
  // req.user 由 requireAuth 中间件从 JWT 解析注入
  const data = await authService.getMe(req.user!.id)
  sendSuccess(res, data, '获取成功')
}
