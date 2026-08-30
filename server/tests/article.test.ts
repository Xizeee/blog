import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import app from '../src/app.js'
import { prisma } from '../src/config/database.js'

// 通过真实注册/登录流程获取 token，覆盖完整认证链路
const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`
const userA = { username: `art_a_${suffix}`, password: 'password123' }
const userB = { username: `art_b_${suffix}`, password: 'password123' }

let tokenA = ''
let tokenB = ''
let userAId = 0
let userBId = 0

function auth(token: string) {
  return { Authorization: `Bearer ${token}` }
}

async function createArticle(
  token: string,
  overrides: Record<string, unknown> = {},
): Promise<{ id: number; [key: string]: unknown }> {
  const res = await request(app)
    .post('/api/articles')
    .set(auth(token))
    .send({
      title: `测试文章 ${Date.now()}`,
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
})

afterAll(async () => {
  // 只清理本测试创建的数据，不影响真实数据
  await prisma.article.deleteMany({
    where: { authorId: { in: [BigInt(userAId), BigInt(userBId)] } },
  })
  await prisma.user.deleteMany({
    where: { id: { in: [BigInt(userAId), BigInt(userBId)] } },
  })
  await prisma.$disconnect()
})

describe('POST /api/articles', () => {
  it('未登录创建 → 401', async () => {
    const res = await request(app).post('/api/articles').send({
      title: '测试',
      content: '内容',
    })
    expect(res.status).toBe(401)
    expect(res.body.success).toBe(false)
  })

  it('登录创建成功 → 201，作者为当前用户', async () => {
    const res = await request(app).post('/api/articles').set(auth(tokenA)).send({
      title: '文章 CRUD 测试',
      summary: '摘要',
      content: '# Hello\n\n世界',
    })
    expect(res.status).toBe(201)
    expect(res.body.success).toBe(true)
    expect(res.body.data.authorId).toBe(userAId)
    expect(res.body.data.author.username).toBe(userA.username)
    expect(res.body.data.status).toBe('PUBLISHED')
  })

  it('缺少 title → 400', async () => {
    const res = await request(app).post('/api/articles').set(auth(tokenA)).send({
      content: '内容',
    })
    expect(res.status).toBe(400)
  })

  it('非法 coverImage → 400', async () => {
    const res = await request(app).post('/api/articles').set(auth(tokenA)).send({
      title: '测试',
      content: '内容',
      coverImage: 'not-a-url',
    })
    expect(res.status).toBe(400)
  })

  it('创建草稿 → status 为 DRAFT', async () => {
    const data = await createArticle(tokenA, { status: 'DRAFT', title: '草稿' })
    expect(data.status).toBe('DRAFT')
  })
})

describe('GET /api/articles', () => {
  it('默认分页 page=1 / pageSize=10', async () => {
    const res = await request(app).get('/api/articles')
    expect(res.status).toBe(200)
    expect(res.body.data.items).toBeInstanceOf(Array)
    expect(res.body.data.pagination).toMatchObject({ page: 1, pageSize: 10 })
    expect(res.body.data.pagination.totalPages).toBeGreaterThanOrEqual(1)
  })

  it('自定义分页参数生效', async () => {
    const res = await request(app).get('/api/articles?page=2&pageSize=2')
    expect(res.status).toBe(200)
    expect(res.body.data.pagination).toMatchObject({ page: 2, pageSize: 2 })
    expect(res.body.data.items.length).toBeLessThanOrEqual(2)
  })

  it('非法页码 page=0 → 400', async () => {
    const res = await request(app).get('/api/articles?page=0')
    expect(res.status).toBe(400)
  })

  it('超大 pageSize=100 → 400', async () => {
    const res = await request(app).get('/api/articles?pageSize=100')
    expect(res.status).toBe(400)
  })

  it('只返回 PUBLISHED 文章，按 createdAt 倒序', async () => {
    const res = await request(app).get('/api/articles?page=1&pageSize=50')
    const items: { status: string; createdAt: string }[] = res.body.data.items
    expect(items.every((a) => a.status === 'PUBLISHED')).toBe(true)

    const dates = items.map((a) => new Date(a.createdAt).getTime())
    const sorted = [...dates].sort((a, b) => b - a)
    expect(dates).toEqual(sorted)
  })
})

describe('GET /api/articles/:id', () => {
  it('查询已发布文章 → 200', async () => {
    const data = await createArticle(tokenA, { title: '详情测试' })
    const res = await request(app).get(`/api/articles/${data.id}`)
    expect(res.status).toBe(200)
    expect(res.body.data.title).toBe('详情测试')
    expect(res.body.data.author.username).toBe(userA.username)
  })

  it('草稿对访客 → 404（不暴露存在性）', async () => {
    const data = await createArticle(tokenA, { status: 'DRAFT' })
    const res = await request(app).get(`/api/articles/${data.id}`)
    expect(res.status).toBe(404)
  })

  it('草稿对其他登录用户 → 404', async () => {
    const data = await createArticle(tokenA, { status: 'DRAFT' })
    const res = await request(app).get(`/api/articles/${data.id}`).set(auth(tokenB))
    expect(res.status).toBe(404)
  })

  it('草稿对作者本人 → 200', async () => {
    const data = await createArticle(tokenA, { status: 'DRAFT', title: '作者草稿' })
    const res = await request(app).get(`/api/articles/${data.id}`).set(auth(tokenA))
    expect(res.status).toBe(200)
    expect(res.body.data.title).toBe('作者草稿')
  })

  it('文章不存在 → 404', async () => {
    const res = await request(app).get('/api/articles/99999999')
    expect(res.status).toBe(404)
  })

  it('非法 ID → 400', async () => {
    const res = await request(app).get('/api/articles/abc')
    expect(res.status).toBe(400)
  })
})

describe('PUT /api/articles/:id', () => {
  it('未登录修改 → 401', async () => {
    const data = await createArticle(tokenA)
    const res = await request(app).put(`/api/articles/${data.id}`).send({ title: '新标题' })
    expect(res.status).toBe(401)
  })

  it('修改自己的文章 → 200', async () => {
    const data = await createArticle(tokenA, { title: '待修改', content: '旧内容' })
    const res = await request(app)
      .put(`/api/articles/${data.id}`)
      .set(auth(tokenA))
      .send({ title: '已修改', content: '新内容' })
    expect(res.status).toBe(200)
    expect(res.body.data.title).toBe('已修改')
    expect(res.body.data.content).toBe('新内容')
  })

  it('修改他人文章 → 403', async () => {
    const data = await createArticle(tokenA, { title: 'A 的文章' })
    const res = await request(app)
      .put(`/api/articles/${data.id}`)
      .set(auth(tokenB))
      .send({ title: '篡改' })
    expect(res.status).toBe(403)
  })

  it('修改不存在的文章 → 404', async () => {
    const res = await request(app)
      .put('/api/articles/99999999')
      .set(auth(tokenA))
      .send({ title: '新标题' })
    expect(res.status).toBe(404)
  })

  it('空更新体 → 400', async () => {
    const data = await createArticle(tokenA)
    const res = await request(app).put(`/api/articles/${data.id}`).set(auth(tokenA)).send({})
    expect(res.status).toBe(400)
  })
})

describe('DELETE /api/articles/:id', () => {
  it('未登录删除 → 401', async () => {
    const data = await createArticle(tokenA)
    const res = await request(app).delete(`/api/articles/${data.id}`)
    expect(res.status).toBe(401)
  })

  it('删除他人文章 → 403 且文章仍存在', async () => {
    const data = await createArticle(tokenA, { title: '受保护' })
    const res = await request(app).delete(`/api/articles/${data.id}`).set(auth(tokenB))
    expect(res.status).toBe(403)

    const still = await request(app).get(`/api/articles/${data.id}`)
    expect(still.status).toBe(200)
  })

  it('删除不存在的文章 → 404', async () => {
    const res = await request(app).delete('/api/articles/99999999').set(auth(tokenA))
    expect(res.status).toBe(404)
  })

  it('删除自己的文章 → 200，之后详情 404', async () => {
    const data = await createArticle(tokenA, { title: '即将删除' })
    const res = await request(app).delete(`/api/articles/${data.id}`).set(auth(tokenA))
    expect(res.status).toBe(200)

    const gone = await request(app).get(`/api/articles/${data.id}`)
    expect(gone.status).toBe(404)
  })
})

describe('GET /api/articles/my', () => {
  it('未登录 → 401', async () => {
    const res = await request(app).get('/api/articles/my')
    expect(res.status).toBe(401)
  })

  it('只返回当前用户的文章（含草稿）', async () => {
    const mine = await createArticle(tokenA, { status: 'DRAFT', title: '我的草稿' })
    await createArticle(tokenB, { title: 'B 的文章' })

    const res = await request(app).get('/api/articles/my').set(auth(tokenA))
    expect(res.status).toBe(200)
    const items: { authorId: number; status: string }[] = res.body.data.items
    expect(items.length).toBeGreaterThanOrEqual(1)
    expect(items.every((a) => a.authorId === userAId)).toBe(true)
    // 草稿出现在自己的列表中
    expect(items.some((a) => a.status === 'DRAFT')).toBe(true)
    expect(res.body.data.items.some((a: { id: number }) => a.id === mine.id)).toBe(true)
  })

  it('支持分页参数', async () => {
    const res = await request(app).get('/api/articles/my?page=1&pageSize=1').set(auth(tokenA))
    expect(res.status).toBe(200)
    expect(res.body.data.pagination).toMatchObject({ page: 1, pageSize: 1 })
    expect(res.body.data.items.length).toBeLessThanOrEqual(1)
  })
})
