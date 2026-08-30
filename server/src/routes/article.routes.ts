import { Router } from 'express'
import {
  createArticle,
  deleteArticle,
  getArticle,
  listArticles,
  listMyArticles,
  updateArticle,
} from '../controllers/article.controller.js'
import { requireAuth } from '../middleware/auth.middleware.js'

export const articleRouter = Router()

// 公开接口
articleRouter.get('/', listArticles)
// /my 必须注册在 /:id 之前，避免被路径参数吞掉
articleRouter.get('/my', requireAuth, listMyArticles)
articleRouter.get('/:id', getArticle)

// 需要登录的接口
articleRouter.post('/', requireAuth, createArticle)
articleRouter.put('/:id', requireAuth, updateArticle)
articleRouter.delete('/:id', requireAuth, deleteArticle)
