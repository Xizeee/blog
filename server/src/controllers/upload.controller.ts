import multer from 'multer'
import type { Request, Response } from 'express'
import { AppError } from '../utils/app-error.js'
import { sendSuccess } from '../utils/response.js'
import { MAX_IMAGE_SIZE, ALLOWED_IMAGE_TYPES, saveImage } from '../services/storage.service.js'

// memory storage：文件不落盘先做校验，校验通过后交给 storage.service 写入
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_SIZE, files: 1 },
})

export const uploadImageMiddleware = upload.single('file')

// multer 错误统一转换为业务错误（大小超限等）
export function wrapMulterError(err: unknown): unknown {
  if (
    err instanceof multer.MulterError &&
    (err.code === 'LIMIT_FILE_SIZE' || err.code === 'LIMIT_UNEXPECTED_FILE')
  ) {
    const message =
      err.code === 'LIMIT_FILE_SIZE' ? '图片大小不能超过 5MB' : '上传字段不合法，应为 file'
    return new AppError(400, message)
  }
  return err
}

export async function uploadImage(req: Request, res: Response): Promise<void> {
  const file = req.file
  if (!file) {
    throw new AppError(400, '请选择要上传的图片')
  }
  if (!ALLOWED_IMAGE_TYPES[file.mimetype]) {
    throw new AppError(400, '只支持 jpg / png / gif / webp 图片')
  }
  if (file.size > MAX_IMAGE_SIZE) {
    throw new AppError(400, '图片大小不能超过 5MB')
  }

  const url = await saveImage(file.buffer, file.mimetype)
  sendSuccess(res, { url }, '上传成功', 201)
}
