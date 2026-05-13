import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import type { LoginRequest } from '@/types/auth'

/**
 * 認證相關組合式函式。
 * 提供登入、登出、目前使用者資訊。
 */
export function useAuth() {
  const authStore = useAuthStore()
  const router = useRouter()
  const { user, isAuthenticated, isLoading } = storeToRefs(authStore)

  const displayName = computed(() => {
    if (!user.value) return ''
    return user.value.display_name || user.value.username
  })

  async function login(payload: LoginRequest, redirect?: string) {
    await authStore.login(payload)
    await router.push(redirect || { name: 'dashboard' })
  }

  async function logout() {
    await authStore.logout()
    await router.push({ name: 'login' })
  }

  return {
    user,
    isAuthenticated,
    isLoading,
    displayName,
    login,
    logout,
  }
}
