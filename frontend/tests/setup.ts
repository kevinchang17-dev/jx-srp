import { afterEach, vi } from 'vitest'
import { config } from '@vue/test-utils'
import '@testing-library/jest-dom/vitest'

// 全域 mock：matchMedia（Element Plus 元件需要）
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

// 全域 mock：ResizeObserver
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
;(globalThis as unknown as { ResizeObserver: typeof ResizeObserverMock }).ResizeObserver =
  ResizeObserverMock

// Vue Test Utils 全域設定
config.global.stubs = {
  transition: false,
  'router-link': true,
  'router-view': true,
}

// 每個測試結束清空 localStorage
afterEach(() => {
  window.localStorage.clear()
  vi.restoreAllMocks()
})
