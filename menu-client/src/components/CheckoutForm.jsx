import { useEffect, useMemo, useState } from "react"
import { orderApi } from "../api/orderApi.js"
import { flushCartSync, reloadCartFromServer, resetCartAfterCheckout } from "../store/cartSync.js"
import { useCart } from "../store/cartStore.js"
import { formatPrice } from "../utils/formatPrice.js"
import { pickupDays, pickupTimes, toPickupAt } from "../utils/pickupTime.js"

// Các lỗi checkout cho biết giỏ trên server đã khác giỏ khách đang thấy
const CART_CHANGED_CODES = ["PRICE_CHANGED", "ITEM_UNAVAILABLE", "DRAFT_CHANGED", "NOT_DRAFT"]
const PHONE_PATTERN = /^(0\d{9}|\+84\d{9})$/

// Form đặt món: chọn ngày giờ nhận, số điện thoại, ghi chú. Thanh toán khi nhận.
// subtotal là tổng tiền khách đang thấy; gửi lên làm expectedTotal để server đối chiếu.
export default function CheckoutForm({ accountLabel, subtotal, blocked, onPlaced }) {
  const [now, setNow] = useState(() => Date.now())
  const [date, setDate] = useState("")
  const [time, setTime] = useState("")
  const [phone, setPhone] = useState("")
  const [note, setNote] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  // Cập nhật "bây giờ" mỗi phút để danh sách giờ nhận không chứa giờ đã quá gần
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(id)
  }, [])

  const days = useMemo(() => pickupDays(now), [now])
  const chosenDate = days.some(day => day.value === date) ? date : days[0]?.value ?? ""
  const times = useMemo(() => (chosenDate ? pickupTimes(chosenDate, now) : []), [chosenDate, now])
  const chosenTime = times.includes(time) ? time : times[0] ?? ""

  async function handleSubmit(event) {
    event.preventDefault()
    setError("")
    const cleanPhone = phone.replace(/[\s.-]/g, "")
    if (!PHONE_PATTERN.test(cleanPhone)) {
      setError("Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0.")
      return
    }
    if (!chosenDate || !chosenTime) {
      setError("Hiện không còn khung giờ nhận nào. Vui lòng thử lại sau.")
      return
    }

    setSubmitting(true)
    try {
      // 1) Bảo đảm giỏ đang thấy đã nằm trên server
      const saved = await flushCartSync()
      const { draftId, sync } = useCart.getState()
      if (!saved || !draftId) throw new Error(sync.message || "Chưa lưu được giỏ lên máy chủ. Hãy thử lại.")

      // 2) Gửi nháp thành đơn. expectedTotal là số tiền khách thấy lúc bấm nút.
      const order = await orderApi.submitDraft(draftId, {
        pickupAt: toPickupAt(chosenDate, chosenTime),
        phone: cleanPhone,
        note: note.trim(),
        expectedTotal: subtotal
      })

      // 3) Chỉ sau khi checkout thành công mới xóa giỏ
      resetCartAfterCheckout()
      onPlaced(order)
    } catch (err) {
      if (CART_CHANGED_CODES.includes(err.code)) {
        await reloadCartFromServer()   // lấy giá và tình trạng món mới nhất để khách xem lại
        setError(`${err.message} Giỏ vừa được cập nhật theo thực đơn hiện tại, bạn xem lại rồi đặt lại nhé.`)
      } else {
        setError(err.message)
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="pk-form" onSubmit={handleSubmit} noValidate>
      <h2>Thông tin nhận món</h2>
      <p className="pk-form__who">Người đặt: <strong>{accountLabel}</strong></p>

      <div className="pk-form__row">
        <label className="pk-field">
          <span>Ngày nhận</span>
          <select value={chosenDate} onChange={event => setDate(event.target.value)} disabled={submitting}>
            {days.map(day => <option key={day.value} value={day.value}>{day.label}</option>)}
          </select>
        </label>
        <label className="pk-field">
          <span>Giờ nhận</span>
          <select value={chosenTime} onChange={event => setTime(event.target.value)} disabled={submitting}>
            {times.map(slot => <option key={slot} value={slot}>{slot}</option>)}
          </select>
        </label>
      </div>
      <p className="pk-form__hint">Nhà hàng nhận đơn pickup từ 10:30 đến 22:00, đặt trước ít nhất 30 phút.</p>

      <label className="pk-field">
        <span>Số điện thoại liên hệ</span>
        <input type="tel" inputMode="tel" autoComplete="tel" placeholder="Ví dụ: 09xxxxxxxx" maxLength={15}
               value={phone} onChange={event => setPhone(event.target.value)} disabled={submitting} required />
      </label>

      <label className="pk-field">
        <span>Ghi chú cho nhà hàng (không bắt buộc)</span>
        <textarea rows={3} maxLength={500} placeholder="Ví dụ: ít cay, không hành"
                  value={note} onChange={event => setNote(event.target.value)} disabled={submitting} />
      </label>

      <p className="pk-form__pay">Thanh toán <strong>{formatPrice(subtotal)}</strong> khi nhận món tại nhà hàng.</p>

      {error && <p className="pk-notice pk-notice--error" role="alert">{error}</p>}
      {blocked && <p className="pk-notice pk-notice--warn">Giỏ có món đã hết. Hãy xóa món đó trước khi đặt.</p>}

      <button type="submit" className="pk-btn pk-btn--solid pk-form__submit" disabled={submitting || blocked}>
        {submitting ? "Đang gửi đơn..." : "Đặt món"}
      </button>
    </form>
  )
}