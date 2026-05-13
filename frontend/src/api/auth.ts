import apiClient from './client'
import type { LoginRequest, TokenPair, User } from '@/types/auth'

export const authApi = {
  /**
   * 使用者登入。
   */
  async login(payload: LoginRequest): Promise<TokenPair> {
    const { data } = await apiClient.post<TokenPair>('/auth/login/', payload)
    return data
  },

  /**
   * 登出（後端會將 refresh token 加入黑名單）。
   */
  async logout(refresh: string): Promise<void> {
    await apiClient.post('/auth/logout/', { refresh })
  },

  /**
   * 使用 refresh token 換新的 access token。
   */
  async refresh(refresh: string): Promise<TokenPair> {
    const { data } = await apiClient.post<TokenPair>('/auth/refresh/', { refresh })
    return data
  },

  /**
   * 取得目前登入使用者資訊。
   */
  async getCurrentUser(): Promise<User> {
    const { data } = await apiClient.get<User>('/auth/me/')
    return data
  },
}
