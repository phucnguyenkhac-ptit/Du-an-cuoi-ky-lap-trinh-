import { createRoot } from "react-dom/client"
import { BrowserRouter, Routes, Route } from "react-router-dom"
import MenuPage from "./pages/MenuPage"
import MenuDetailPage from "./pages/MenuDetailPage"

import AdminMenuPage from "./pages/AdminMenuPage"

createRoot(document.getElementById("menu-root")).render(
  <BrowserRouter>
    <Routes>
      <Route path="/quan-ly/thuc-don" element={<AdminMenuPage />} />
      <Route path="/thuc-don" element={<MenuPage />} />
      <Route path="/thuc-don/:id" element={<MenuDetailPage />} />
    </Routes>
  </BrowserRouter>
)
