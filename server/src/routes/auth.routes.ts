import { Router } from 'express'
import { login, me, register } from '../controllers/auth.controller.js'
import { requireAuth } from '../middleware/auth.middleware.js'

export const authRouter = Router()

// 公开接口
authRouter.post('/register', register)
authRouter.post('/login', login)

// 需要登录
authRouter.get('/me', requireAuth, me)
