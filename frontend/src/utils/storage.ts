/**
 * localStorage 包裝層，集中管理 key 並提供安全的 JSON parsing。
 *
 * 注意：JWT access/refresh token 暫存於 localStorage，後續可改為 httpOnly cookie 提升安全性。
 */

export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'jx_srp_access_token',
  REFRESH_TOKEN: 'jx_srp_refresh_token',
  USER_PREFERENCES: 'jx_srp_user_preferences',
  LOCALE: 'jx_srp_locale',
} as const

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS]

function isStorageAvailable(): boolean {
  try {
    const testKey = '__storage_test__'
    window.localStorage.setItem(testKey, testKey)
    window.localStorage.removeItem(testKey)
    return true
  } catch {
    return false
  }
}

const available = typeof window !== 'undefined' && isStorageAvailable()

export const storage = {
  get(key: StorageKey | string): string | null {
    if (!available) return null
    try {
      return window.localStorage.getItem(key)
    } catch {
      return null
    }
  },

  getJSON<T>(key: StorageKey | string): T | null {
    const raw = this.get(key)
    if (raw === null) return null
    try {
      return JSON.parse(raw) as T
    } catch {
      return null
    }
  },

  set(key: StorageKey | string, value: string): void {
    if (!available) return
    try {
      window.localStorage.setItem(key, value)
    } catch (error) {
      console.warn('[storage] 寫入失敗:', error)
    }
  },

  setJSON<T>(key: StorageKey | string, value: T): void {
    this.set(key, JSON.stringify(value))
  },

  remove(key: StorageKey | string): void {
    if (!available) return
    try {
      window.localStorage.removeItem(key)
    } catch {
      // ignore
    }
  },

  clear(): void {
    if (!available) return
    try {
      window.localStorage.clear()
    } catch {
      // ignore
    }
  },
}
