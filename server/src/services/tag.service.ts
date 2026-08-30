import { Prisma } from '@prisma/client'
import { prisma } from '../config/database.js'

export interface TagDTO {
  id: number
  name: string
  slug: string
}

export interface TagWithCountDTO extends TagDTO {
  articleCount: number
}

// 生成 URL 友好的 slug；纯中文等非 ASCII 名称回退为短随机串
function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return base || `t-${Date.now().toString(36)}${Math.floor(Math.random() * 10000)}`
}

function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'
}

// 按名称获取或创建标签，返回标签 ID 列表（名称唯一，由数据库约束兜底）
async function upsertTag(name: string): Promise<bigint> {
  try {
    const tag = await prisma.tag.upsert({
      where: { name },
      update: {},
      create: { name, slug: slugify(name) },
    })
    return tag.id
  } catch (error) {
    // 不同名称归一化后可能生成相同 slug（如 "Node.js" 与 "Node js"），加随机后缀重试一次
    if (isUniqueConstraintError(error)) {
      const tag = await prisma.tag.upsert({
        where: { name },
        update: {},
        create: { name, slug: `${slugify(name)}-${Math.random().toString(36).slice(2, 8)}` },
      })
      return tag.id
    }
    throw error
  }
}

export async function ensureTagIds(names: string[]): Promise<bigint[]> {
  const unique = [...new Set(names.map((name) => name.trim()))]
  const ids: bigint[] = []
  for (const name of unique) {
    ids.push(await upsertTag(name))
  }
  return ids
}

// 标签列表：附带已发布文章数
export async function listTags(): Promise<TagWithCountDTO[]> {
  const [tags, counts] = await Promise.all([
    prisma.tag.findMany({
      select: { id: true, name: true, slug: true },
      orderBy: { name: 'asc' },
    }),
    prisma.articleTag.groupBy({
      by: ['tagId'],
      where: { article: { status: 'PUBLISHED' } },
      _count: { _all: true },
    }),
  ])

  const countMap = new Map(counts.map((c) => [c.tagId, c._count._all]))
  return tags.map((tag) => ({
    ...tag,
    id: Number(tag.id),
    articleCount: countMap.get(tag.id) ?? 0,
  }))
}
