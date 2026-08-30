import { Router } from 'express'
import { listTags } from '../controllers/tag.controller.js'

export const tagRouter = Router()

// 公开接口
tagRouter.get('/', listTags)
