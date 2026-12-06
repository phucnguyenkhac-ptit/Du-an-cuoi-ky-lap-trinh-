import { useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter, Routes, Route } from "react-router-dom"
import MenuHeader from "./components/MenuHeader"
import MenuPage from "./pages/MenuPage"
import MenuDetailPage from "./pages/MenuDetailPage"

import AdminMenuPage from "./pages/AdminMenuPage"

import ManagerPickupPage from "./pages/ManagerPickupPage"
import CartPage from "./pages/CartPage"
import HistoryPage from "./pages/HistoryPage"
import CartSync from "./components/CartSync"
import { refreshSession } from "./store/session"

function App() {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState("")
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
    <MenuHeader />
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
