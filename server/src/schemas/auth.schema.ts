import { z } from 'zod'

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, '用户名至少 2 个字符')
    .max(50, '用户名最多 50 个字符'),
  email: z.email('邮箱格式不正确').max(255, '邮箱最多 255 个字符').optional(),
  password: z.string().min(8, '密码至少 8 位').max(72, '密码最多 72 位'),
})

export const loginSchema = z.object({
  // PRD 5.2：用户名或邮箱 + 密码登录
  username: z.string().trim().min(1, '请输入用户名或邮箱'),
  password: z.string().min(1, '请输入密码'),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
