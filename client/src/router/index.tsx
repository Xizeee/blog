import { createBrowserRouter } from 'react-router-dom'
import { ProtectedRoute } from '../components/router/ProtectedRoute'
import { AccountPage } from '../pages/Account/AccountPage'
import { HomePage } from '../pages/Home/HomePage'
import { LoginPage } from '../pages/Login/LoginPage'
import { NotFoundPage } from '../pages/NotFound/NotFoundPage'
import { RegisterPage } from '../pages/Register/RegisterPage'

// 后续受保护页面（/write、/my/articles 等）在对应功能阶段加入 ProtectedRoute 子路由
export const router = createBrowserRouter([
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/register',
    element: <RegisterPage />,
  },
  {
    path: '/',
    element: <ProtectedRoute />,
    children: [
      {
        path: 'account',
        element: <AccountPage />,
      },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
])
