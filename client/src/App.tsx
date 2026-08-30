import { useEffect } from 'react'
import { RouterProvider } from 'react-router-dom'
import { fetchMe } from './services/auth'
import { useAuthStore } from './stores/auth.store'
import { router } from './router'

// 恢复登录会话：有 token 时通过 /api/auth/me 校验并刷新用户信息
// token 失效（401）由 axios 拦截器统一清除本地状态
function restoreSession() {
  const { token, setUser } = useAuthStore.getState()
  if (!token) return

  fetchMe()
    .then(setUser)
    .catch(() => {
      // 网络异常时保留本地缓存的用户信息，401 已由拦截器处理
    })
}

export default function App() {
  useEffect(() => {
    restoreSession()
  }, [])

  return <RouterProvider router={router} />
}
