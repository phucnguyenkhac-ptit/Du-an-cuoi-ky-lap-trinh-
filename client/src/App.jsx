import { Link, Route, Routes, useLocation } from "react-router-dom"
import MenuPage from "./pages/MenuPage"
import MenuDetailPage from "./pages/MenuDetailPage"
import AdminMenuPage from "./pages/AdminMenuPage"
import AboutPage from "./pages/AboutPage"

// SÂN THỬ của TV2. Khi ghép vào repo nhóm, chỉ lấy 4 dòng <Route> bên dưới
// (và 4 dòng import) thêm vào App.jsx của nhóm, không copy cả file này.
export default function App() {
  const { pathname } = useLocation()
  const showTempNav = pathname !== "/gioi-thieu"   // trang Giới thiệu có header riêng

  return (
    <>
      {showTempNav && (
        <nav style={{ display: "flex", gap: 16, padding: "12px 16px", background: "#fff", borderBottom: "1px solid #eadfce" }}>
          <Link to="/thuc-don">Thực đơn</Link>
          <Link to="/gioi-thieu">Giới thiệu</Link>
          <Link to="/quan-ly/thuc-don">Quản lý thực đơn</Link>
        </nav>
      )}
      <Routes>
        <Route path="/thuc-don" element={<MenuPage />} />
        <Route path="/thuc-don/:id" element={<MenuDetailPage />} />
        <Route path="/gioi-thieu" element={<AboutPage />} />
        <Route path="/quan-ly/thuc-don" element={<AdminMenuPage />} />   {/* sau này bọc ProtectedRoute của TV1 */}
        <Route path="*" element={<MenuPage />} />
      </Routes>
    </>
  )
}
