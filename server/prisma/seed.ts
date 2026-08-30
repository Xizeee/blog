import { PrismaClient } from '@prisma/client'

// PRD 5.13：分类管理先采用数据库初始化数据，后续再增加管理员维护能力
const prisma = new PrismaClient()

const CATEGORIES = [
  { name: '前端', slug: 'frontend' },
  { name: '后端', slug: 'backend' },
  { name: 'Linux', slug: 'linux' },
  { name: 'AI', slug: 'ai' },
  { name: '数据库', slug: 'database' },
  { name: '随笔', slug: 'essay' },
]

async function main(): Promise<void> {
  for (const category of CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: { name: category.name },
      create: category,
    })
  }
  console.log(`已初始化 ${CATEGORIES.length} 个分类`)
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
