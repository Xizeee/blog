import type { Prisma } from '@prisma/client'
import { prisma } from '../config/database.js'
import type { ArticleQuery, CreateArticleInput, UpdateArticleInput } from '../schemas/article.schema.js'
import { ensureCategoryExists } from './category.service.js'
import { ensureTagIds } from './tag.service.js'
import { AppError } from '../utils/app-error.js'

interface AuthUser {
  id: number
  username: string
  role: string
}

export interface Pagination {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface CategoryRef {
  id: number
  name: string
  slug: string
}

export interface TagRef {
  id: number
  name: string
  slug: string
}

export interface ArticleDTO {
  id: number
  title: string
  summary: string | null
  content: string
  coverImage: string | null
  status: 'DRAFT' | 'PUBLISHED'
  authorId: number
  author: { id: number; username: string }
  category: CategoryRef | null
  tags: TagRef[]
  createdAt: string
  updatedAt: string
}

type ArticleIncludeInput = {
  author: { select: { id: true; username: true } }
  category: { select: { id: true; name: true; slug: true } }
  tags: { select: { tag: { select: { id: true; name: true; slug: true } } } }
}

const articleInclude: ArticleIncludeInput = {
  author: {
    select: { id: true, username: true },
  },
  category: {
    select: { id: true, name: true, slug: true },
  },
  tags: {
    select: { tag: { select: { id: true, name: true, slug: true } } },
  },
}

type ArticleWithRelations = Prisma.ArticleGetPayload<{ include: ArticleIncludeInput }>

// BigInt 不能直接 JSON 序列化，统一转换为 number（自增 ID 在安全范围内）
function toArticleDTO(article: ArticleWithRelations): ArticleDTO {
  return {
    id: Number(article.id),
    title: article.title,
    summary: article.summary,
    content: article.content,
    coverImage: article.coverImage,
    status: article.status,
    authorId: Number(article.authorId),
    author: {
      id: Number(article.author.id),
      username: article.author.username,
    },
    category: article.category
      ? {
          id: Number(article.category.id),
          name: article.category.name,
          slug: article.category.slug,
        }
      : null,
    tags: article.tags.map(({ tag }) => ({
      id: Number(tag.id),
      name: tag.name,
      slug: tag.slug,
    })),
    createdAt: article.createdAt.toISOString(),
    updatedAt: article.updatedAt.toISOString(),
  }
}

async function findArticleOrThrow(id: number): Promise<ArticleWithRelations> {
  const article = await prisma.article.findUnique({
    where: { id: BigInt(id) },
    include: articleInclude,
  })
  if (!article) {
    throw new AppError(404, '文章不存在')
  }
  return article
}

// 作者权限校验：不一致一律 403（前端隐藏按钮不能替代后端校验）
function assertOwner(article: ArticleWithRelations, user: AuthUser): void {
  if (Number(article.authorId) !== user.id) {
    throw new AppError(403, '无权限操作该文章')
  }
}

// 列表筛选条件：关键词（标题/摘要）+ 分类 + 标签（与分页独立，可任意组合）
// 关键词在数据库端 LIKE 匹配，配合 skip/take 分页，不加载全量文章
function applyQueryFilters(where: Prisma.ArticleWhereInput, query: ArticleQuery): void {
  if (query.keyword !== undefined) {
    const pattern = { contains: query.keyword }
    where.OR = [{ title: pattern }, { summary: pattern }]
  }
  if (query.categoryId !== undefined) {
    where.categoryId = BigInt(query.categoryId)
  }
  if (query.tag !== undefined) {
    where.tags = { some: { tag: { name: query.tag } } }
  }
}

async function paginate(
  where: Prisma.ArticleWhereInput,
  { page, pageSize }: ArticleQuery,
): Promise<{ items: ArticleDTO[]; pagination: Pagination }> {
  const [total, articles] = await Promise.all([
    prisma.article.count({ where }),
    prisma.article.findMany({
      where,
      include: articleInclude,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ])

  return {
    items: articles.map(toArticleDTO),
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  }
}

// 公开列表：只返回已发布文章
export function listArticles(query: ArticleQuery) {
  const where: Prisma.ArticleWhereInput = { status: 'PUBLISHED' }
  applyQueryFilters(where, query)
  return paginate(where, query)
}

export async function getArticle(id: number, currentUser?: AuthUser): Promise<ArticleDTO> {
  const article = await findArticleOrThrow(id)

  // 草稿仅作者本人可见，对其他用户按不存在处理（404），不暴露草稿存在性
  if (article.status === 'DRAFT') {
    if (!currentUser || Number(article.authorId) !== currentUser.id) {
      throw new AppError(404, '文章不存在')
    }
  }

  return toArticleDTO(article)
}

export async function createArticle(
  user: AuthUser,
  input: CreateArticleInput,
): Promise<ArticleDTO> {
  // authorId 只来自 JWT 当前用户，禁止客户端指定作者
  if (input.categoryId !== undefined && input.categoryId !== null) {
    await ensureCategoryExists(input.categoryId)
  }
  const tagIds = input.tags ? await ensureTagIds(input.tags) : []

  const article = await prisma.article.create({
    data: {
      title: input.title,
      summary: input.summary,
      content: input.content,
      coverImage: input.coverImage,
      status: input.status,
      authorId: BigInt(user.id),
      categoryId: input.categoryId ?? null,
      tags: tagIds.length > 0 ? { create: tagIds.map((tagId) => ({ tagId })) } : undefined,
    },
    include: articleInclude,
  })
  return toArticleDTO(article)
}

export async function updateArticle(
  id: number,
  user: AuthUser,
  input: UpdateArticleInput,
): Promise<ArticleDTO> {
  const article = await findArticleOrThrow(id)
  assertOwner(article, user)

  const data: Prisma.ArticleUncheckedUpdateInput = {
    title: input.title,
    summary: input.summary,
    content: input.content,
    coverImage: input.coverImage,
    status: input.status,
  }

  // categoryId: undefined 不修改；null 移除分类；数字更换分类
  if (input.categoryId !== undefined) {
    if (input.categoryId !== null) {
      await ensureCategoryExists(input.categoryId)
      data.categoryId = BigInt(input.categoryId)
    } else {
      data.categoryId = null
    }
  }

  // tags 采用整体替换语义：先清空旧关联再写入新关联
  if (input.tags !== undefined) {
    const tagIds = await ensureTagIds(input.tags)
    data.tags = {
      deleteMany: {},
      create: tagIds.map((tagId) => ({ tagId })),
    }
  }

  const updated = await prisma.article.update({
    where: { id: BigInt(id) },
    data,
    include: articleInclude,
  })
  return toArticleDTO(updated)
}

export async function deleteArticle(id: number, user: AuthUser): Promise<void> {
  const article = await findArticleOrThrow(id)
  assertOwner(article, user)

  await prisma.article.delete({ where: { id: BigInt(id) } })
}

// 我的文章：返回当前用户全部文章（含草稿）
export function listMyArticles(user: AuthUser, query: ArticleQuery) {
  const where: Prisma.ArticleWhereInput = { authorId: BigInt(user.id) }
  applyQueryFilters(where, query)
  return paginate(where, query)
}
