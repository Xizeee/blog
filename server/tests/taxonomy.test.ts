import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import app from '../src/app.js'
import { prisma } from '../src/config/database.js'

// 分类/标签模块测试：覆盖创建、查询、文章关联维护、筛选与权限
const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`
const userA = { username: `tax_a_${suffix}`, password: 'password123' }
const userB = { username: `tax_b_${suffix}`, password: 'password123' }

let tokenA = ''
let tokenB = ''
let userAId = 0
let userBId = 0
let categoryFrontendId = 0
let categoryBackendId = 0

const TAG_REACT = `React-${suffix}`
const TAG_TS = `TypeScript-${suffix}`
const TAG_VITE = `Vite-${suffix}`

function auth(token: string) {
  return { Authorization: `Bearer ${token}` }
}

interface ArticleData {
  id: number
  title: string
  category: { id: number; name: string } | null
  tags: { id: number; name: string }[]
  [key: string]: unknown
}

async function createArticle(
  token: string,
  overrides: Record<string, unknown> = {},
): Promise<ArticleData> {
  const res = await request(app)
    .post('/api/articles')
    .set(auth(token))
    .send({
      title: `分类标签测试 ${Date.now()}`,
      content: '# 内容\n\n正文',
      ...overrides,
    })
  expect(res.status).toBe(201)
  return res.body.data
}

beforeAll(async () => {
  await request(app).post('/api/auth/register').send(userA)
  await request(app).post('/api/auth/register').send(userB)

  const loginA = await request(app).post('/api/auth/login').send(userA)
  tokenA = loginA.body.data.token
  userAId = loginA.body.data.user.id

  const loginB = await request(app).post('/api/auth/login').send(userB)
  tokenB = loginB.body.data.token
  userBId = loginB.body.data.user.id

  // 测试专用分类（带唯一后缀，清理时删除）
  const frontend = await prisma.category.create({
    data: { name: `前端-${suffix}`, slug: `frontend-${suffix}` },
  })
  const backend = await prisma.category.create({
    data: { name: `后端-${suffix}`, slug: `backend-${suffix}` },
  })
  categoryFrontendId = Number(frontend.id)
  categoryBackendId = Number(backend.id)
})

afterAll(async () => {
  // 只清理本测试创建的数据，不影响真实数据
  await prisma.article.deleteMany({
    where: { authorId: { in: [BigInt(userAId), BigInt(userBId)] } },
  })
  await prisma.tag.deleteMany({
    where: { name: { in: [TAG_REACT, TAG_TS, TAG_VITE] } },
  })
  await prisma.category.deleteMany({
    where: { slug: { in: [`frontend-${suffix}`, `backend-${suffix}`] } },
  })
  await prisma.user.deleteMany({
    where: { id: { in: [BigInt(userAId), BigInt(userBId)] } },
  })
  await prisma.$disconnect()
})

describe('分类', () => {
  it('查询分类列表 → 200，包含已创建分类', async () => {
    const res = await request(app).get('/api/categories')
    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    const names: string[] = res.body.data.items.map((c: { name: string }) => c.name)
    expect(names).toContain(`前端-${suffix}`)
    expect(names).toContain(`后端-${suffix}`)
  })

  it('分类列表附带已发布文章数', async () => {
    await createArticle(tokenA, { categoryId: categoryFrontendId, tags: [TAG_REACT] })
    const res = await request(app).get('/api/categories')
    const item = res.body.data.items.find(
      (c: { id: number }) => c.id === categoryFrontendId,
    )
    expect(item.articleCount).toBeGreaterThanOrEqual(1)
  })

  it('重复分类名 → 数据库唯一约束拒绝', async () => {
    await expect(
      prisma.category.create({ data: { name: `前端-${suffix}`, slug: `dup-${suffix}` } }),
    ).rejects.toThrow()
  })

  it('创建文章绑定不存在的分类 → 400', async () => {
    const res = await request(app)
      .post('/api/articles')
      .set(auth(tokenA))
      .send({ title: '测试', content: '内容', categoryId: 99999999 })
    expect(res.status).toBe(400)
    expect(res.body.message).toBe('分类不存在')
  })

  it('创建文章非法 categoryId → 400', async () => {
    const res = await request(app)
      .post('/api/articles')
      .set(auth(tokenA))
      .send({ title: '测试', content: '内容', categoryId: -1 })
    expect(res.status).toBe(400)
  })
})

describe('标签', () => {
  it('创建文章绑定多个标签 → 返回全部标签', async () => {
    const data = await createArticle(tokenA, {
      tags: [TAG_REACT, TAG_TS, TAG_VITE],
    })
    const names = data.tags.map((t) => t.name).sort()
    expect(names).toEqual([TAG_REACT, TAG_TS, TAG_VITE].sort())
  })

  it('查询标签列表 → 200，包含已绑定标签', async () => {
    const res = await request(app).get('/api/tags')
    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    const names: string[] = res.body.data.items.map((t: { name: string }) => t.name)
    expect(names).toContain(TAG_REACT)
    expect(names).toContain(TAG_TS)
  })

  it('标签名重复出现在请求中 → 去重后只绑定一次', async () => {
    const data = await createArticle(tokenA, {
      tags: [TAG_REACT, TAG_REACT],
    })
    expect(data.tags).toHaveLength(1)
  })

  it('超过 10 个标签 → 400', async () => {
    const res = await request(app)
      .post('/api/articles')
      .set(auth(tokenA))
      .send({ title: '测试', content: '内容', tags: Array.from({ length: 11 }, (_, i) => `多标签${i}`) })
    expect(res.status).toBe(400)
  })

  it('空标签名 → 400', async () => {
    const res = await request(app)
      .post('/api/articles')
      .set(auth(tokenA))
      .send({ title: '测试', content: '内容', tags: [''] })
    expect(res.status).toBe(400)
  })

  it('未登录创建带标签文章 → 401', async () => {
    const res = await request(app)
      .post('/api/articles')
      .send({ title: '测试', content: '内容', tags: [TAG_REACT] })
    expect(res.status).toBe(401)
  })
})

describe('编辑文章维护关联', () => {
  it('更新标签 → 整体替换为新的标签集合', async () => {
    const data = await createArticle(tokenA, { tags: [TAG_REACT, TAG_TS] })
    expect(data.tags.map((t) => t.name).sort()).toEqual([TAG_REACT, TAG_TS].sort())

    const res = await request(app)
      .put(`/api/articles/${data.id}`)
      .set(auth(tokenA))
      .send({ tags: [TAG_VITE] })
    expect(res.status).toBe(200)
    expect(res.body.data.tags.map((t: { name: string }) => t.name)).toEqual([TAG_VITE])

    // 旧关联确实被移除
    const detail = await request(app).get(`/api/articles/${data.id}`)
    expect(detail.body.data.tags.map((t: { name: string }) => t.name)).toEqual([TAG_VITE])
  })

  it('更新为空标签数组 → 清空全部标签', async () => {
    const data = await createArticle(tokenA, { tags: [TAG_REACT] })
    const res = await request(app)
      .put(`/api/articles/${data.id}`)
      .set(auth(tokenA))
      .send({ tags: [] })
    expect(res.status).toBe(200)
    expect(res.body.data.tags).toHaveLength(0)
  })

  it('更换分类 → 返回新分类', async () => {
    const data = await createArticle(tokenA, { categoryId: categoryFrontendId })
    const res = await request(app)
      .put(`/api/articles/${data.id}`)
      .set(auth(tokenA))
      .send({ categoryId: categoryBackendId })
    expect(res.status).toBe(200)
    expect(res.body.data.category.id).toBe(categoryBackendId)
  })

  it('分类传 null → 移除分类', async () => {
    const data = await createArticle(tokenA, { categoryId: categoryFrontendId })
    const res = await request(app)
      .put(`/api/articles/${data.id}`)
      .set(auth(tokenA))
      .send({ categoryId: null })
    expect(res.status).toBe(200)
    expect(res.body.data.category).toBeNull()
  })

  it('编辑他人文章更新标签 → 403', async () => {
    const data = await createArticle(tokenA, { tags: [TAG_REACT] })
    const res = await request(app)
      .put(`/api/articles/${data.id}`)
      .set(auth(tokenB))
      .send({ tags: [TAG_VITE] })
    expect(res.status).toBe(403)
  })
})

describe('列表筛选', () => {
  it('按分类筛选 → 只返回该分类文章', async () => {
    const data = await createArticle(tokenA, { categoryId: categoryFrontendId })
    const res = await request(app).get(
      `/api/articles?categoryId=${categoryFrontendId}&pageSize=50`,
    )
    expect(res.status).toBe(200)
    const items: { id: number; category: { id: number } | null }[] = res.body.data.items
    expect(items.some((a) => a.id === data.id)).toBe(true)
    expect(items.every((a) => a.category !== null && a.category.id === categoryFrontendId)).toBe(
      true,
    )
  })

  it('按标签筛选 → 只返回绑定该标签的文章', async () => {
    const data = await createArticle(tokenA, { tags: [TAG_TS] })
    await createArticle(tokenA, { tags: [TAG_VITE] })

    const res = await request(app).get(`/api/articles?tag=${encodeURIComponent(TAG_TS)}`)
    expect(res.status).toBe(200)
    const items: { id: number; tags: { name: string }[] }[] = res.body.data.items
    expect(items.some((a) => a.id === data.id)).toBe(true)
    expect(items.every((a) => a.tags.some((t) => t.name === TAG_TS))).toBe(true)
  })

  it('分类 + 标签组合筛选', async () => {
    const data = await createArticle(tokenA, {
      categoryId: categoryFrontendId,
      tags: [TAG_REACT],
    })
    await createArticle(tokenA, { categoryId: categoryBackendId, tags: [TAG_REACT] })

    const res = await request(app).get(
      `/api/articles?categoryId=${categoryFrontendId}&tag=${encodeURIComponent(TAG_REACT)}`,
    )
    expect(res.status).toBe(200)
    const items: { id: number }[] = res.body.data.items
    expect(items.some((a) => a.id === data.id)).toBe(true)
  })

  it('筛选与分页兼容 → 分页参数正常生效', async () => {
    const res = await request(app).get(
      `/api/articles?tag=${encodeURIComponent(TAG_REACT)}&page=1&pageSize=1`,
    )
    expect(res.status).toBe(200)
    expect(res.body.data.pagination).toMatchObject({ page: 1, pageSize: 1 })
    expect(res.body.data.items.length).toBeLessThanOrEqual(1)
    expect(res.body.data.pagination.total).toBeGreaterThanOrEqual(1)
  })

  it('无结果的筛选 → 空列表', async () => {
    const res = await request(app).get('/api/articles?tag=不存在的标签xyz')
    expect(res.status).toBe(200)
    expect(res.body.data.items).toHaveLength(0)
    expect(res.body.data.pagination.total).toBe(0)
  })

  it('草稿不参与公开列表筛选结果', async () => {
    await createArticle(tokenA, { status: 'DRAFT', categoryId: categoryFrontendId })
    const res = await request(app).get(
      `/api/articles?categoryId=${categoryFrontendId}&pageSize=50`,
    )
    const items: { status: string }[] = res.body.data.items
    expect(items.every((a) => a.status === 'PUBLISHED')).toBe(true)
  })

  it('非法筛选参数 → 400', async () => {
    const res = await request(app).get('/api/articles?categoryId=abc')
    expect(res.status).toBe(400)
  })

  it('我的文章支持分类筛选', async () => {
    await createArticle(tokenA, { categoryId: categoryFrontendId })
    const res = await request(app)
      .get(`/api/articles/my?categoryId=${categoryFrontendId}`)
      .set(auth(tokenA))
    expect(res.status).toBe(200)
    const items: { authorId: number; category: { id: number } | null }[] = res.body.data.items
    expect(items.length).toBeGreaterThanOrEqual(1)
    expect(items.every((a) => a.authorId === userAId)).toBe(true)
    expect(items.every((a) => a.category !== null && a.category.id === categoryFrontendId)).toBe(
      true,
    )
  })
})
