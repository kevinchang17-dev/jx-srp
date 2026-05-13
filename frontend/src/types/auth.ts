export interface LoginRequest {
  username: string
  password: string
}

export interface TokenPair {
  access: string
  refresh: string
}

export interface User {
  id: number
  username: string
  email: string
  first_name?: string
  last_name?: string
  display_name?: string
  is_active: boolean
  is_staff?: boolean
  is_superuser?: boolean
  roles?: string[]
  permissions?: string[]
  last_login?: string | null
  date_joined?: string
}
