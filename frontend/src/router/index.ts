import { createRouter, createWebHistory } from 'vue-router'
import { routes } from './routes'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(_to, _from, savedPosition) {
    return savedPosition ?? { top: 0 }
  },
})

// 全域路由守衛：檢查 JWT
router.beforeEach(async (to) => {
  const auth = useAuthStore()

  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth !== false)
  const isPublic = to.meta.public === true

  // 公開路由直接放行
  if (isPublic || !requiresAuth) {
    // 已登入卻訪問登入頁，導回 dashboard
    if (to.name === 'login' && auth.isAuthenticated) {
      return { name: 'dashboard' }
    }
    return true
  }

  // 需要認證但無 token，導向登入頁
  if (!auth.isAuthenticated) {
    return {
      name: 'login',
      query: { redirect: to.fullPath },
    }
  }

  // 已登入但尚未取得 user 資訊，嘗試載入
  if (!auth.user) {
    try {
      await auth.fetchCurrentUser()
    } catch {
      auth.logout()
      return {
        name: 'login',
        query: { redirect: to.fullPath },
      }
    }
  }

  return true
})

router.afterEach((to) => {
  const appName = import.meta.env.VITE_APP_NAME || '業務管理及客服派工系統'
  const pageTitle = (to.meta.title as string | undefined) ?? ''
  document.title = pageTitle ? `${pageTitle} | ${appName}` : appName
})

export default router
