import { z } from 'zod'

export const MAX_PAGE_SIZE = 50

const statusEnum = z.enum(['DRAFT', 'PUBLISHED'])

export const createArticleSchema = z.object({
  title: z.string().trim().min(1, '标题不能为空').max(200, '标题最多 200 字'),
  summary: z.string().trim().max(500, '摘要最多 500 字').optional(),
  content: z.string().min(1, '内容不能为空'),
  coverImage: z.url('封面图必须是合法 URL').optional(),
  status: statusEnum.optional().default('PUBLISHED'),
})

export const updateArticleSchema = z
  .object({
    title: z.string().trim().min(1, '标题不能为空').max(200, '标题最多 200 字').optional(),
    summary: z.string().trim().max(500, '摘要最多 500 字').optional(),
    content: z.string().min(1, '内容不能为空').optional(),
    coverImage: z.url('封面图必须是合法 URL').optional(),
    status: statusEnum.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, '至少提供一个要修改的字段')

// query 参数均为字符串，用 coerce 转换并做边界限制
export const articleQuerySchema = z.object({
  page: z.coerce.number().int('页码必须是整数').min(1, '页码最小为 1').default(1),
  pageSize: z.coerce
    .number()
    .int('每页数量必须是整数')
    .min(1, '每页数量最小为 1')
    .max(MAX_PAGE_SIZE, `每页数量最大为 ${MAX_PAGE_SIZE}`)
    .default(10),
})

export type CreateArticleInput = z.infer<typeof createArticleSchema>
export type UpdateArticleInput = z.infer<typeof updateArticleSchema>
export type ArticleQuery = z.infer<typeof articleQuerySchema>
