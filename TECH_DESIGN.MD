# TECH_DESIGN.md

# 博客系统技术设计文档

> 文档版本：v1.0  
> 文档类型：技术设计文档（Technical Design）  
> 项目类型：前后端分离博客系统  
> 开发模式：Vibe Coding / AI Agent 协作开发

---

# 1. 技术栈选择

## 1.1 总体技术架构

系统采用前后端分离架构：

```text
┌─────────────────────────────────────────────────────┐
│                     Browser                         │
│                                                     │
│  React + TypeScript + Vite + Tailwind CSS          │
└───────────────────────┬─────────────────────────────┘
                        │
                        │ HTTP / JSON
                        │ JWT
                        ▼
┌─────────────────────────────────────────────────────┐
│                    Backend API                      │
│                                                     │
│         Node.js + Express + TypeScript             │
│                                                     │
│  Router → Middleware → Controller → Service        │
└───────────────────────┬─────────────────────────────┘
                        │
                        │ ORM
                        ▼
┌─────────────────────────────────────────────────────┐
│                     MySQL                           │
│                                                     │
│ Users / Articles / Categories / Tags / ArticleTags │
└─────────────────────────────────────────────────────┘
```

---

## 1.2 前端技术栈

### React

用途：

- 构建用户界面
- 组件化开发
- 管理页面状态
- 实现文章编辑器、文章列表、用户中心等功能

选择 React 的原因：

- 组件化能力成熟
- TypeScript 支持良好
- 生态完善
- 适合中小型 SPA 项目
- 后续扩展评论、点赞、后台管理等功能较方便

---

### TypeScript

用途：

- 类型定义
- API 数据类型约束
- React Props 类型约束
- 状态类型约束
- 表单数据类型约束

项目原则：

```text
禁止无意义使用 any
优先使用 interface / type
API Request / Response 必须定义类型
```

例如：

```ts
export interface Article {
  id: number
  title: string
  summary?: string
  content: string
  coverImage?: string
  authorId: number
  categoryId?: number
  createdAt: string
  updatedAt: string
}
```

---

### Vite

用途：

- 开发服务器
- 前端项目构建
- TypeScript 编译支持
- 环境变量管理

优势：

- 启动速度快
- 配置简单
- React + TypeScript 支持成熟

---

### Tailwind CSS

用途：

- 页面布局
- 响应式设计
- 表单样式
- 文章卡片
- Markdown 阅读区域
- 登录 / 注册页面

项目原则：

```text
优先使用 Tailwind Utility Class
避免大量编写全局 CSS
复杂组件允许抽离 class
保持 UI 风格统一
```

---

### React Router

用于前端路由管理：

```text
/
 /login
 /register
 /articles/:id
 /write
 /articles/:id/edit
 /my/articles
 /categories/:id
 /tags/:id
```

需要实现：

- 公共路由
- 登录状态路由
- 页面跳转
- 参数获取
- 404 页面

---

### Axios

统一处理 HTTP 请求。

建议封装 Axios Instance：

```ts
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 10000,
})
```

统一处理：

- Base URL
- Timeout
- JWT 注入
- 401
- 403
- 统一错误处理

---

### Zustand

用于轻量级全局状态管理。

主要用于：

```text
Auth State
├── user
├── token
├── isAuthenticated
├── login()
├── logout()
└── restoreSession()
```

不建议将文章列表、文章详情等所有数据都放进全局 Store。

原则：

```text
页面数据 → 页面 / Hook 管理
认证状态 → Zustand
跨页面共享状态 → Zustand
```

---

## 1.3 Markdown 技术栈

推荐：

```text
react-markdown
remark-gfm
rehype-highlight
```

用途：

### react-markdown

负责将 Markdown 转换为 React 元素。

### remark-gfm

支持 GitHub Flavored Markdown：

- Table
- Task List
- Strikethrough
- 自动链接

### rehype-highlight

实现代码高亮。

---

## 1.4 后端技术栈

### Node.js

作为后端 JavaScript Runtime。

用途：

- HTTP Server
- REST API
- 数据库访问
- JWT 认证
- 业务逻辑处理

---

### Express

用于构建 REST API。

推荐结构：

```text
Request
  ↓
Router
  ↓
Middleware
  ↓
Controller
  ↓
Service
  ↓
ORM
  ↓
MySQL
```

---

### TypeScript

后端同样使用 TypeScript。

原因：

- 前后端类型体系统一
- 降低运行时错误
- 提高重构安全性
- 方便 AI Agent 理解代码结构

---

### Prisma

推荐 Prisma 作为 ORM。

原因：

- TypeScript 支持优秀
- Schema 定义清晰
- Migration 方便
- 类型自动生成
- 对关系模型支持较好
- 适合本项目的数据规模

典型查询：

```ts
const articles = await prisma.article.findMany({
  where: {
    status: "PUBLISHED",
  },
  skip,
  take: pageSize,
  orderBy: {
    createdAt: "desc",
  },
})
```

---

### JWT

用于用户身份认证。

登录成功：

```text
Username + Password
       ↓
验证用户
       ↓
生成 JWT
       ↓
返回 Token
```

后续请求：

```http
Authorization: Bearer <token>
```

服务器验证 JWT 后获取当前用户身份。

---

### bcrypt

用于密码哈希。

注册：

```text
原始密码
   ↓
bcrypt hash
   ↓
passwordHash
   ↓
数据库
```

登录：

```text
输入密码
   ↓
bcrypt compare
   ↓
验证结果
```

禁止保存明文密码。

---

### Zod

用于 API 参数验证。

例如：

```ts
const createArticleSchema = z.object({
  title: z.string().min(1).max(200),
  summary: z.string().max(500).optional(),
  content: z.string().min(1),
  coverImage: z.string().url().optional(),
  categoryId: z.number().optional(),
})
```

---

# 2. 项目结构

推荐使用 Monorepo 风格的简单目录：

```text
blog-system/
├── client/
├── server/
├── docs/
├── .gitignore
├── README.md
└── package.json
```

---

# 2.1 前端项目结构

```text
client/
├── public/
│   └── favicon.ico
│
├── src/
│   ├── assets/
│   │
│   ├── components/
│   │   ├── common/
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── Loading.tsx
│   │   │   └── EmptyState.tsx
│   │   │
│   │   ├── layout/
│   │   │   ├── Header.tsx
│   │   │   ├── Footer.tsx
│   │   │   └── MainLayout.tsx
│   │   │
│   │   ├── article/
│   │   │   ├── ArticleCard.tsx
│   │   │   ├── ArticleList.tsx
│   │   │   ├── ArticleMeta.tsx
│   │   │   └── ArticleEditor.tsx
│   │   │
│   │   ├── markdown/
│   │   │   ├── MarkdownEditor.tsx
│   │   │   └── MarkdownPreview.tsx
│   │   │
│   │   └── pagination/
│   │       └── Pagination.tsx
│   │
│   ├── pages/
│   │   ├── Home/
│   │   │   └── HomePage.tsx
│   │   │
│   │   ├── Login/
│   │   │   └── LoginPage.tsx
│   │   │
│   │   ├── Register/
│   │   │   └── RegisterPage.tsx
│   │   │
│   │   ├── ArticleDetail/
│   │   │   └── ArticleDetailPage.tsx
│   │   │
│   │   ├── ArticleEditor/
│   │   │   └── ArticleEditorPage.tsx
│   │   │
│   │   ├── MyArticles/
│   │   │   └── MyArticlesPage.tsx
│   │   │
│   │   ├── Category/
│   │   │   └── CategoryPage.tsx
│   │   │
│   │   └── Tag/
│   │       └── TagPage.tsx
│   │
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useArticles.ts
│   │   └── useDebounce.ts
│   │
│   ├── services/
│   │   ├── api.ts
│   │   ├── auth.ts
│   │   ├── articles.ts
│   │   ├── categories.ts
│   │   └── tags.ts
│   │
│   ├── stores/
│   │   └── auth.store.ts
│   │
│   ├── router/
│   │   └── index.tsx
│   │
│   ├── types/
│   │   ├── user.ts
│   │   ├── article.ts
│   │   ├── category.ts
│   │   ├── tag.ts
│   │   └── api.ts
│   │
│   ├── utils/
│   │   ├── storage.ts
│   │   ├── date.ts
│   │   └── validation.ts
│   │
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
│
├── .env
├── .env.example
├── package.json
├── tsconfig.json
├── vite.config.ts
└── tailwind.config.js
```

---

# 2.2 后端项目结构

```text
server/
├── src/
│   ├── config/
│   │   ├── env.ts
│   │   └── database.ts
│   │
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   ├── article.controller.ts
│   │   ├── category.controller.ts
│   │   └── tag.controller.ts
│   │
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── article.service.ts
│   │   ├── category.service.ts
│   │   └── tag.service.ts
│   │
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   ├── article.routes.ts
│   │   ├── category.routes.ts
│   │   └── tag.routes.ts
│   │
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   ├── error.middleware.ts
│   │   ├── validation.middleware.ts
│   │   └── not-found.middleware.ts
│   │
│   ├── schemas/
│   │   ├── auth.schema.ts
│   │   ├── article.schema.ts
│   │   ├── category.schema.ts
│   │   └── tag.schema.ts
│   │
│   ├── utils/
│   │   ├── jwt.ts
│   │   ├── password.ts
│   │   ├── pagination.ts
│   │   └── response.ts
│   │
│   ├── types/
│   │   ├── auth.ts
│   │   ├── article.ts
│   │   └── express.d.ts
│   │
│   ├── app.ts
│   └── server.ts
│
├── prisma/
│   ├── schema.prisma
│   └── migrations/
│
├── tests/
│   ├── auth.test.ts
│   ├── article.test.ts
│   └── category.test.ts
│
├── .env
├── .env.example
├── package.json
├── tsconfig.json
└── eslint.config.js
```

---

# 2.3 分层架构

后端严格采用分层结构：

```text
HTTP Request
     │
     ▼
   Router
     │
     ▼
 Middleware
     │
     ▼
 Controller
     │
     ▼
 Service
     │
     ▼
   Prisma
     │
     ▼
   MySQL
```

职责定义：

### Router

负责：

- URL
- HTTP Method
- Middleware 组合

不处理业务逻辑。

### Middleware

负责：

- JWT
- 参数验证
- 错误处理
- 权限基础判断

### Controller

负责：

- 接收 Request
- 调用 Service
- 返回 Response

Controller 不应该包含复杂业务逻辑。

### Service

负责：

- 业务逻辑
- 数据处理
- 权限判断
- 事务协调

### Prisma

负责：

- 数据库访问
- 查询
- 创建
- 更新
- 删除
- Transaction

---

# 3. 数据模型

# 3.1 数据库总体关系

```text
┌──────────────┐
│    users     │
└──────┬───────┘
       │ 1
       │
       │ N
┌──────▼───────┐
│   articles   │
└───┬──────┬───┘
    │      │
    │      │ N
    │      ▼
    │  ┌──────────────┐
    │  │ article_tags │
    │  └──────┬───────┘
    │         │
    │         │ N
    │         ▼
    │    ┌─────────┐
    │    │  tags   │
    │    └─────────┘
    │
    │ N
    │
    │ 1
    ▼
┌──────────────┐
│  categories  │
└──────────────┘
```

---

# 3.2 Users 表

表名：

```text
users
```

字段：

| 字段 | 类型 | 约束 | 说明 |
|---|---|---|---|
| id | BIGINT | PK | 用户 ID |
| username | VARCHAR(50) | UNIQUE | 用户名 |
| email | VARCHAR(255) | UNIQUE | 邮箱 |
| password_hash | VARCHAR(255) | NOT NULL | 密码哈希 |
| role | VARCHAR(20) | NOT NULL | 用户角色 |
| created_at | DATETIME | NOT NULL | 创建时间 |
| updated_at | DATETIME | NOT NULL | 更新时间 |

推荐角色：

```text
USER
ADMIN
```

---

# 3.3 Articles 表

表名：

```text
articles
```

字段：

| 字段 | 类型 | 约束 | 说明 |
|---|---|---|---|
| id | BIGINT | PK | 文章 ID |
| title | VARCHAR(200) | NOT NULL | 标题 |
| summary | VARCHAR(500) | NULL | 摘要 |
| content | LONGTEXT | NOT NULL | Markdown 原文 |
| cover_image | VARCHAR(1000) | NULL | 封面地址 |
| status | VARCHAR(20) | NOT NULL | 文章状态 |
| author_id | BIGINT | FK | 作者 |
| category_id | BIGINT | FK NULL | 分类 |
| created_at | DATETIME | NOT NULL | 创建时间 |
| updated_at | DATETIME | NOT NULL | 修改时间 |

状态：

```text
DRAFT
PUBLISHED
```

---

# 3.4 Categories 表

表名：

```text
categories
```

字段：

| 字段 | 类型 | 约束 | 说明 |
|---|---|---|---|
| id | BIGINT | PK | 分类 ID |
| name | VARCHAR(50) | UNIQUE | 分类名称 |
| slug | VARCHAR(100) | UNIQUE | URL 标识 |
| created_at | DATETIME | NOT NULL | 创建时间 |
| updated_at | DATETIME | NOT NULL | 更新时间 |

---

# 3.5 Tags 表

表名：

```text
tags
```

字段：

| 字段 | 类型 | 约束 | 说明 |
|---|---|---|---|
| id | BIGINT | PK | 标签 ID |
| name | VARCHAR(50) | UNIQUE | 标签名称 |
| slug | VARCHAR(100) | UNIQUE | URL 标识 |
| created_at | DATETIME | NOT NULL | 创建时间 |
| updated_at | DATETIME | NOT NULL | 更新时间 |

---

# 3.6 ArticleTags 表

表名：

```text
article_tags
```

字段：

| 字段 | 类型 | 约束 | 说明 |
|---|---|---|---|
| article_id | BIGINT | FK | 文章 ID |
| tag_id | BIGINT | FK | 标签 ID |

联合主键：

```text
PRIMARY KEY (article_id, tag_id)
```

防止重复关联。

---

# 3.7 Prisma Schema 设计

建议：

```prisma
enum UserRole {
  USER
  ADMIN
}

enum ArticleStatus {
  DRAFT
  PUBLISHED
}

model User {
  id           BigInt    @id @default(autoincrement())
  username     String    @unique @db.VarChar(50)
  email        String?   @unique @db.VarChar(255)
  passwordHash String    @map("password_hash") @db.VarChar(255)
  role         UserRole  @default(USER)
  articles     Article[]
  createdAt    DateTime  @default(now()) @map("created_at")
  updatedAt    DateTime  @updatedAt @map("updated_at")
}

model Article {
  id          BigInt         @id @default(autoincrement())
  title       String         @db.VarChar(200)
  summary     String?        @db.VarChar(500)
  content     String         @db.LongText
  coverImage  String?        @map("cover_image") @db.VarChar(1000)
  status      ArticleStatus  @default(PUBLISHED)

  authorId    BigInt         @map("author_id")
  categoryId  BigInt?        @map("category_id")

  author      User           @relation(fields: [authorId], references: [id])
  category    Category?      @relation(fields: [categoryId], references: [id])
  tags        ArticleTag[]

  createdAt   DateTime       @default(now()) @map("created_at")
  updatedAt   DateTime       @updatedAt @map("updated_at")

  @@index([authorId])
  @@index([categoryId])
  @@index([createdAt])
  @@index([status])
}

model Category {
  id         BigInt    @id @default(autoincrement())
  name       String    @unique @db.VarChar(50)
  slug       String    @unique @db.VarChar(100)
  articles   Article[]
  createdAt  DateTime  @default(now()) @map("created_at")
  updatedAt  DateTime  @updatedAt @map("updated_at")
}

model Tag {
  id         BigInt       @id @default(autoincrement())
  name       String       @unique @db.VarChar(50)
  slug       String       @unique @db.VarChar(100)
  articles   ArticleTag[]
  createdAt  DateTime     @default(now()) @map("created_at")
  updatedAt  DateTime     @updatedAt @map("updated_at")
}

model ArticleTag {
  articleId BigInt  @map("article_id")
  tagId     BigInt  @map("tag_id")

  article   Article @relation(fields: [articleId], references: [id], onDelete: Cascade)
  tag       Tag     @relation(fields: [tagId], references: [id], onDelete: Cascade)

  @@id([articleId, tagId])
}
```

---

# 4. 关键技术点

# 4.1 JWT 认证机制

认证流程：

```text
POST /api/auth/login
        │
        ▼
验证账号密码
        │
        ▼
bcrypt.compare()
        │
        ▼
生成 JWT
        │
        ▼
返回 Token
```

后续请求：

```text
Authorization: Bearer <JWT>
```

Middleware：

```text
Request
  ↓
读取 Authorization
  ↓
验证 JWT
  ↓
解析 userId
  ↓
挂载 req.user
  ↓
Controller
```

Express 类型可以扩展：

```ts
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: bigint
        username: string
        role: string
      }
    }
  }
}
```

---

# 4.2 文章所有权控制

文章编辑与删除不能只做登录校验。

必须执行：

```text
当前用户
   ↓
查询文章
   ↓
判断 article.authorId
   ↓
是否等于 currentUser.id
```

伪代码：

```ts
if (article.authorId !== currentUser.id) {
  throw new ForbiddenError("无权限操作该文章")
}
```

管理员可以拥有额外权限：

```ts
if (
  article.authorId !== currentUser.id &&
  currentUser.role !== "ADMIN"
) {
  throw new ForbiddenError()
}
```

---

# 4.3 Markdown 安全渲染

数据库只保存 Markdown 原文：

```text
Markdown
   ↓
MySQL LONGTEXT
```

前端：

```text
Markdown
   ↓
react-markdown
   ↓
remark-gfm
   ↓
rehype-highlight
   ↓
React UI
```

必须重点防范：

```text
XSS
恶意 HTML
恶意 URL
```

原则：

```text
禁止直接使用 dangerouslySetInnerHTML
```

除非内容经过严格安全过滤。

---

# 4.4 文章搜索

API：

```http
GET /api/articles?keyword=React&page=1&pageSize=10
```

查询条件：

```text
status = PUBLISHED
AND
(
  title LIKE '%keyword%'
  OR
  summary LIKE '%keyword%'
)
```

小规模数据可以使用：

```sql
LIKE
```

当数据规模增大后，可以升级为：

```text
MySQL FULLTEXT
```

当前 MVP 优先使用简单方案。

---

# 4.5 分页

请求：

```http
GET /api/articles?page=1&pageSize=10
```

参数：

```text
page = 1
pageSize = 10
```

计算：

```ts
skip = (page - 1) * pageSize
take = pageSize
```

返回：

```json
{
  "items": [],
  "pagination": {
    "page": 1,
    "pageSize": 10,
    "total": 100,
    "totalPages": 10
  }
}
```

必须对分页参数设置限制：

```text
page >= 1
1 <= pageSize <= 50
```

防止恶意请求过大数据量。

---

# 4.6 事务处理

涉及多个表同时修改时使用数据库事务。

例如发布文章并绑定标签：

```text
创建 Article
      ↓
创建 ArticleTag
      ↓
全部成功
```

如果其中一步失败：

```text
ROLLBACK
```

Prisma：

```ts
await prisma.$transaction(async (tx) => {
  const article = await tx.article.create(...)
  
  await tx.articleTag.createMany(...)
  
  return article
})
```

---

# 4.7 标签多对多关系处理

前端提交：

```json
{
  "title": "React 入门",
  "tagIds": [1, 2, 3]
}
```

后端：

```text
删除旧 ArticleTag
       ↓
创建新的 ArticleTag
```

编辑文章时，必须保证标签关系与当前表单状态一致。

---

# 4.8 图片封面设计

第一版本：

```text
封面 URL
```

直接保存：

```text
articles.cover_image
```

例如：

```text
https://example.com/images/react.jpg
```

后续扩展：

```text
Browser
   ↓
Upload API
   ↓
Object Storage
   ↓
CDN
   ↓
Image URL
   ↓
Article
```

第一版本不建议为了上传图片引入复杂对象存储系统。

---

# 4.9 API 统一响应

推荐：

```ts
interface ApiResponse<T> {
  success: boolean
  data: T | null
  message: string
}
```

成功：

```json
{
  "success": true,
  "data": {},
  "message": "操作成功"
}
```

失败：

```json
{
  "success": false,
  "data": null,
  "message": "文章不存在"
}
```

分页 API：

```json
{
  "success": true,
  "data": {
    "items": [],
    "pagination": {
      "page": 1,
      "pageSize": 10,
      "total": 20,
      "totalPages": 2
    }
  },
  "message": "获取成功"
}
```

---

# 4.10 错误处理机制

后端使用统一错误处理 Middleware：

```text
Controller / Service
        ↓
throw Error
        ↓
Error Middleware
        ↓
统一 HTTP Response
```

自定义错误：

```ts
class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message)
  }
}
```

常见错误：

```text
400 Bad Request
401 Unauthorized
403 Forbidden
404 Not Found
409 Conflict
500 Internal Server Error
```

禁止将数据库内部错误直接返回给前端。

---

# 4.11 前端认证状态

推荐：

```text
Zustand
  ↓
authStore
  ├── user
  ├── token
  ├── login
  ├── logout
  └── restoreSession
```

登录成功：

```text
API Login
   ↓
保存 Token
   ↓
保存 User
   ↓
更新 authStore
   ↓
跳转首页
```

退出：

```text
logout()
  ↓
清除 Token
  ↓
清除 User
  ↓
跳转首页
```

---

# 4.12 路由权限控制

前端可以实现：

```text
ProtectedRoute
```

逻辑：

```text
访问 /write
    ↓
是否登录？
    ↓
否 → /login
    ↓
是
    ↓
显示页面
```

需要注意：

> 前端路由保护仅用于改善用户体验，真正的权限控制必须由后端完成。

---

# 4.13 API 请求封装

不允许在每个组件中直接大量编写 Axios 请求。

推荐：

```text
components / pages
        ↓
services
        ↓
api instance
```

例如：

```ts
export const getArticles = (params: ArticleQueryParams) => {
  return api.get<ArticleListResponse>("/articles", {
    params,
  })
}
```

组件：

```ts
const result = await getArticles({
  page: 1,
  pageSize: 10,
})
```

---

# 4.14 搜索防抖

用户输入搜索关键字时，可以使用 Debounce。

例如：

```text
用户输入：
R
Re
Rea
Reac
React
```

不要请求 5 次接口。

通过：

```text
Debounce 300~500ms
```

最终只发送一次请求。

---

# 4.15 数据库索引

必须考虑以下索引：

```text
users.username
users.email

articles.author_id
articles.category_id
articles.created_at
articles.status

tags.name
tags.slug

categories.name
categories.slug
```

文章首页主要查询：

```text
WHERE status = PUBLISHED
ORDER BY created_at DESC
LIMIT ...
```

因此需要关注 `status` 与 `created_at` 的组合查询性能。

---

# 4.16 环境变量管理

开发环境：

```env
NODE_ENV=development
PORT=3000
DATABASE_URL=mysql://root:password@localhost:3306/blog
JWT_SECRET=change-me
JWT_EXPIRES_IN=7d
```

前端：

```env
VITE_API_BASE_URL=http://localhost:3000/api
```

原则：

```text
.env
```

必须加入：

```text
.gitignore
```

只提交：

```text
.env.example
```

---

# 4.17 CORS

开发环境：

```text
http://localhost:5173
```

生产环境：

```text
https://your-domain.com
```

后端不能长期设置：

```text
Access-Control-Allow-Origin: *
```

尤其当认证机制涉及 Cookie 时，更需要严格控制来源。

---

# 4.18 日志

后端至少记录：

```text
HTTP Method
URL
Status Code
Response Time
Error
```

开发环境可以使用：

```text
morgan
```

生产环境建议进一步统一日志格式。

禁止日志输出：

```text
密码
JWT Secret
完整 Token
数据库密码
```

---

# 4.19 安全策略

项目必须执行：

```text
密码哈希
JWT 鉴权
输入校验
SQL Injection 防护
XSS 防护
CORS
错误信息脱敏
权限校验
请求参数限制
```

可以进一步加入：

```text
Helmet
Rate Limit
```

用于增强 Express 安全性。

---

# 4.20 性能策略

第一版本重点优化：

```text
数据库分页
数据库索引
API 分页
图片限制
搜索参数限制
前端按需加载
代码拆分
```

对于文章首页：

```text
禁止一次性读取全部文章
```

必须使用：

```text
page
pageSize
```

---

# 5. API 技术设计

## 5.1 Auth API

### 注册

```http
POST /api/auth/register
```

Request：

```json
{
  "username": "admin",
  "email": "admin@example.com",
  "password": "12345678"
}
```

Response：

```json
{
  "success": true,
  "data": {
    "id": 1,
    "username": "admin"
  },
  "message": "注册成功"
}
```

---

### 登录

```http
POST /api/auth/login
```

Response：

```json
{
  "success": true,
  "data": {
    "token": "JWT_TOKEN",
    "user": {
      "id": 1,
      "username": "admin",
      "role": "USER"
    }
  },
  "message": "登录成功"
}
```

---

### 当前用户

```http
GET /api/auth/me
Authorization: Bearer <token>
```

---

# 5.2 Article API

### 获取文章列表

```http
GET /api/articles
```

参数：

```text
page
pageSize
keyword
categoryId
tagId
```

---

### 获取文章详情

```http
GET /api/articles/:id
```

---

### 创建文章

```http
POST /api/articles
Authorization: Bearer <token>
```

---

### 编辑文章

```http
PUT /api/articles/:id
Authorization: Bearer <token>
```

---

### 删除文章

```http
DELETE /api/articles/:id
Authorization: Bearer <token>
```

---

### 获取我的文章

```http
GET /api/articles/my
Authorization: Bearer <token>
```

---

# 6. 前后端数据流

## 发布文章

```text
React Form
    ↓
表单校验
    ↓
articleService
    ↓
Axios
    ↓
POST /api/articles
    ↓
JWT Middleware
    ↓
Validation
    ↓
Article Controller
    ↓
Article Service
    ↓
Prisma
    ↓
MySQL
    ↓
返回 Article
    ↓
前端跳转详情页
```

---

## 首页查询

```text
HomePage
   ↓
getArticles()
   ↓
GET /api/articles?page=1&pageSize=10
   ↓
Article Controller
   ↓
Article Service
   ↓
Prisma
   ↓
MySQL
   ↓
分页结果
   ↓
ArticleList
   ↓
ArticleCard
```

---

# 7. 测试策略

## 前端

推荐：

```text
Vitest
React Testing Library
```

测试：

```text
登录
注册
文章列表
搜索
分页
文章编辑
权限页面
```

---

## 后端

推荐：

```text
Vitest / Jest
Supertest
```

测试：

```text
Auth API
Article API
Category API
Tag API
JWT Middleware
权限控制
参数校验
```

---

# 8. 构建与部署

推荐生产结构：

```text
                    Internet
                       │
                       ▼
                    Nginx
                  /        \
                 /          \
                ▼            ▼
        React Static        API
          Files              │
                             ▼
                          Node.js
                             │
                             ▼
                           MySQL
```

前端：

```bash
npm run build
```

生成：

```text
dist/
```

Nginx 提供静态文件。

后端：

```bash
npm run build
npm run start
```

生产环境建议使用：

```text
PM2
```

或容器化部署。

---

# 9. Vibe Coding 开发约束

## 9.1 Agent 修改代码前

必须优先检查：

```text
当前目录结构
package.json
已有类型
已有 Service
已有 API
已有组件
数据库 Schema
环境变量
```

禁止未读取上下文就重复创建模块。

---

## 9.2 数据模型优先

涉及数据库功能时必须遵循：

```text
需求
 ↓
数据模型
 ↓
Prisma Schema
 ↓
Migration
 ↓
Service
 ↓
Controller
 ↓
API
 ↓
前端 Service
 ↓
页面
```

不能先随意写前端假数据再倒推数据库。

---

## 9.3 类型优先

前后端 API 数据结构发生变化时：

```text
API Response
      ↓
TS Type
      ↓
Service
      ↓
Component
```

必须同步更新。

不能出现：

```text
后端字段：coverImage
前端字段：cover
```

这种无明确转换的字段不一致。

---

## 9.4 避免重复代码

Agent 在新增代码前必须搜索已有实现。

优先：

```text
复用
 ↓
抽象
 ↓
扩展
 ↓
最后才是新建
```

不要因为不同页面稍有差异就复制整个组件。

---

## 9.5 修改后的验证

每次较大修改后至少执行：

```bash
npm run lint
npm run typecheck
npm run build
```

后端还需要执行：

```bash
npm test
```

核心功能修改必须验证相关 API。

---

# 10. 技术方案总结

本项目最终技术组合：

```text
Frontend
React
TypeScript
Vite
Tailwind CSS
React Router
Axios
Zustand
React Markdown

Backend
Node.js
Express
TypeScript
Prisma
JWT
bcrypt
Zod

Database
MySQL 8+

Testing
Vitest
React Testing Library
Supertest

Deployment
Nginx
Node.js
PM2
MySQL
```

整体架构：

```text
                    ┌─────────────────────┐
                    │       Browser       │
                    │ React + TypeScript  │
                    └──────────┬──────────┘
                               │
                               │ REST API
                               │ JWT
                               ▼
                    ┌─────────────────────┐
                    │       Express       │
                    │                     │
                    │ Router              │
                    │ Middleware          │
                    │ Controller          │
                    │ Service             │
                    └──────────┬──────────┘
                               │
                               │ Prisma
                               ▼
                    ┌─────────────────────┐
                    │        MySQL        │
                    │                     │
                    │ Users               │
                    │ Articles            │
                    │ Categories          │
                    │ Tags                │
                    │ ArticleTags         │
                    └─────────────────────┘
```

该架构能够满足当前博客系统 MVP 的功能要求，同时为未来增加评论、点赞、收藏、管理员后台、图片上传、文章草稿和数据统计等功能保留扩展空间。