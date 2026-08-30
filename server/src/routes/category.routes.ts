import { Router } from 'express'
import { listCategories } from '../controllers/category.controller.js'

export const categoryRouter = Router()

// 公开接口
categoryRouter.get('/', listCategories)
