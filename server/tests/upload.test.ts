import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import app from '../src/app.js'
import { prisma } from '../src/config/database.js'
import { removeImage } from '../src/services/storage.service.js'

// 封面图上传测试：类型/大小校验、鉴权、与文章 CRUD 的集成
const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`
const user = { username: `upload_${suffix}`, password: 'password123' }

let token = ''
let userId = 0
const uploadedUrls: string[] = []

// 1x1 透明 PNG
const PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

function auth(token: string) {
  return { Authorization: `Bearer ${token}` }
}

async function uploadPng(): Promise<string> {
  const res = await request(app)
    .post('/api/uploads/image')
    .set(auth(token))
    .attach('file', PNG_BUFFER, { filename: 'test.png', contentType: 'image/png' })
  expect(res.status).toBe(201)
  uploadedUrls.push(res.body.data.url)
  return res.body.data.url
}

beforeAll(async () => {
  await request(app).post('/api/auth/register').send(user)
  const login = await request(app).post('/api/auth/login').send(user)
  token = login.body.data.token
  userId = login.body.data.user.id
})

afterAll(async () => {
  // 清理本测试上传的文件与数据
  for (const url of uploadedUrls) {
    await removeImage(url)
  }
  await prisma.article.deleteMany({ where: { authorId: BigInt(userId) } })
  await prisma.user.deleteMany({ where: { id: BigInt(userId) } })
  await prisma.$disconnect()
})

describe('POST /api/uploads/image', () => {
  it('未登录上传 → 401', async () => {
    const res = await request(app)
      .post('/api/uploads/image')
      .attach('file', PNG_BUFFER, { filename: 'test.png', contentType: 'image/png' })
    expect(res.status).toBe(401)
  })

  it('正常上传 PNG → 201，返回图片 URL', async () => {
    const res = await request(app)
      .post('/api/uploads/image')
      .set(auth(token))
      .attach('file', PNG_BUFFER, { filename: 'test.png', contentType: 'image/png' })
    expect(res.status).toBe(201)
    expect(res.body.success).toBe(true)
    expect(res.body.data.url).toMatch(/^https?:\/\/.+\/uploads\/.+\.png$/)
    uploadedUrls.push(res.body.data.url)
  })

  it('上传的图片可通过静态路径访问 → 200', async () => {
    const url = await uploadPng()
    // URL 形如 {serverBaseUrl}/uploads/xxx.png，取静态路径部分请求
    const staticPath = new URL(url).pathname
    const res = await request(app).get(staticPath)
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toMatch(/image\//)
  })

  it('非图片类型（text/plain）→ 400', async () => {
    const res = await request(app)
      .post('/api/uploads/image')
      .set(auth(token))
      .attach('file', Buffer.from('hello'), {
        filename: 'test.txt',
        contentType: 'text/plain',
      })
    expect(res.status).toBe(400)
    expect(res.body.message).toBe('只支持 jpg / png / gif / webp 图片')
  })

  it('超大文件（>5MB）→ 400', async () => {
    const res = await request(app)
      .post('/api/uploads/image')
      .set(auth(token))
      .attach('file', Buffer.alloc(6 * 1024 * 1024, 1), {
        filename: 'big.png',
        contentType: 'image/png',
      })
    expect(res.status).toBe(400)
    expect(res.body.message).toBe('图片大小不能超过 5MB')
  })

  it('未附带文件 → 400', async () => {
    const res = await request(app).post('/api/uploads/image').set(auth(token))
    expect(res.status).toBe(400)
  })
})

describe('封面图与文章集成', () => {
  it('创建文章带上传的封面 URL → 保存成功', async () => {
    const coverUrl = await uploadPng()
    const res = await request(app)
      .post('/api/articles')
      .set(auth(token))
      .send({ title: '带封面文章', content: '内容', coverImage: coverUrl })
    expect(res.status).toBe(201)
    expect(res.body.data.coverImage).toBe(coverUrl)
  })

  it('编辑文章替换封面 → 新 URL 生效', async () => {
    const create = await request(app)
      .post('/api/articles')
      .set(auth(token))
      .send({ title: '替换封面', content: '内容', coverImage: await uploadPng() })
    expect(create.status).toBe(201)

    const newUrl = await uploadPng()
    const res = await request(app)
      .put(`/api/articles/${create.body.data.id}`)
      .set(auth(token))
      .send({ coverImage: newUrl })
    expect(res.status).toBe(200)
    expect(res.body.data.coverImage).toBe(newUrl)
  })

  it('编辑文章清除封面（null）→ coverImage 为 null', async () => {
    const create = await request(app)
      .post('/api/articles')
      .set(auth(token))
      .send({ title: '清除封面', content: '内容', coverImage: await uploadPng() })
    expect(create.status).toBe(201)

    const res = await request(app)
      .put(`/api/articles/${create.body.data.id}`)
      .set(auth(token))
      .send({ coverImage: null })
    expect(res.status).toBe(200)
    expect(res.body.data.coverImage).toBeNull()
  })

  it('非法封面 URL → 400', async () => {
    const res = await request(app)
      .post('/api/articles')
      .set(auth(token))
      .send({ title: '测试', content: '内容', coverImage: 'not-a-url' })
    expect(res.status).toBe(400)
  })

  it('他人无法通过上传接口越权（上传本身需登录）→ 401 无 token', async () => {
    const res = await request(app).post('/api/articles').send({
      title: '测试',
      content: '内容',
      coverImage: await uploadPng(),
    })
    expect(res.status).toBe(401)
  })
})
