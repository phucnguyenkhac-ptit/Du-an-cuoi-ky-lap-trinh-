import { useState } from "react"
import { Link } from "react-router-dom"
import SiteLayout from "../components/SiteLayout.jsx"
import CheckoutForm from "../components/CheckoutForm.jsx"
import { MAX_QUANTITY, useCart } from "../store/cartStore.js"
import { flushCartSync, reloadCartFromServer } from "../store/cartSync.js"
import { useDemoSession } from "../store/demoSession.temp.js"
import { formatPrice } from "../utils/formatPrice.js"
import { formatPickupAt, orderCode } from "../utils/pickupTime.js"
import "../styles/pickup.css"
import "../styles/pickup-checkout.css"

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

// Dòng trạng thái lưu giỏ lên server
function SyncStatus({ sync, isCustomer }) {
  if (!isCustomer) return null
  if (sync.status === "saving") return <p className="pk-sync">Đang lưu giỏ...</p>
  if (sync.status === "saved") return <p className="pk-sync pk-sync--ok">Giỏ đã được lưu vào tài khoản.</p>
  if (sync.status === "error") {
    return (
      <p className="pk-notice pk-notice--error" role="alert">
        Chưa lưu được giỏ: {sync.message}{" "}
        <button type="button" className="pk-link" onClick={() => flushCartSync()}>Thử lại</button>
      </p>
    )
  }
  return null
}

// Màn hình sau khi đặt thành công
function OrderPlaced({ order, onClose }) {
  return (
    <section className="pk-done" aria-live="polite">
      <h2>Đặt món thành công</h2>
      <p className="pk-done__lead">
        Mã đơn <strong>{orderCode(order._id)}</strong>. Nhà hàng sẽ xác nhận và chuẩn bị món cho bạn.
      </p>
      <dl className="pk-done__info">
        <div><dt>Giờ nhận</dt><dd>{formatPickupAt(order.pickupAt)}</dd></div>
        <div><dt>Số điện thoại</dt><dd>{order.phone}</dd></div>
        {order.note && <div><dt>Ghi chú</dt><dd>{order.note}</dd></div>}
        <div><dt>Thanh toán khi nhận</dt><dd><strong>{formatPrice(order.total)}</strong></dd></div>
      </dl>
      <ul className="pk-done__items">
        {order.items.map(line => (
          <li key={line.menuItemId}>
            <span>{line.quantity} × {line.name}</span>
            <span>{formatPrice(line.unitPrice * line.quantity)}</span>
          </li>
        ))}
      </ul>
      <div className="pk-done__actions">
        <Link to="/lich-su" className="pk-btn pk-btn--solid">Xem lịch sử đơn</Link>
        <Link to="/thuc-don" className="pk-btn pk-btn--outline" onClick={onClose}>Về thực đơn</Link>
      </div>
    </section>
  )
}

export default function CartPage() {
  const items = useCart(state => state.items)
  const sync = useCart(state => state.sync)
  const setQuantity = useCart(state => state.setQuantity)
  const removeItem = useCart(state => state.removeItem)
  const clear = useCart(state => state.clear)
  const account = useDemoSession(state => state.account)
  const [placed, setPlaced] = useState(null)   // { order, token }: đơn vừa đặt xong và tài khoản đã đặt

  const isCustomer = account?.role === "customer"
  const subtotal = items.reduce((sum, row) => sum + row.price * row.quantity, 0)
  const count = items.reduce((sum, row) => sum + row.quantity, 0)
  const hasUnavailable = items.some(row => row.available === false)
  // Chỉ hiện màn hình "đặt thành công" cho đúng tài khoản vừa đặt, không hiện khi đã đổi sang tài khoản khác
  const placedOrder = placed && placed.token === account?.token ? placed.order : null

  function clearAll() {
    if (window.confirm("Xóa toàn bộ món trong giỏ?")) clear()
  }

  if (placedOrder && items.length === 0) {
    return (
      <SiteLayout title="Giỏ hàng">
        <OrderPlaced order={placedOrder} onClose={() => setPlaced(null)} />
      </SiteLayout>
    )
  }

  if (items.length === 0) {
    return (
      <SiteLayout title="Giỏ hàng">
        {sync.status === "loading" ? (
          <p className="page-note">Đang tải giỏ của bạn...</p>
        ) : (
          <div className="pk-empty">
            {sync.status === "error" && (
              <p className="pk-notice pk-notice--error" role="alert">
                Không tải được giỏ đã lưu: {sync.message}{" "}
                <button type="button" className="pk-link" onClick={() => reloadCartFromServer()}>Thử lại</button>
              </p>
            )}
            <p>Giỏ của bạn đang trống.</p>
            <Link to="/thuc-don" className="pk-btn pk-btn--solid">Xem thực đơn</Link>
          </div>
        )}
      </SiteLayout>
    )
  }

  return (
    <SiteLayout title="Giỏ hàng">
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
          {items.map(row => {
            const out = row.available === false
            return (
              <tr key={row.menuItemId} className={out ? "pk-row--out" : undefined}>
                <td data-label="Món" className="pk-name">
                  <Link to={`/thuc-don/${row.menuItemId}`}>{row.name}</Link>
                  {out && <span className="pk-badge pk-badge--out">Hết món</span>}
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
            )
          })}
        </tbody>
      </table>

      <SyncStatus sync={sync} isCustomer={isCustomer} />

      <div className="pk-checkout">
        <div className="pk-checkout__form">
          {isCustomer ? (
            // key theo tài khoản: đổi tài khoản thì form được tạo lại, không giữ số điện thoại và ghi chú của người trước
            <CheckoutForm key={account.token} accountLabel={account.label} subtotal={subtotal} blocked={hasUnavailable}
                          onPlaced={order => setPlaced({ order, token: account.token })} />
          ) : (
            <p className="pk-notice pk-notice--info">
              {account
                ? "Tài khoản quản lý không đặt món. Hãy chọn một tài khoản khách ở khung phía trên."
                : "Hãy chọn một tài khoản khách ở khung phía trên để lưu giỏ và đặt món."}
            </p>
          )}
        </div>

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
      </div>
    </SiteLayout>
  )
}