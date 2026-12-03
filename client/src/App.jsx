import { Route, Routes } from "react-router-dom"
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

// SÂN THỬ của TV2. Khi ghép vào repo nhóm, chỉ lấy các dòng <Route> bên dưới
// (và các dòng import tương ứng) thêm vào App.jsx của nhóm, không copy cả file này.
// Thanh điều hướng tạm đã bỏ: trang nào giờ cũng có header riêng.
export default function App() {
  return (
    <>
      <CartSync />   {/* đồng bộ giỏ của TV4 với nháp trên server */}
      <Routes>
        {/* Các trang thực đơn của TV2, đặt trong khung chung (thanh điều hướng, banner, chân trang) */}
        <Route element={<MenuLayout />}>
          <Route path="/thuc-don" element={<MenuPage />} />
          <Route path="/thuc-don/:id" element={<MenuDetailPage />} />
          <Route path="*" element={<MenuPage />} />
        </Route>
        <Route element={<MenuLayout title="Quản lý thực đơn" />}>
          <Route path="/quan-ly/thuc-don" element={<AdminMenuPage />} />   {/* sau này bọc ProtectedRoute của TV1 */}
        </Route>
        <Route path="/gioi-thieu" element={<AboutPage />} />
        {/* Các trang của TV4 */}
        <Route path="/gio-hang" element={<CartPage />} />
        <Route path="/lich-su" element={<HistoryPage />} />
        <Route path="/quan-ly/pickup" element={<ManagerPickupPage />} />   {/* sau này bọc ProtectedRoute của TV1 */}
        <Route path="/lien-he" element={<ContactPage />} />
      </Routes>
    </>
  )
}