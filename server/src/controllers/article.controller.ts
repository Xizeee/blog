import type { Request, Response } from 'express'
import {
  articleQuerySchema,
  createArticleSchema,
  updateArticleSchema,
} from '../schemas/article.schema.js'
import * as articleService from '../services/article.service.js'
import { AppError } from '../utils/app-error.js'
import { verifyToken } from '../utils/jwt.js'
import { sendSuccess } from '../utils/response.js'

interface AuthUserLike {
  id: number
  username: string
  role: string
}

function parseId(req: Request): number {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, '文章 ID 不合法')
  }
  return id
}

// 公开接口的可选认证：登录用户可查看自己的草稿（无效 token 视为访客）
function parseOptionalUser(req: Request): AuthUserLike | undefined {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    return undefined
  }
  try {
    const payload = verifyToken(header.slice('Bearer '.length))
    return {
      id: payload.userId,
      username: payload.username,
      role: payload.role,
    }
  } catch {
    return undefined
  }
}

export async function listArticles(req: Request, res: Response): Promise<void> {
  const query = articleQuerySchema.parse(req.query)
  const data = await articleService.listArticles(query)
  sendSuccess(res, data, '获取成功')
}

export async function getArticle(req: Request, res: Response): Promise<void> {
  const id = parseId(req)
  const data = await articleService.getArticle(id, parseOptionalUser(req))
  sendSuccess(res, data, '获取成功')
}

export async function createArticle(req: Request, res: Response): Promise<void> {
  const input = createArticleSchema.parse(req.body)
  const data = await articleService.createArticle(req.user!, input)
  sendSuccess(res, data, '创建成功', 201)
}

export async function updateArticle(req: Request, res: Response): Promise<void> {
  const id = parseId(req)
  const input = updateArticleSchema.parse(req.body)
  const data = await articleService.updateArticle(id, req.user!, input)
  sendSuccess(res, data, '更新成功')
}

export async function deleteArticle(req: Request, res: Response): Promise<void> {
  const id = parseId(req)
  await articleService.deleteArticle(id, req.user!)
  sendSuccess(res, null, '删除成功')
}

export async function listMyArticles(req: Request, res: Response): Promise<void> {
  const query = articleQuerySchema.parse(req.query)
  const data = await articleService.listMyArticles(req.user!, query)
  sendSuccess(res, data, '获取成功')
}
