interface PaginationProps {
  page: number
  totalPages: number
  onChange: (page: number) => void
}

// 分页控件：上一页 / 页码 / 下一页
export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) return null

  const pages: number[] = []
  for (let i = 1; i <= totalPages; i++) {
    pages.push(i)
  }

  return (
    <nav className="flex items-center justify-center gap-1" aria-label="分页">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className="rounded-md border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
      >
        上一页
      </button>
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onChange(p)}
          className={
            p === page
              ? 'min-w-[2rem] rounded-md bg-gray-900 px-2 py-1.5 text-sm text-white'
              : 'min-w-[2rem] rounded-md border border-gray-200 px-2 py-1.5 text-sm text-gray-600 hover:bg-gray-100'
          }
        >
          {p}
        </button>
      ))}
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
        className="rounded-md border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
      >
        下一页
      </button>
    </nav>
  )
}
