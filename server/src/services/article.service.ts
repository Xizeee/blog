import type { Prisma } from '@prisma/client'
import { prisma } from '../config/database.js'
import type { ArticleQuery, CreateArticleInput, UpdateArticleInput } from '../schemas/article.schema.js'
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

export interface ArticleDTO {
  id: number
  title: string
  summary: string | null
  content: string
  coverImage: string | null
  status: 'DRAFT' | 'PUBLISHED'
  authorId: number
  author: { id: number; username: string }
  createdAt: string
  updatedAt: string
}

type ArticleWithAuthor = Prisma.ArticleGetPayload<{
  include: { author: { select: { id: true; username: true } } }
}>

// BigInt 不能直接 JSON 序列化，统一转换为 number（自增 ID 在安全范围内）
function toArticleDTO(article: ArticleWithAuthor): ArticleDTO {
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
    createdAt: article.createdAt.toISOString(),
    updatedAt: article.updatedAt.toISOString(),
  }
}

const authorInclude = {
  author: {
    select: { id: true, username: true },
  },
} satisfies Prisma.ArticleInclude

async function findArticleOrThrow(id: number): Promise<ArticleWithAuthor> {
  const article = await prisma.article.findUnique({
    where: { id: BigInt(id) },
    include: authorInclude,
  })
  if (!article) {
    throw new AppError(404, '文章不存在')
  }
  return article
}

// 作者权限校验：不一致一律 403（前端隐藏按钮不能替代后端校验）
function assertOwner(article: ArticleWithAuthor, user: AuthUser): void {
  if (Number(article.authorId) !== user.id) {
    throw new AppError(403, '无权限操作该文章')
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
      include: authorInclude,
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
  return paginate({ status: 'PUBLISHED' }, query)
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
  const article = await prisma.article.create({
    data: {
      title: input.title,
      summary: input.summary,
      content: input.content,
      coverImage: input.coverImage,
      status: input.status,
      authorId: BigInt(user.id),
    },
    include: authorInclude,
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

  const updated = await prisma.article.update({
    where: { id: BigInt(id) },
    data: {
      title: input.title,
      summary: input.summary,
      content: input.content,
      coverImage: input.coverImage,
      status: input.status,
    },
    include: authorInclude,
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
  return paginate({ authorId: BigInt(user.id) }, query)
}
