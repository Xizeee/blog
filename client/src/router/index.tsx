import { createBrowserRouter } from 'react-router-dom'
import { HomePage } from '../pages/Home/HomePage'
import { NotFoundPage } from '../pages/NotFound/NotFoundPage'

// 后续业务页面（/login、/register、/articles/:id 等）在对应功能阶段补充
export const router = createBrowserRouter([
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
])
