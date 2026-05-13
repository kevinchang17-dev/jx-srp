/**
 * 統一的 API 成功回應外殼。
 * 後端如未包裝可直接使用內部 data 型別。
 */
export interface ApiResponse<T> {
  success: boolean
  data: T
  message?: string
}

/**
 * 分頁回應（搭配 DRF PageNumberPagination 預設格式）。
 */
export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

/**
 * 統一錯誤回應（兼容 DRF 預設 detail 與自訂格式）。
 */
export interface ErrorResponse {
  detail?: string
  message?: string
  code?: string
  errors?: Record<string, string[]>
}

/**
 * 分頁查詢參數。
 */
export interface PaginationParams {
  page?: number
  page_size?: number
  ordering?: string
  search?: string
}
