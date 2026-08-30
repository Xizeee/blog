import { prisma } from '../config/database.js'
import { AppError } from '../utils/app-error.js'

export interface CategoryDTO {
  id: number
  name: string
  slug: string
}

export interface CategoryWithCountDTO extends CategoryDTO {
  articleCount: number
}

// 分类列表：附带已发布文章数（草稿不计入，避免公开列表计数虚高）
export async function listCategories(): Promise<CategoryWithCountDTO[]> {
  const [categories, counts] = await Promise.all([
    prisma.category.findMany({
      select: { id: true, name: true, slug: true },
      orderBy: { id: 'asc' },
    }),
    prisma.article.groupBy({
      by: ['categoryId'],
      where: { status: 'PUBLISHED', categoryId: { not: null } },
      _count: { _all: true },
    }),
  ])

  const countMap = new Map(counts.map((c) => [c.categoryId, c._count._all]))
  return categories.map((category) => ({
    ...category,
    id: Number(category.id),
    articleCount: countMap.get(category.id) ?? 0,
  }))
}

// 文章绑定分类前校验：不存在视为参数错误
export async function ensureCategoryExists(id: number): Promise<void> {
  const category = await prisma.category.findUnique({
    where: { id: BigInt(id) },
    select: { id: true },
  })
  if (!category) {
    throw new AppError(400, '分类不存在')
  }
}
