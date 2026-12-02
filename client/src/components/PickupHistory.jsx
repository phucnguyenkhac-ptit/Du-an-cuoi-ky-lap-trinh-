import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { orderApi } from "../api/orderApi.js"
import { useDemoSession } from "../store/demoSession.temp.js"
import { formatPrice } from "../utils/formatPrice.js"
import { STATUS_HINTS, STATUS_LABELS } from "../utils/orderStatus.js"
import { formatPickupAt, orderCode } from "../utils/pickupTime.js"
import "../styles/pickup.css"
import "../styles/pickup-checkout.css"
import "../styles/pickup-orders.css"

// Một đơn trong lịch sử
function OrderCard({ order, busy, onCancel }) {
  return (
    <article className="pk-order">
      <header className="pk-order__head">
        <div>
          <h3>Đơn {orderCode(order._id)}</h3>
          <p className="pk-order__time">Nhận lúc {formatPickupAt(order.pickupAt)}</p>
        </div>
        <span className={`pk-status pk-status--${order.status}`}>{STATUS_LABELS[order.status] ?? order.status}</span>
      </header>

      <ul className="pk-order__items">
        {order.items.map(line => (
          <li key={line.menuItemId}>
            <span>{line.quantity} × {line.name}</span>
            <span>{formatPrice(line.unitPrice * line.quantity)}</span>
          </li>
        ))}
      </ul>

      <footer className="pk-order__foot">
        <div className="pk-order__meta">
          <p>{STATUS_HINTS[order.status]}</p>
          {order.note && <p>Ghi chú: {order.note}</p>}
        </div>
        <div className="pk-order__side">
          <p className="pk-order__total">Tổng <strong>{formatPrice(order.total)}</strong></p>
          {order.status === "pending" && (
            <button type="button" className="pk-btn pk-btn--danger pk-btn--sm" disabled={busy}
                    onClick={() => onCancel(order)}>
              {busy ? "Đang hủy..." : "Hủy đơn"}
            </button>
          )}
        </div>
      </footer>
    </article>
  )
}

// Danh sách đơn của một tài khoản khách. Được tạo lại (key) mỗi khi đổi tài khoản.
function HistoryList() {
  const [orders, setOrders] = useState([])
  const [status, setStatus] = useState("loading")   // loading | error | ready
  const [error, setError] = useState("")
  const [notice, setNotice] = useState(null)        // { type: "ok" | "error", text }
  const [busyId, setBusyId] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  // GET /orders/me, chạy lại mỗi khi bấm "Tải lại"
  useEffect(() => {
    let ignore = false
    setStatus("loading")
    setError("")
    orderApi.listMine()
      .then(data => {
        if (ignore) return
        setOrders(data)
        setStatus("ready")
      })
      .catch(err => {
        if (ignore) return
        setError(err.message)
        setStatus("error")
      })
    return () => { ignore = true }
  }, [reloadKey])

  const reload = () => setReloadKey(key => key + 1)

  async function cancelOrder(order) {
    if (!window.confirm(`Hủy đơn ${orderCode(order._id)}?`)) return
    setBusyId(order._id)
    setNotice(null)
    try {
      const updated = await orderApi.cancel(order._id)
      setOrders(list => list.map(item => (item._id === updated._id ? updated : item)))
      setNotice({ type: "ok", text: `Đã hủy đơn ${orderCode(order._id)}.` })
    } catch (err) {
      setNotice({ type: "error", text: err.message })
      if (err.code === "CANNOT_CANCEL" || err.status === 404) reload()   // trạng thái đã đổi: lấy lại danh sách
    } finally {
      setBusyId(null)
    }
  }

  if (status === "loading" && orders.length === 0) return <p className="page-note">Đang tải lịch sử đơn...</p>

  if (status === "error") {
    return (
      <p className="pk-notice pk-notice--error" role="alert">
        Không tải được lịch sử đơn: {error}{" "}
        <button type="button" className="pk-link" onClick={reload}>Thử lại</button>
      </p>
    )
  }

  if (orders.length === 0) {
    return (
      <div className="pk-empty">
        <p>Bạn chưa có đơn pickup nào.</p>
        <Link to="/thuc-don" className="pk-btn pk-btn--solid">Xem thực đơn</Link>
      </div>
    )
  }

  return (
    <>
      <div className="pk-toolbar">
        <p>Bạn có {orders.length} đơn pickup.</p>
        <button type="button" className="pk-btn pk-btn--sm" onClick={reload} disabled={status === "loading"}>
          {status === "loading" ? "Đang tải..." : "Tải lại"}
        </button>
      </div>

      {notice && (
        <p className={`pk-notice ${notice.type === "ok" ? "pk-notice--info" : "pk-notice--error"}`}
           role={notice.type === "ok" ? "status" : "alert"}>
          {notice.text}
        </p>
      )}

      <div className="pk-orders">
        {orders.map(order => (
          <OrderCard key={order._id} order={order} busy={busyId === order._id} onCancel={cancelOrder} />
        ))}
      </div>
    </>
  )
}

// Phần "Đơn pickup" của trang /lich-su. Tách riêng để sau này đặt cạnh lịch sử đặt bàn của bạn khác.
export default function PickupHistory() {
  const account = useDemoSession(state => state.account)

  return (
    <section className="pk-section">
      <h2>Đơn pickup của bạn</h2>
      {account?.role === "customer" ? (
        <HistoryList key={account.token} />
      ) : (
        <p className="pk-notice pk-notice--info">
          {account
            ? "Tài khoản quản lý không có lịch sử đặt món. Hãy chọn một tài khoản khách ở khung phía trên."
            : "Hãy chọn một tài khoản khách ở khung phía trên để xem lịch sử đơn."}
        </p>
      )}
    </section>
  )
}