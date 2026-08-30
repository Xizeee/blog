import axios from 'axios'

// 统一的 Axios 实例：Base URL / Timeout 由环境变量与项目约定管理
// JWT 注入与 401 统一处理在认证功能阶段补充
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 10000,
})

export default api
