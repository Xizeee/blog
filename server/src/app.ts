import cors from 'cors'
import express from 'express'
import path from 'node:path'
import { env } from './config/env.js'
import { errorHandler } from './middleware/error.middleware.js'
import { authRouter } from './routes/auth.routes.js'
import { articleRouter } from './routes/article.routes.js'
import { categoryRouter } from './routes/category.routes.js'
import { tagRouter } from './routes/tag.routes.js'
import { uploadRouter } from './routes/upload.routes.js'
import { healthRouter } from './routes/health.routes.js'

const app = express()

app.use(
  cors({
    origin: env.clientOrigin,
  }),
)
app.use(express.json())

// 上传图片的公开只读访问（目录内容仅由 storage.service 写入）
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')))

app.use('/api/health', healthRouter)
app.use('/api/auth', authRouter)
app.use('/api/articles', articleRouter)
app.use('/api/categories', categoryRouter)
app.use('/api/tags', tagRouter)
app.use('/api/uploads', uploadRouter)

app.use(errorHandler)

export default app
