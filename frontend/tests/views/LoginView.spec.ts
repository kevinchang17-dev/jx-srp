import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import ElementPlus from 'element-plus'
import LoginView from '@/views/LoginView.vue'
import { authApi } from '@/api/auth'

vi.mock('@/api/auth', () => ({
  authApi: {
    login: vi.fn(),
    logout: vi.fn(),
    refresh: vi.fn(),
    getCurrentUser: vi.fn(),
  },
}))

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'dashboard', component: { template: '<div>Dashboard</div>' } },
      { path: '/login', name: 'login', component: LoginView },
    ],
  })
}

describe('LoginView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  function mountComponent() {
    const router = createTestRouter()
    return mount(LoginView, {
      global: {
        plugins: [createPinia(), router, ElementPlus],
      },
    })
  }

  it('正確渲染登入表單（含繁體中文標籤）', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('業務管理及客服派工系統')
    expect(wrapper.text()).toContain('登入')
    expect(wrapper.find('input[autocomplete="username"]').exists()).toBe(true)
    expect(wrapper.find('input[autocomplete="current-password"]').exists()).toBe(true)
  })

  it('空表單送出時不會呼叫 API', async () => {
    const wrapper = mountComponent()
    const submitBtn = wrapper.findAll('button').find((b) => b.text().includes('登入'))
    await submitBtn?.trigger('click')
    await flushPromises()
    expect(authApi.login).not.toHaveBeenCalled()
  })

  it('正確傳遞帳號密碼至 API', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ access: 'a', refresh: 'r' })
    vi.mocked(authApi.getCurrentUser).mockResolvedValue({
      id: 1,
      username: 'testuser',
      email: 't@example.com',
      is_active: true,
    })

    const wrapper = mountComponent()
    await wrapper.find('input[autocomplete="username"]').setValue('testuser')
    await wrapper.find('input[autocomplete="current-password"]').setValue('password123')

    const submitBtn = wrapper.findAll('button').find((b) => b.text().includes('登入'))
    await submitBtn?.trigger('click')
    await flushPromises()

    expect(authApi.login).toHaveBeenCalledWith({
      username: 'testuser',
      password: 'password123',
    })
  })
})
