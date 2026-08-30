import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { LoginResult, User } from '../types/user'

interface AuthState {
  user: LoginResult['user'] | null
  token: string | null
  isAuthenticated: boolean
  setAuth: (auth: LoginResult) => void
  setUser: (user: User) => void
  logout: () => void
}

// 认证状态：token + user 持久化到 localStorage（TECH_DESIGN 4.11）
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      setAuth: ({ token, user }) => set({ token, user, isAuthenticated: true }),
      setUser: (user) => set({ user }),
      logout: () => set({ user: null, token: null, isAuthenticated: false }),
    }),
    {
      name: 'blog-auth',
      partialize: (state) => ({ user: state.user, token: state.token }),
    },
  ),
)
