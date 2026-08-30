import bcrypt from 'bcrypt'
import { prisma } from '../config/database.js'
import type { LoginInput, RegisterInput } from '../schemas/auth.schema.js'
import { AppError } from '../utils/app-error.js'
import { signToken } from '../utils/jwt.js'

const BCRYPT_SALT_ROUNDS = 10

export interface PublicUser {
  id: number
  username: string
  email: string | null
  role: string
  createdAt: string
}

export interface LoginResult {
  token: string
  user: { id: number; username: string; role: string }
}

export async function register(input: RegisterInput): Promise<{ id: number; username: string }> {
  const exists = await prisma.user.findFirst({
    where: {
      OR: [{ username: input.username }, ...(input.email ? [{ email: input.email }] : [])],
    },
    select: { id: true },
  })
  if (exists) {
    throw new AppError(409, '用户名或邮箱已被使用')
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS)
  const user = await prisma.user.create({
    data: {
      username: input.username,
      email: input.email,
      passwordHash,
    },
    select: { id: true, username: true },
  })

  return { id: Number(user.id), username: user.username }
}

export async function login(input: LoginInput): Promise<LoginResult> {
  const user = await prisma.user.findFirst({
    where: {
      OR: [{ username: input.username }, { email: input.username }],
    },
  })

  const valid = user ? await bcrypt.compare(input.password, user.passwordHash) : false

  // PRD 5.2.3：统一提示，不区分"用户不存在"和"密码错误"，减少账号枚举风险
  if (!user || !valid) {
    throw new AppError(401, '用户名或密码错误')
  }

  const token = signToken({
    userId: Number(user.id),
    username: user.username,
    role: user.role,
  })

  return {
    token,
    user: { id: Number(user.id), username: user.username, role: user.role },
  }
}

export async function getMe(userId: number): Promise<PublicUser> {
  const user = await prisma.user.findUnique({
    where: { id: BigInt(userId) },
  })

  // token 有效但用户已被删除：视为登录失效
  if (!user) {
    throw new AppError(401, '登录状态已失效')
  }

  return {
    id: Number(user.id),
    username: user.username,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  }
}
