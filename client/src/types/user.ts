export interface User {
  id: number
  username: string
  email: string | null
  role: string
  createdAt: string
}

export interface LoginResult {
  token: string
  user: {
    id: number
    username: string
    role: string
  }
}

export interface RegisterResult {
  id: number
  username: string
}
