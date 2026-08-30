import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
// 代码高亮主题样式：JS 导入让 Vite 单独处理，避免与 Tailwind 输出混合压缩
import 'highlight.js/styles/github.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
