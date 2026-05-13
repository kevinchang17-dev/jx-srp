import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios'
import { ElMessage } from 'element-plus'
import { storage, STORAGE_KEYS } from '@/utils/storage'
import type { ErrorResponse } from '@/types/api'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

// ===== Request interceptor：自動附加 JWT =====
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = storage.get(STORAGE_KEYS.ACCESS_TOKEN)
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

// ===== Refresh token 佇列（避免並發重複 refresh）=====
let isRefreshing = false
let pendingQueue: Array<{
  resolve: (token: string) => void
  reject: (error: unknown) => void
}> = []

function flushQueue(error: unknown, token: string | null = null) {
  pendingQueue.forEach(({ resolve, reject }) => {
    if (error || !token) {
      reject(error)
    } else {
      resolve(token)
    }
  })
  pendingQueue = []
}

async function callRefresh(): Promise<string> {
  const refreshToken = storage.get(STORAGE_KEYS.REFRESH_TOKEN)
  if (!refreshToken) {
    throw new Error('No refresh token')
  }
  // 直接使用 axios 原生實例，避免攔截器遞迴
  const response = await axios.post<{ access: string; refresh: string }>(
    `${BASE_URL}/auth/refresh/`,
    { refresh: refreshToken },
  )
  storage.set(STORAGE_KEYS.ACCESS_TOKEN, response.data.access)
  if (response.data.refresh) {
    storage.set(STORAGE_KEYS.REFRESH_TOKEN, response.data.refresh)
  }
  return response.data.access
}

function redirectToLogin() {
  storage.remove(STORAGE_KEYS.ACCESS_TOKEN)
  storage.remove(STORAGE_KEYS.REFRESH_TOKEN)
  if (!window.location.pathname.startsWith('/login')) {
    const redirect = encodeURIComponent(window.location.pathname + window.location.search)
    window.location.href = `/login?redirect=${redirect}`
  }
}

// ===== Response interceptor：401 自動 refresh、統一錯誤訊息 =====
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ErrorResponse>) => {
    const originalRequest = error.config as
      | (AxiosRequestConfig & { _retry?: boolean })
      | undefined

    // 無 config 或非 401：直接走錯誤統一處理
    if (!originalRequest || error.response?.status !== 401) {
      handleError(error)
      return Promise.reject(error)
    }

    // refresh 端點本身 401 → 直接登出
    if (originalRequest.url?.includes('/auth/refresh')) {
      redirectToLogin()
      return Promise.reject(error)
    }

    // 已重試過 → 不再 retry
    if (originalRequest._retry) {
      redirectToLogin()
      return Promise.reject(error)
    }

    if (isRefreshing) {
      // 等待目前的 refresh 完成
      return new Promise<string>((resolve, reject) => {
        pendingQueue.push({ resolve, reject })
      })
        .then((token) => {
          originalRequest.headers = originalRequest.headers ?? {}
          ;(originalRequest.headers as Record<string, string>).Authorization = `Bearer ${token}`
          originalRequest._retry = true
          return apiClient(originalRequest)
        })
        .catch((err) => Promise.reject(err))
    }

    originalRequest._retry = true
    isRefreshing = true

    try {
      const newToken = await callRefresh()
      flushQueue(null, newToken)
      originalRequest.headers = originalRequest.headers ?? {}
      ;(originalRequest.headers as Record<string, string>).Authorization = `Bearer ${newToken}`
      return apiClient(originalRequest)
    } catch (refreshError) {
      flushQueue(refreshError, null)
      redirectToLogin()
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  },
)

function handleError(error: AxiosError<ErrorResponse>) {
  // 取消請求不顯示訊息
  if (axios.isCancel(error)) return

  const status = error.response?.status
  const data = error.response?.data
  const message =
    data?.detail ||
    data?.message ||
    (typeof data === 'string' ? data : null) ||
    error.message ||
    '發生未知錯誤'

  // 403/404/500 等顯示訊息；401 由上方流程處理
  if (status && status !== 401) {
    ElMessage.error(`[${status}] ${message}`)
  } else if (!status) {
    ElMessage.error(`網路錯誤：${message}`)
  }
}

export default apiClient
