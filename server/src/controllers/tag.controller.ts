import type { Request, Response } from 'express'
import * as tagService from '../services/tag.service.js'
import { sendSuccess } from '../utils/response.js'

export async function listTags(_req: Request, res: Response): Promise<void> {
  const data = await tagService.listTags()
  sendSuccess(res, { items: data }, '获取成功')
}
