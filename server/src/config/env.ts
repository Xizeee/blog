import 'dotenv/config'

// 统一的环境变量入口，避免在业务代码中直接读取 process.env
export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: process.env.DATABASE_URL ?? '',
  jwtSecret: process.env.JWT_SECRET ?? '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  // 允许的前端来源，生产环境必须改为实际域名
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
}
