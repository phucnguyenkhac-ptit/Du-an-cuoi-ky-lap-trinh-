// Quy định giờ nhận phía client. Các con số phải khớp server/src/utils/pickupTime.js.
// Mọi tính toán theo giờ Việt Nam (UTC+7), không phụ thuộc múi giờ của máy khách.
const VN_OFFSET_MS = 7 * 3600_000
export const OPEN_MINUTES = 10 * 60 + 30   // 10:30
export const CLOSE_MINUTES = 22 * 60       // 22:00
export const SLOT_MINUTES = 15             // các khung giờ cách nhau 15 phút
export const MIN_LEAD_MINUTES = 30         // phải đặt trước ít nhất 30 phút
export const MAX_DAYS_AHEAD = 7            // chỉ nhận đặt trong 7 ngày tới

const WEEKDAYS = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"]
const pad = number => String(number).padStart(2, "0")

// Ghép ngày YYYY-MM-DD và giờ HH:MM (giờ Việt Nam) thành thời gian ISO có múi giờ để gửi server
export const toPickupAt = (date, time) => `${date}T${time}:00+07:00`

// Các khung giờ còn đặt được trong một ngày
export function pickupTimes(date, now = Date.now()) {
  const times = []
  for (let minutes = OPEN_MINUTES; minutes <= CLOSE_MINUTES; minutes += SLOT_MINUTES) {
    const time = `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`
    const minutesFromNow = (Date.parse(toPickupAt(date, time)) - now) / 60_000
    // chừa 5 phút cho lúc khách điền form
    if (minutesFromNow >= MIN_LEAD_MINUTES + 5 && minutesFromNow <= MAX_DAYS_AHEAD * 24 * 60 - 5) times.push(time)
  }
  return times
}

// Các ngày còn khung giờ, từ hôm nay đến 7 ngày tới: [{ value: "2026-12-05", label: "Hôm nay (05/12)" }]
export function pickupDays(now = Date.now()) {
  const days = []
  for (let offset = 0; offset <= MAX_DAYS_AHEAD; offset++) {
    const day = new Date(now + VN_OFFSET_MS + offset * 86400_000)
    const value = day.toISOString().slice(0, 10)
    if (pickupTimes(value, now).length === 0) continue
    const dayMonth = `${pad(day.getUTCDate())}/${pad(day.getUTCMonth() + 1)}`
    const label = offset === 0 ? `Hôm nay (${dayMonth})`
      : offset === 1 ? `Ngày mai (${dayMonth})`
      : `${WEEKDAYS[day.getUTCDay()]} ${dayMonth}`
    days.push({ value, label })
  }
  return days
}

const pickupFormat = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh", weekday: "long", day: "2-digit", month: "2-digit", year: "numeric",
  hour: "2-digit", minute: "2-digit", hour12: false
})

// Hiển thị giờ nhận theo giờ Việt Nam, ví dụ "12:00 Thứ Năm, 03/12/2026"
export const formatPickupAt = iso => pickupFormat.format(new Date(iso))

// Mã đơn ngắn để khách đọc cho nhân viên: 6 ký tự cuối của _id
export const orderCode = id => `#${String(id).slice(-6).toUpperCase()}`

const orderTimeFormat = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit", month: "2-digit", year: "numeric",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
})

export function formatOrderTime(value) {
  if (!value) return "Chưa có dữ liệu"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "Chưa có dữ liệu" : orderTimeFormat.format(date)
}
