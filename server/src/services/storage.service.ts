import { randomUUID } from 'node:crypto'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { env } from '../config/env.js'
import { AppError } from '../utils/app-error.js'

// 允许的图片类型：MIME 白名单（后端强校验，前端限制仅为体验）
export const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp',
}

export const MAX_IMAGE_SIZE = 5 * 1024 * 1024 // 5MB

// 本地磁盘图片存储：文件名服务端随机生成，杜绝路径遍历
// 独立封装读写与 URL 构造，后续替换 OSS / S3 时只需实现同签名接口
const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads')

export async function saveImage(buffer: Buffer, mimetype: string): Promise<string> {
  const ext = ALLOWED_IMAGE_TYPES[mimetype]
  if (!ext) {
    throw new AppError(400, '只支持 jpg / png / gif / webp 图片')
  }

  await mkdir(UPLOAD_DIR, { recursive: true })
  const filename = `${randomUUID()}${ext}`
  await writeFile(path.join(UPLOAD_DIR, filename), buffer)

  return `${env.serverBaseUrl}/uploads/${filename}`
}

// 根据图片 URL 反查本地文件路径（仅限本服务上传的图片），失败返回 null
export function localPathFromUrl(url: string): string | null {
  const prefix = `${env.serverBaseUrl}/uploads/`
  if (!url.startsWith(prefix)) return null
  const filename = url.slice(prefix.length)
  if (filename.includes('/') || filename.includes('..')) return null
  return path.join(UPLOAD_DIR, filename)
}

export async function removeImage(url: string): Promise<void> {
  const localPath = localPathFromUrl(url)
  if (!localPath) return
  try {
    await unlink(localPath)
  } catch {
    // 文件不存在视为已删除
  }
}
