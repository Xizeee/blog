import { z } from 'zod'

export const MAX_PAGE_SIZE = 50
export const MAX_TAGS = 10
export const MAX_TAG_NAME_LENGTH = 50
export const MAX_KEYWORD_LENGTH = 100

const statusEnum = z.enum(['DRAFT', 'PUBLISHED'])

const categoryIdSchema = z
  .number({ message: '分类 ID 不合法' })
  .int('分类 ID 不合法')
  .positive('分类 ID 不合法')
  .nullable()

const tagNamesSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1, '标签名不能为空')
      .max(MAX_TAG_NAME_LENGTH, `标签名最多 ${MAX_TAG_NAME_LENGTH} 字`),
  )
  .max(MAX_TAGS, `最多 ${MAX_TAGS} 个标签`)

export const createArticleSchema = z.object({
  title: z.string().trim().min(1, '标题不能为空').max(200, '标题最多 200 字'),
  summary: z.string().trim().max(500, '摘要最多 500 字').optional(),
  content: z.string().min(1, '内容不能为空'),
  // null 表示清除封面（仅编辑时有效；创建时等价于不设置）
  coverImage: z.url('封面图必须是合法 URL').nullable().optional(),
  status: statusEnum.optional().default('PUBLISHED'),
  categoryId: categoryIdSchema.optional(),
  tags: tagNamesSchema.optional(),
})

export const updateArticleSchema = z
  .object({
    title: z.string().trim().min(1, '标题不能为空').max(200, '标题最多 200 字').optional(),
    summary: z.string().trim().max(500, '摘要最多 500 字').optional(),
    content: z.string().min(1, '内容不能为空').optional(),
    coverImage: z.url('封面图必须是合法 URL').nullable().optional(),
    status: statusEnum.optional(),
    categoryId: categoryIdSchema.optional(),
    tags: tagNamesSchema.optional(),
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
  categoryId: z.coerce.number().int('分类 ID 不合法').positive('分类 ID 不合法').optional(),
  tag: z
    .string()
    .trim()
    .min(1, '标签名不能为空')
    .max(MAX_TAG_NAME_LENGTH, `标签名最多 ${MAX_TAG_NAME_LENGTH} 字`)
    .optional(),
  keyword: z
    .string()
    .trim()
    .min(1, '搜索关键词不能为空')
    .max(MAX_KEYWORD_LENGTH, `搜索关键词最多 ${MAX_KEYWORD_LENGTH} 字`)
    .optional(),
})

export type CreateArticleInput = z.infer<typeof createArticleSchema>
export type UpdateArticleInput = z.infer<typeof updateArticleSchema>
export type ArticleQuery = z.infer<typeof articleQuerySchema>
