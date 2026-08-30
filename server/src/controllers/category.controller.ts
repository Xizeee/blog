import type { Request, Response } from 'express'
import * as categoryService from '../services/category.service.js'
import { sendSuccess } from '../utils/response.js'

export async function listCategories(_req: Request, res: Response): Promise<void> {
  const data = await categoryService.listCategories()
  sendSuccess(res, { items: data }, '获取成功')
}
