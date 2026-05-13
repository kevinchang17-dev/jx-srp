import dayjs from 'dayjs'
import 'dayjs/locale/zh-tw'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'
import relativeTime from 'dayjs/plugin/relativeTime'
import customParseFormat from 'dayjs/plugin/customParseFormat'
import isBetween from 'dayjs/plugin/isBetween'

dayjs.extend(utc)
dayjs.extend(timezone)
dayjs.extend(relativeTime)
dayjs.extend(customParseFormat)
dayjs.extend(isBetween)

dayjs.locale('zh-tw')

export const DEFAULT_TIMEZONE = 'Asia/Taipei'
dayjs.tz.setDefault(DEFAULT_TIMEZONE)

export type DateInput = string | number | Date | dayjs.Dayjs | null | undefined

/**
 * 格式化日期時間（預設使用台北時區）。
 */
export function formatDateTime(value: DateInput, pattern = 'YYYY-MM-DD HH:mm:ss'): string {
  if (value === null || value === undefined || value === '') return ''
  const d = dayjs(value).tz(DEFAULT_TIMEZONE)
  if (!d.isValid()) return ''
  return d.format(pattern)
}

/**
 * 格式化日期（YYYY-MM-DD）。
 */
export function formatDate(value: DateInput): string {
  return formatDateTime(value, 'YYYY-MM-DD')
}

/**
 * 格式化時間（HH:mm）。
 */
export function formatTime(value: DateInput): string {
  return formatDateTime(value, 'HH:mm')
}

/**
 * 相對時間（e.g. 3 分鐘前）。
 */
export function fromNow(value: DateInput): string {
  if (value === null || value === undefined || value === '') return ''
  const d = dayjs(value)
  if (!d.isValid()) return ''
  return d.fromNow()
}

/**
 * 將本地時間（無時區資訊）視為台北時間並轉為 UTC ISO 字串送往後端。
 */
export function toUtcIsoString(value: DateInput): string {
  if (value === null || value === undefined || value === '') return ''
  return dayjs.tz(value, DEFAULT_TIMEZONE).utc().toISOString()
}

export { dayjs }
