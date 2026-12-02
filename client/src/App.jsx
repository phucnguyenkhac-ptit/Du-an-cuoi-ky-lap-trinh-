import { Link, Route, Routes, useLocation } from "react-router-dom"
import MenuPage from "./pages/MenuPage"
import MenuDetailPage from "./pages/MenuDetailPage"
import AdminMenuPage from "./pages/AdminMenuPage"
import AboutPage from "./pages/AboutPage"
import CartPage from "./pages/CartPage"
import HistoryPage from "./pages/HistoryPage"
import ManagerPickupPage from "./pages/ManagerPickupPage"
import ContactPage from "./pages/ContactPage"
import MenuLayout from "./components/MenuLayout"
import CartSync from "./components/CartSync"
import { useCart } from "./store/cartStore"

// Chỉ trang quản lý thực đơn còn dùng thanh điều hướng tạm; các trang khác đều đã có header riêng
const TEMP_NAV_PATHS = ["/quan-ly/thuc-don"]

// SÂN THỬ của TV2. Khi ghép vào repo nhóm, chỉ lấy 4 dòng <Route> bên dưới
// (và 4 dòng import) thêm vào App.jsx của nhóm, không copy cả file này.
export default function App() {
  const { pathname } = useLocation()
  const showTempNav = TEMP_NAV_PATHS.includes(pathname)
  const cartCount = useCart(state => state.items.reduce((sum, line) => sum + line.quantity, 0))

  return (
    <>
      <CartSync />   {/* đồng bộ giỏ của TV4 với nháp trên server */}
      {showTempNav && (
        <nav style={{ display: "flex", gap: 16, padding: "12px 16px", background: "#fff", borderBottom: "1px solid #eadfce" }}>
          <Link to="/thuc-don">Thực đơn</Link>
          <Link to="/gioi-thieu">Giới thiệu</Link>
          <Link to="/lien-he">Liên hệ</Link>
          <Link to="/quan-ly/thuc-don">Quản lý thực đơn</Link>
          <Link to="/gio-hang">Giỏ hàng{cartCount > 0 ? ` (${cartCount})` : ""}</Link>
        </nav>
      )}
      <Routes>
        {/* Trang thực đơn của TV2, đặt trong khung chung (thanh điều hướng, banner, chân trang) */}
        <Route element={<MenuLayout />}>
          <Route path="/thuc-don" element={<MenuPage />} />
          <Route path="/thuc-don/:id" element={<MenuDetailPage />} />
          <Route path="*" element={<MenuPage />} />
        </Route>
        <Route path="/gioi-thieu" element={<AboutPage />} />
        <Route path="/quan-ly/thuc-don" element={<AdminMenuPage />} />   {/* sau này bọc ProtectedRoute của TV1 */}
        {/* Các trang của TV4 */}
        <Route path="/gio-hang" element={<CartPage />} />
        <Route path="/lich-su" element={<HistoryPage />} />
        <Route path="/quan-ly/pickup" element={<ManagerPickupPage />} />   {/* sau này bọc ProtectedRoute của TV1 */}
        <Route path="/lien-he" element={<ContactPage />} />
      </Routes>
    </>
  )
}