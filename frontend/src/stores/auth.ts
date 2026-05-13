import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { authApi } from '@/api/auth'
import { storage, STORAGE_KEYS } from '@/utils/storage'
import type { LoginRequest, TokenPair, User } from '@/types/auth'

export const useAuthStore = defineStore('auth', () => {
  // ===== State =====
  const accessToken = ref<string | null>(storage.get(STORAGE_KEYS.ACCESS_TOKEN))
  const refreshToken = ref<string | null>(storage.get(STORAGE_KEYS.REFRESH_TOKEN))
  const user = ref<User | null>(null)
  const isLoading = ref(false)

  // ===== Getters =====
  const isAuthenticated = computed(() => !!accessToken.value)

  // ===== Actions =====
  function setTokens(tokens: TokenPair) {
    accessToken.value = tokens.access
    refreshToken.value = tokens.refresh
    storage.set(STORAGE_KEYS.ACCESS_TOKEN, tokens.access)
    storage.set(STORAGE_KEYS.REFRESH_TOKEN, tokens.refresh)
  }

  function clearTokens() {
    accessToken.value = null
    refreshToken.value = null
    user.value = null
    storage.remove(STORAGE_KEYS.ACCESS_TOKEN)
    storage.remove(STORAGE_KEYS.REFRESH_TOKEN)
  }

  async function login(payload: LoginRequest) {
    isLoading.value = true
    try {
      const tokens = await authApi.login(payload)
      setTokens(tokens)
      await fetchCurrentUser()
    } finally {
      isLoading.value = false
    }
  }

  async function fetchCurrentUser() {
    const currentUser = await authApi.getCurrentUser()
    user.value = currentUser
    return currentUser
  }

  async function refresh(): Promise<string | null> {
    if (!refreshToken.value) {
      clearTokens()
      return null
    }
    try {
      const tokens = await authApi.refresh(refreshToken.value)
      setTokens(tokens)
      return tokens.access
    } catch (error) {
      clearTokens()
      throw error
    }
  }

  async function logout() {
    try {
      if (refreshToken.value) {
        await authApi.logout(refreshToken.value).catch(() => undefined)
      }
    } finally {
      clearTokens()
    }
  }

  return {
    // state
    accessToken,
    refreshToken,
    user,
    isLoading,
    // getters
    isAuthenticated,
    // actions
    login,
    logout,
    refresh,
    fetchCurrentUser,
    setTokens,
    clearTokens,
  }
})
