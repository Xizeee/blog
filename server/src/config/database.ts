import { PrismaClient } from '@prisma/client'

// Prisma Client 全局单例，业务 Service 统一从这里引入
export const prisma = new PrismaClient()
