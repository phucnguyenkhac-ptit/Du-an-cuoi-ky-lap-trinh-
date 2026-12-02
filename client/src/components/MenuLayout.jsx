import { useEffect } from "react"
import { Outlet, useLocation, useNavigationType } from "react-router-dom"
import SiteLayout from "./SiteLayout.jsx"
import "../styles/menu-theme.css"

// Bọc các trang thực đơn của TV2 (MenuPage, MenuDetailPage) trong khung chung của TV4:
// thanh trên cùng, thanh điều hướng, banner và chân trang. Không sửa file nào của TV2;
// gam màu và cỡ chữ được chỉnh ở styles/menu-theme.css.
export default function MenuLayout() {
  const { pathname } = useLocation()
  const navigationType = useNavigationType()

  // Bấm vào một món ở cuối danh sách thì trang chi tiết mở từ đầu trang.
  // Bấm nút Back của trình duyệt (POP) thì để trình duyệt tự lo vị trí cuộn.
  useEffect(() => {
    if (navigationType !== "POP") window.scrollTo(0, 0)
  }, [pathname, navigationType])

  return (
    <SiteLayout title="Thực đơn" className="mn-page" contentTag="div" showDemoBar={false}>
      <Outlet />
    </SiteLayout>
  )
}