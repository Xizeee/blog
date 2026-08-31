interface PaginationProps {
  page: number
  totalPages: number
  onChange: (page: number) => void
}

// 分页：上一页 / 极简数字页码 / 下一页，当前页黑底白字，其余纯文字
export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) return null

  const pages: number[] = []
  for (let i = 1; i <= totalPages; i++) {
    pages.push(i)
  }

  return (
    <nav className="flex flex-wrap items-center justify-center gap-1" aria-label="分页">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className="rounded-sm px-3 py-1.5 text-sm text-muted hover:text-text disabled:cursor-not-allowed disabled:opacity-40"
      >
        ← 上一页
      </button>
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onChange(p)}
          aria-current={p === page ? 'page' : undefined}
          className={
            p === page
              ? 'min-w-[2rem] rounded-sm bg-text py-1.5 text-sm tabular-nums text-background'
              : 'min-w-[2rem] rounded-sm py-1.5 text-sm text-muted tabular-nums hover:text-text'
          }
        >
          {p}
        </button>
      ))}
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
        className="rounded-sm px-3 py-1.5 text-sm text-muted hover:text-text disabled:cursor-not-allowed disabled:opacity-40"
      >
        下一页 →
      </button>
    </nav>
  )
}
