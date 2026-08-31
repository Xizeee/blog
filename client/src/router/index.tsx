import { createBrowserRouter } from 'react-router-dom'
import { Layout } from '../components/Layout/Layout'
import { ProtectedRoute } from '../components/router/ProtectedRoute'
import { AccountPage } from '../pages/Account/AccountPage'
import { ArticleDetailPage } from '../pages/ArticleDetail/ArticleDetailPage'
import { ArticleEditPage } from '../pages/ArticleEdit/ArticleEditPage'
import { HomePage } from '../pages/Home/HomePage'
import { LoginPage } from '../pages/Login/LoginPage'
import { MyArticlesPage } from '../pages/MyArticles/MyArticlesPage'
import { NotFoundPage } from '../pages/NotFound/NotFoundPage'
import { RegisterPage } from '../pages/Register/RegisterPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: 'login',
        element: <LoginPage />,
      },
      {
        path: 'register',
        element: <RegisterPage />,
      },
      // 公开：文章详情
      {
        path: 'articles/:id',
        element: <ArticleDetailPage />,
      },
      {
        element: <ProtectedRoute />,
        children: [
          {
            path: 'account',
            element: <AccountPage />,
          },
          // 需要登录：写文章 / 编辑文章 / 我的文章
          {
            path: 'write',
            element: <ArticleEditPage />,
          },
          {
            path: 'articles/:id/edit',
            element: <ArticleEditPage />,
          },
          {
            path: 'my/articles',
            element: <MyArticlesPage />,
          },
        ],
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
])
