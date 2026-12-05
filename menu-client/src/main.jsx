import { useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter, Routes, Route, Link } from "react-router-dom"
import MenuPage from "./pages/MenuPage"
import MenuDetailPage from "./pages/MenuDetailPage"

import AdminMenuPage from "./pages/AdminMenuPage"

import ManagerPickupPage from "./pages/ManagerPickupPage"
import CartPage from "./pages/CartPage"
import HistoryPage from "./pages/HistoryPage"
import CartSync from "./components/CartSync"
import { useCart } from "./store/cartStore"
import { useSession, refreshSession } from "./store/session"

function App() {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState("")
  const account = useSession(state => state.account)
  const count = useCart(state => state.items.reduce((sum, line) => sum + line.quantity, 0))
  async function refresh() {
    try {
      await refreshSession()
      setError("")
      setReady(true)
    } catch (error) {
      setError(error.message)
    }
  }
  useEffect(() => {
    refresh()
    window.addEventListener("focus", refresh)
    return () => window.removeEventListener("focus", refresh)
  }, [])
  if (error) return <p role="alert">{error} <button onClick={refresh}>Thử lại</button></p>
  if (!ready) return <p role="status">Đang tải thông tin tài khoản…</p>
  return <>
    <CartSync />
    <nav aria-label="Đặt món" style={{ padding: "16px", display: "flex", gap: "20px", flexWrap: "wrap" }}>
      <Link to="/thuc-don">Thực đơn</Link>
      <Link to="/gio-hang">Giỏ hàng ({count})</Link>
      {account?.role === "customer" && <Link to="/lich-su">Lịch sử đơn</Link>}
      {account?.role === "admin" && <><Link to="/quan-ly/thuc-don">Quản lý thực đơn</Link><Link to="/quan-ly/pickup">Quản lý pickup</Link></>}
      {account ? <span>Xin chào, {account.name}!</span> : <a href="/login.html">Đăng nhập để đặt món</a>}
    </nav>
    <Routes>
      <Route path="/quan-ly/pickup" element={<ManagerPickupPage />} />
      <Route path="/gio-hang" element={<CartPage />} />
      <Route path="/lich-su" element={<HistoryPage />} />
      <Route path="/quan-ly/thuc-don" element={<AdminMenuPage />} />
      <Route path="/thuc-don" element={<MenuPage />} />
      <Route path="/thuc-don/:id" element={<MenuDetailPage />} />
    </Routes>
  </>
}

createRoot(document.getElementById("menu-root")).render(
  <BrowserRouter><App /></BrowserRouter>
)
