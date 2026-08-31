import { Router, type NextFunction, type Request, type Response } from 'express'
import {
  uploadImage,
  uploadImageMiddleware,
  wrapMulterError,
} from '../controllers/upload.controller.js'
import { requireAuth } from '../middleware/auth.middleware.js'

export const uploadRouter = Router()

// multipart 解析错误（超大文件 / 非法字段）统一转换为业务错误
function parseUpload(req: Request, res: Response, next: NextFunction): void {
  uploadImageMiddleware(req, res, (err?: unknown) => {
    next(err === undefined ? undefined : wrapMulterError(err))
  })
}

// 上传需要登录；文件类型与大小由后端校验
uploadRouter.post('/image', requireAuth, parseUpload, uploadImage)
