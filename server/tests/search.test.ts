import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import app from '../src/app.js'
import { prisma } from '../src/config/database.js'

// 文章搜索测试：标题/摘要关键词、组合筛选、分页、草稿不可见
const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`
const user = { username: `search_${suffix}`, password: 'password123' }

let token = ''
let userId = 0
let categoryId = 0

// 用唯一关键词构造文章，避免与其他测试数据互相干扰
const KW_TITLE = `搜索标题${suffix}`
const KW_SUMMARY = `搜索摘要${suffix}`
const KW_NONE = `绝不存在的关键词${suffix}`
const TAG_NAME = `搜索标签${suffix}`

function auth(token: string) {
  return { Authorization: `Bearer ${token}` }
}

async function createArticle(
  overrides: Record<string, unknown> = {},
): Promise<{ id: number; [key: string]: unknown }> {
  const res = await request(app)
    .post('/api/articles')
    .set(auth(token))
    .send({
      title: `搜索测试文章 ${Date.now()}`,
      content: '# 内容\n\n正文',
      ...overrides,
    })
  expect(res.status).toBe(201)
  return res.body.data
}

beforeAll(async () => {
  await request(app).post('/api/auth/register').send(user)
  const login = await request(app).post('/api/auth/login').send(user)
  token = login.body.data.token
  userId = login.body.data.user.id

  const category = await prisma.category.create({
    data: { name: `搜索分类${suffix}`, slug: `search-${suffix}` },
  })
  categoryId = Number(category.id)

  await createArticle({ title: `${KW_TITLE}正文`, summary: '普通摘要' })
  await createArticle({ title: '普通标题', summary: `前缀${KW_SUMMARY}后缀` })
})

afterAll(async () => {
  await prisma.article.deleteMany({ where: { authorId: BigInt(userId) } })
  await prisma.tag.deleteMany({ where: { name: TAG_NAME } })
  await prisma.category.deleteMany({ where: { slug: `search-${suffix}` } })
  await prisma.user.deleteMany({ where: { id: BigInt(userId) } })
  await prisma.$disconnect()
})

describe('GET /api/articles?keyword=', () => {
  it('关键词命中标题 → 返回匹配文章', async () => {
    const res = await request(app).get(`/api/articles?keyword=${encodeURIComponent(KW_TITLE)}`)
    expect(res.status).toBe(200)
    expect(res.body.data.pagination.total).toBeGreaterThanOrEqual(1)
    expect(
      res.body.data.items.every((a: { title: string }) => a.title.includes(KW_TITLE)),
    ).toBe(true)
  })

  it('关键词命中摘要 → 返回匹配文章', async () => {
    const res = await request(app).get(`/api/articles?keyword=${encodeURIComponent(KW_SUMMARY)}`)
    expect(res.status).toBe(200)
    expect(res.body.data.pagination.total).toBeGreaterThanOrEqual(1)
    expect(
      res.body.data.items.every(
        (a: { summary: string | null }) => (a.summary ?? '').includes(KW_SUMMARY),
      ),
    ).toBe(true)
  })

  it('无结果 → 空列表，total 为 0', async () => {
    const res = await request(app).get(`/api/articles?keyword=${encodeURIComponent(KW_NONE)}`)
    expect(res.status).toBe(200)
    expect(res.body.data.items).toHaveLength(0)
    expect(res.body.data.pagination.total).toBe(0)
  })

  it('搜索 + 分页 → 参数正常生效', async () => {
    const res = await request(app).get(
      `/api/articles?keyword=${encodeURIComponent('搜索')}&page=1&pageSize=1`,
    )
    expect(res.status).toBe(200)
    expect(res.body.data.pagination).toMatchObject({ page: 1, pageSize: 1 })
    expect(res.body.data.items.length).toBeLessThanOrEqual(1)
  })

  it('搜索 + 分类筛选 → 组合生效', async () => {
    await createArticle({
      title: `${KW_TITLE}分类版`,
      categoryId,
    })

    const res = await request(app).get(
      `/api/articles?keyword=${encodeURIComponent(KW_TITLE)}&categoryId=${categoryId}`,
    )
    expect(res.status).toBe(200)
    const items: { title: string; category: { id: number } | null }[] = res.body.data.items
    expect(items.length).toBeGreaterThanOrEqual(1)
    expect(items.every((a) => a.title.includes(KW_TITLE))).toBe(true)
    expect(items.every((a) => a.category !== null && a.category.id === categoryId)).toBe(true)
  })

  it('搜索 + 标签筛选 → 组合生效', async () => {
    await createArticle({
      title: `${KW_TITLE}标签版`,
      tags: [TAG_NAME],
    })

    const res = await request(app).get(
      `/api/articles?keyword=${encodeURIComponent(KW_TITLE)}&tag=${encodeURIComponent(TAG_NAME)}`,
    )
    expect(res.status).toBe(200)
    const items: { id: number; title: string }[] = res.body.data.items
    expect(items.length).toBeGreaterThanOrEqual(1)
    expect(items.every((a) => a.title.includes(KW_TITLE))).toBe(true)
  })

  it('搜索 + 分类 + 标签 → 三条件组合', async () => {
    await createArticle({
      title: `${KW_TITLE}全条件`,
      categoryId,
      tags: [TAG_NAME],
    })

    const res = await request(app).get(
      `/api/articles?keyword=${encodeURIComponent(KW_TITLE)}&categoryId=${categoryId}&tag=${encodeURIComponent(TAG_NAME)}`,
    )
    expect(res.status).toBe(200)
    const items: { title: string; category: { id: number } | null; tags: { name: string }[] }[] =
      res.body.data.items
    expect(items.length).toBeGreaterThanOrEqual(1)
    expect(
      items.every(
        (a) =>
          a.title.includes(KW_TITLE) &&
          a.category?.id === categoryId &&
          a.tags.some((t) => t.name === TAG_NAME),
      ),
    ).toBe(true)
  })

  it('草稿即使命中关键词也不出现在公开搜索结果', async () => {
    await createArticle({ title: `${KW_TITLE}草稿版`, status: 'DRAFT' })

    const res = await request(app).get(`/api/articles?keyword=${encodeURIComponent(KW_TITLE)}`)
    expect(res.status).toBe(200)
    const items: { status: string; title: string }[] = res.body.data.items
    expect(items.every((a) => a.status === 'PUBLISHED')).toBe(true)
    expect(items.some((a) => a.title.includes('草稿版'))).toBe(false)
  })

  it('空关键词（纯空格）→ 400', async () => {
    const res = await request(app).get('/api/articles?keyword=%20')
    expect(res.status).toBe(400)
  })

  it('超长关键词 → 400', async () => {
    const res = await request(app).get(`/api/articles?keyword=${'a'.repeat(101)}`)
    expect(res.status).toBe(400)
  })

  it('我的文章同样支持关键词搜索（含草稿）', async () => {
    const res = await request(app)
      .get(`/api/articles/my?keyword=${encodeURIComponent(KW_TITLE)}`)
      .set(auth(token))
    expect(res.status).toBe(200)
    const items: { authorId: number; title: string }[] = res.body.data.items
    expect(items.length).toBeGreaterThanOrEqual(1)
    expect(items.every((a) => a.authorId === userId)).toBe(true)
    // 草稿版出现在自己的搜索结果中
    expect(items.some((a) => a.title.includes('草稿版'))).toBe(true)
  })
})
