import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import app from '../src/app.js'
import { prisma } from '../src/config/database.js'
import { signToken } from '../src/utils/jwt.js'

// 测试用户名加时间戳避免与真实数据冲突
const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`
const username = `test_user_${suffix}`
const email = `test_${suffix}@example.com`
const password = 'password123'

let userId: bigint | null = null
let token = ''

beforeAll(async () => {
  // 确保测试环境干净
  await prisma.user.deleteMany({ where: { username } })
})

afterAll(async () => {
  // 只清理本测试创建的数据
  if (userId) {
    await prisma.user.deleteMany({ where: { id: userId } })
  }
  await prisma.$disconnect()
})

describe('POST /api/auth/register', () => {
  it('注册成功 → 201，返回 id 和 username', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username,
      email,
      password,
    })
    expect(res.status).toBe(201)
    expect(res.body.success).toBe(true)
    expect(res.body.data.username).toBe(username)
    expect(res.body.data.id).toBeGreaterThan(0)
    userId = BigInt(res.body.data.id)
  })

  it('密码哈希存储，数据库中无明文密码', async () => {
    const user = await prisma.user.findUnique({ where: { id: userId! } })
    expect(user).not.toBeNull()
    expect(user!.passwordHash).not.toBe(password)
    expect(user!.passwordHash.startsWith('$2b$')).toBe(true)
  })

  it('重复用户名 → 409', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username,
      password,
    })
    expect(res.status).toBe(409)
    expect(res.body.success).toBe(false)
  })

  it('重复邮箱 → 409', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: `other_${suffix}`,
      email,
      password,
    })
    expect(res.status).toBe(409)
  })

  it('用户名过短 → 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: 'a',
      password,
    })
    expect(res.status).toBe(400)
  })

  it('密码不足 8 位 → 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: `short_${suffix}`,
      password: '123',
    })
    expect(res.status).toBe(400)
  })

  it('非法邮箱格式 → 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: `bademail_${suffix}`,
      email: 'not-an-email',
      password,
    })
    expect(res.status).toBe(400)
  })

  it('缺少必填字段 → 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email,
    })
    expect(res.status).toBe(400)
  })
})

describe('POST /api/auth/login', () => {
  it('用户名登录成功 → 200，返回 token 和用户信息', async () => {
    const res = await request(app).post('/api/auth/login').send({
      username,
      password,
    })
    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(typeof res.body.data.token).toBe('string')
    expect(res.body.data.user.username).toBe(username)
    expect(res.body.data.user.role).toBe('USER')
    token = res.body.data.token
  })

  it('邮箱登录成功 → 200', async () => {
    const res = await request(app).post('/api/auth/login').send({
      username: email,
      password,
    })
    expect(res.status).toBe(200)
    expect(res.body.data.user.username).toBe(username)
  })

  it('密码错误 → 401，统一提示不泄露具体原因', async () => {
    const res = await request(app).post('/api/auth/login').send({
      username,
      password: 'wrong-password',
    })
    expect(res.status).toBe(401)
    expect(res.body.message).toBe('用户名或密码错误')
  })

  it('用户不存在 → 401，提示与密码错误一致（防账号枚举）', async () => {
    const res = await request(app).post('/api/auth/login').send({
      username: `no_such_user_${suffix}`,
      password,
    })
    expect(res.status).toBe(401)
    expect(res.body.message).toBe('用户名或密码错误')
  })

  it('空参数 → 400', async () => {
    const res = await request(app).post('/api/auth/login').send({})
    expect(res.status).toBe(400)
  })
})

describe('GET /api/auth/me', () => {
  it('未携带 token → 401', async () => {
    const res = await request(app).get('/api/auth/me')
    expect(res.status).toBe(401)
    expect(res.body.success).toBe(false)
  })

  it('无效 token → 401', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid-token')
    expect(res.status).toBe(401)
  })

  it('有效 token → 200，返回当前用户信息', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data.username).toBe(username)
    expect(res.body.data.email).toBe(email)
    expect(res.body.data.role).toBe('USER')
    expect(res.body.data.createdAt).toBeTruthy()
  })

  it('token 指向已删除用户 → 401', async () => {
    // 直接签发一个指向不存在用户的 token 验证边界
    const fakeToken = signToken({ userId: 99999999, username: 'ghost', role: 'USER' })
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${fakeToken}`)
    expect(res.status).toBe(401)
  })
})
