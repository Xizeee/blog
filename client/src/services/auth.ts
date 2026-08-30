import type { ApiResponse } from '../types/api'
import type { LoginResult, RegisterResult, User } from '../types/user'
import api from './api'

interface RegisterInput {
  username: string
  email?: string
  password: string
}

interface LoginInput {
  username: string
  password: string
}

export async function register(input: RegisterInput): Promise<RegisterResult> {
  const res = await api.post<ApiResponse<RegisterResult>>('/auth/register', input)
  return res.data.data
}

export async function login(input: LoginInput): Promise<LoginResult> {
  const res = await api.post<ApiResponse<LoginResult>>('/auth/login', input)
  return res.data.data
}

export async function fetchMe(): Promise<User> {
  const res = await api.get<ApiResponse<User>>('/auth/me')
  return res.data.data
}
