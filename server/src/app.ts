import cors from 'cors'
import express from 'express'
import { env } from './config/env.js'
import { errorHandler } from './middleware/error.middleware.js'
import { authRouter } from './routes/auth.routes.js'
import { articleRouter } from './routes/article.routes.js'
import { healthRouter } from './routes/health.routes.js'

const app = express()

app.use(
  cors({
    origin: env.clientOrigin,
  }),
)
app.use(express.json())

app.use('/api/health', healthRouter)
app.use('/api/auth', authRouter)
app.use('/api/articles', articleRouter)

app.use(errorHandler)

export default app
