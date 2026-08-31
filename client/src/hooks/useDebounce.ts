import { useEffect, useState } from 'react'

// 搜索输入防抖：延迟取最新值，降低请求频率（PRD 12.1）
export function useDebounce<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])

  return debounced
}
