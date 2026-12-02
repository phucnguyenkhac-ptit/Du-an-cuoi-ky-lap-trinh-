import { useState } from "react"
import { Link } from "react-router-dom"
import SiteLayout from "../components/SiteLayout.jsx"
import { MAX_QUANTITY, useCart } from "../store/cartStore.js"
import { formatPrice } from "../utils/formatPrice.js"
import "../styles/pickup.css"

// Ô số lượng: nút trừ, ô nhập, nút cộng. Chỉ nhận số nguyên từ 1 đến MAX_QUANTITY.
function QuantityInput({ value, name, onChange }) {
  const [draft, setDraft] = useState(null)   // chuỗi đang gõ dở; null nghĩa là hiển thị giá trị trong giỏ

  function commit() {
    if (draft === null) return
    const number = Number.parseInt(draft, 10)
    setDraft(null)
    if (Number.isNaN(number)) return                        // để trống thì giữ số cũ
    const next = Math.min(MAX_QUANTITY, Math.max(1, number))
    if (next !== value) onChange(next)
  }

  return (
    <div className="pk-qty">
      <button type="button" aria-label={`Giảm số lượng ${name}`} disabled={value <= 1}
              onClick={() => onChange(value - 1)}>−</button>
      <input
        type="text" inputMode="numeric" aria-label={`Số lượng ${name}`}
        value={draft ?? String(value)}
        onChange={event => setDraft(event.target.value.replace(/\D/g, "").slice(0, 2))}
        onBlur={commit}
        onKeyDown={event => { if (event.key === "Enter") commit() }}
      />
      <button type="button" aria-label={`Tăng số lượng ${name}`} disabled={value >= MAX_QUANTITY}
              onClick={() => onChange(value + 1)}>+</button>
    </div>
  )
}

export default function CartPage() {
  const items = useCart(state => state.items)
  const setQuantity = useCart(state => state.setQuantity)
  const removeItem = useCart(state => state.removeItem)
  const clear = useCart(state => state.clear)

  const subtotal = items.reduce((sum, row) => sum + row.price * row.quantity, 0)
  const count = items.reduce((sum, row) => sum + row.quantity, 0)

  function clearAll() {
    if (window.confirm("Xóa toàn bộ món trong giỏ?")) clear()
  }

  return (
    <SiteLayout title="Giỏ hàng">
      {items.length === 0 ? (
        <div className="pk-empty">
          <p>Giỏ của bạn đang trống.</p>
          <Link to="/thuc-don" className="pk-btn pk-btn--solid">Xem thực đơn</Link>
        </div>
      ) : (
        <>
          <table className="pk-table">
            <thead>
              <tr>
                <th>Món</th>
                <th className="pk-num">Đơn giá</th>
                <th>Số lượng</th>
                <th className="pk-num">Thành tiền</th>
                <th><span className="pk-sr">Thao tác</span></th>
              </tr>
            </thead>
            <tbody>
              {items.map(row => (
                <tr key={row.menuItemId}>
                  <td data-label="Món" className="pk-name">
                    <Link to={`/thuc-don/${row.menuItemId}`}>{row.name}</Link>
                  </td>
                  <td data-label="Đơn giá" className="pk-num">{formatPrice(row.price)}</td>
                  <td data-label="Số lượng">
                    <QuantityInput value={row.quantity} name={row.name}
                                   onChange={quantity => setQuantity(row.menuItemId, quantity)} />
                  </td>
                  <td data-label="Thành tiền" className="pk-num pk-strong">{formatPrice(row.price * row.quantity)}</td>
                  <td className="pk-actions">
                    <button type="button" className="pk-btn pk-btn--danger pk-btn--sm"
                            aria-label={`Xóa ${row.name} khỏi giỏ`}
                            onClick={() => removeItem(row.menuItemId)}>Xóa</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="pk-summary">
            <p className="pk-summary__line">
              <span>Tổng tạm tính ({count} phần)</span>
              <strong>{formatPrice(subtotal)}</strong>
            </p>
            <p className="pk-summary__hint">Thanh toán khi nhận món tại nhà hàng.</p>
            <div className="pk-summary__actions">
              <button type="button" className="pk-btn pk-btn--ghost" onClick={clearAll}>Xóa cả giỏ</button>
              <Link to="/thuc-don" className="pk-btn pk-btn--outline">Chọn thêm món</Link>
            </div>
          </div>
        </>
      )}
    </SiteLayout>
  )
}