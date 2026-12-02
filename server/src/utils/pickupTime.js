import { ApiError } from "./ApiError.js"

// Quy định giờ nhận hàng. Nhà hàng mở 10:30 - 22:00 hằng ngày theo giờ Việt Nam (UTC+7).
export const VN_OFFSET_MINUTES = 7 * 60
export const OPEN_MINUTES = 10 * 60 + 30   // 10:30
export const CLOSE_MINUTES = 22 * 60       // 22:00
export const MIN_LEAD_MINUTES = 30         // phải đặt trước ít nhất 30 phút
export const MAX_DAYS_AHEAD = 7            // chỉ nhận đặt trong 7 ngày tới

// Ví dụ hợp lệ: 2026-12-05T11:30:00+07:00 hoặc 2026-12-05T04:30:00Z
const ISO_WITH_ZONE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/

// Số phút tính từ 00:00 theo giờ Việt Nam
export const vnMinutesOfDay = date => {
  const vn = new Date(date.getTime() + VN_OFFSET_MINUTES * 60_000)
  return vn.getUTCHours() * 60 + vn.getUTCMinutes()
}

const invalid = message => new ApiError(400, "INVALID_PICKUP_TIME", message)

// Kiểm tra giờ nhận khách gửi lên và trả về đối tượng Date
export function parsePickupAt(value, now = new Date()) {
  if (typeof value !== "string" || !ISO_WITH_ZONE.test(value))
    throw invalid("Giờ nhận phải là thời gian ISO có múi giờ")
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) throw invalid("Giờ nhận không hợp lệ")

  const minutesFromNow = (date.getTime() - now.getTime()) / 60_000
  if (minutesFromNow < MIN_LEAD_MINUTES)
    throw invalid(`Giờ nhận phải sau lúc đặt ít nhất ${MIN_LEAD_MINUTES} phút`)
  if (minutesFromNow > MAX_DAYS_AHEAD * 24 * 60)
    throw invalid(`Chỉ nhận đặt trước tối đa ${MAX_DAYS_AHEAD} ngày`)

  const minutes = vnMinutesOfDay(date)
  if (minutes < OPEN_MINUTES || minutes > CLOSE_MINUTES)
    throw invalid("Giờ nhận phải trong giờ mở cửa 10:30 - 22:00")
  return date
}