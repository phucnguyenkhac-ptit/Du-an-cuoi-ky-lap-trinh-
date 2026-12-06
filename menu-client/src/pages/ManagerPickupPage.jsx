import { useEffect, useState } from "react"
import AdminLayout from "../components/AdminLayout.jsx"
import OrderTimes from "../components/OrderTimes.jsx"
import { orderApi } from "../api/orderApi.js"
import { useSession } from "../store/session.js"
import { formatPrice } from "../utils/formatPrice.js"
import { MANAGER_ACTIONS, STATUS_LABELS } from "../utils/orderStatus.js"
import { orderCode } from "../utils/pickupTime.js"
import "../styles/pickup.css"
import "../styles/pickup-checkout.css"
import "../styles/pickup-orders.css"
import "../styles/pickup-manager.css"

const STATUSES = Object.keys(STATUS_LABELS)

// Ngày và giờ đều tính theo giờ Việt Nam, không phụ thuộc múi giờ của máy quản lý
const vnToday = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10)
const timeFormat = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", hour12: false
})
const dayFormat = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh", weekday: "long", day: "2-digit", month: "2-digit", year: "numeric"
})
const dayLabel = date => dayFormat.format(new Date(`${date}T12:00:00+07:00`))

function shiftDate(date, days) {
  const day = new Date(`${date}T00:00:00Z`)
  day.setUTCDate(day.getUTCDate() + days)
  return day.toISOString().slice(0, 10)
}

// Một đơn trên bảng của quản lý, kèm các nút chuyển trạng thái hợp lệ
function ManagerOrderCard({ order, busy, onAction }) {
  const actions = MANAGER_ACTIONS[order.status] ?? []
  return (
    <article className="pk-order">
      <header className="pk-order__head">
        <div>
          <h3>
            <span className="pk-order__clock">{timeFormat.format(new Date(order.pickupAt))}</span>
            Đơn {orderCode(order._id)}
          </h3>
          <p className="pk-order__time">Điện thoại khách: <a href={`tel:${order.phone}`}>{order.phone}</a></p>
        </div>
        <span className={`pk-status pk-status--${order.status}`}>{STATUS_LABELS[order.status] ?? order.status}</span>
      </header>

      <OrderTimes order={order} />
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
          <p>{order.note ? `Ghi chú: ${order.note}` : "Không có ghi chú."}</p>
        </div>
        <div className="pk-order__side">
          <p className="pk-order__total">Tổng <strong>{formatPrice(order.total)}</strong></p>
        </div>
      </footer>

      {actions.length > 0 && (
        <div className="pk-order__actions">
          {actions.map(action => (
            <button key={action.to} type="button" disabled={busy}
                    className={`pk-btn pk-btn--sm ${action.danger ? "pk-btn--danger" : "pk-btn--solid"}`}
                    onClick={() => onAction(order, action)}>
              {action.label}
            </button>
          ))}
        </div>
      )}
    </article>
  )
}

// Bảng đơn của quản lý: lọc theo ngày hẹn và trạng thái, chuyển trạng thái đơn
function ManagerBoard() {
  const [date, setDate] = useState(vnToday)
  const [statusFilter, setStatusFilter] = useState("")   // "" là mọi trạng thái
  const [orders, setOrders] = useState([])
  const [summary, setSummary] = useState(null)           // { date, total, byStatus }
  const [loadState, setLoadState] = useState("loading")  // loading | error | ready
  const [error, setError] = useState("")
  const [notice, setNotice] = useState(null)             // { type: "ok" | "error", text }
  const [busyId, setBusyId] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  // GET /manager/orders và GET /manager/pickup-summary, chạy lại khi đổi ngày, đổi bộ lọc hoặc bấm "Tải lại"
  useEffect(() => {
    let ignore = false
    setLoadState("loading")
    setError("")
    Promise.all([orderApi.listForManager({ date, status: statusFilter }), orderApi.getSummary(date)])
      .then(([list, counts]) => {
        if (ignore) return
        setOrders(list)
        setSummary(counts)
        setLoadState("ready")
      })
      .catch(err => {
        if (ignore) return
        setError(err.message)
        setLoadState("error")
      })
    return () => { ignore = true }
  }, [date, statusFilter, reloadKey])

  const reload = () => setReloadKey(key => key + 1)

  function chooseDate(next) {
    if (!next) return   // không cho để trống ngày
    setDate(next)
    setNotice(null)
  }

  async function changeStatus(order, action) {
    if (action.danger && !window.confirm(`Hủy đơn ${orderCode(order._id)}? Khách sẽ thấy đơn bị hủy.`)) return
    setBusyId(order._id)
    setNotice(null)
    try {
      await orderApi.setStatus(order._id, action.to)
      setNotice({ type: "ok", text: `Đơn ${orderCode(order._id)} đã chuyển sang "${STATUS_LABELS[action.to]}".` })
    } catch (err) {
      setNotice({ type: "error", text: err.message })
    } finally {
      setBusyId(null)
      reload()   // lấy lại danh sách và số tổng hợp, kể cả khi lỗi vì có thể người khác vừa đổi trạng thái
    }
  }

  const loading = loadState === "loading"

  return (
    <>
      <div className="pk-filter">
        <button type="button" className="pk-btn pk-btn--sm" aria-label="Ngày trước"
                onClick={() => chooseDate(shiftDate(date, -1))}>‹</button>
        <label className="pk-filter__date">
          <span>Ngày hẹn</span>
          <input type="date" value={date} onChange={event => chooseDate(event.target.value)} />
        </label>
        <button type="button" className="pk-btn pk-btn--sm" aria-label="Ngày sau"
                onClick={() => chooseDate(shiftDate(date, 1))}>›</button>
        <button type="button" className="pk-btn pk-btn--sm" onClick={() => chooseDate(vnToday())}
                disabled={date === vnToday()}>Hôm nay</button>
        <p className="pk-filter__day">{dayLabel(date)}</p>
        <button type="button" className="pk-btn pk-btn--sm pk-filter__reload" onClick={reload} disabled={loading}>
          {loading ? "Đang tải..." : "Tải lại"}
        </button>
      </div>

      {/* Tổng hợp theo trạng thái, đồng thời là bộ lọc */}
      <div className="pk-chips" role="group" aria-label="Lọc theo trạng thái">
        <button type="button" aria-pressed={statusFilter === ""}
                className={`pk-chip${statusFilter === "" ? " pk-chip--on" : ""}`}
                onClick={() => setStatusFilter("")}>
          Tất cả <span className="pk-chip__count">{summary?.total ?? "–"}</span>
        </button>
        {STATUSES.map(status => (
          <button key={status} type="button" aria-pressed={statusFilter === status}
                  className={`pk-chip${statusFilter === status ? " pk-chip--on" : ""}`}
                  onClick={() => setStatusFilter(status)}>
            {STATUS_LABELS[status]} <span className="pk-chip__count">{summary?.byStatus?.[status] ?? "–"}</span>
          </button>
        ))}
      </div>

      <p className="admin-note">Số liệu tính theo ngày hẹn nhận. Giờ hiển thị theo giờ Việt Nam. Nhấn Tải lại để xem cập nhật mới nhất.</p>
      {loading && orders.length > 0 && <p className="admin-note" role="status">Đang cập nhật danh sách…</p>}
      {notice && (
        <p className={`pk-notice ${notice.type === "ok" ? "pk-notice--info" : "pk-notice--error"}`}
           role={notice.type === "ok" ? "status" : "alert"}>
          {notice.text}
        </p>
      )}

      {loadState === "error" ? (
        <p className="pk-notice pk-notice--error" role="alert">
          Không tải được danh sách đơn: {error}{" "}
          <button type="button" className="pk-link" onClick={reload}>Thử lại</button>
        </p>
      ) : loading && orders.length === 0 ? (
        <p className="page-note">Đang tải danh sách đơn...</p>
      ) : orders.length === 0 ? (
        <p className="page-note">
          {statusFilter ? `Không có đơn "${STATUS_LABELS[statusFilter]}" hẹn nhận trong ngày này.` : "Không có đơn nào hẹn nhận trong ngày này."}
        </p>
      ) : (
        <div className={`pk-orders${loading ? " admin-loading" : ""}`} aria-busy={loading}>
          {orders.map(order => (
            <ManagerOrderCard key={order._id} order={order} busy={busyId !== null || loading} onAction={changeStatus} />
          ))}
        </div>
      )}
    </>
  )
}

// Trang /quan-ly/pickup. Chỉ tài khoản quản lý mới thấy bảng đơn; server cũng tự chặn bằng 401 và 403.
export default function ManagerPickupPage() {
  const account = useSession(state => state.account)

  return (
    <AdminLayout title="Quản lý pickup" description="Theo dõi đơn theo ngày hẹn và cập nhật từng bước chuẩn bị cho khách.">
      <section className="pk-section">
        <h2>Đơn pickup theo ngày hẹn</h2>
        {account?.role === "admin" ? (
          <ManagerBoard key={account.id} />
        ) : (
          <p className="pk-notice pk-notice--info">
            Trang này dành cho tài khoản quản lý.
          </p>
        )}
      </section>
    </AdminLayout>
  )
}
