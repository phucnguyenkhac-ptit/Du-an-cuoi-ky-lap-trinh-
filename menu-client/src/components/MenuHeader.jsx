import { useEffect } from "react"
import { createPortal } from "react-dom"
import { NavLink, useLocation } from "react-router-dom"
import { useCart } from "../store/cartStore"
import { useSession } from "../store/session"
import "../styles/menu-header.css"
import "../../../client/admin.css"

const pageTitle = path => {
  if (path === "/quan-ly/thuc-don") return "Quản lý thực đơn"
  if (path === "/quan-ly/pickup") return "Quản lý pickup"
  if (path === "/gio-hang") return "Giỏ hàng"
  if (path === "/lich-su") return "Lịch sử đơn"
  return "Thực đơn"
}

export default function MenuHeader() {
  const { pathname } = useLocation()
  const account = useSession(state => state.account)
  const count = useCart(state => state.items.reduce((sum, line) => sum + line.quantity, 0))

  useEffect(() => {
    const title = pageTitle(pathname)
    document.title = `${title} | Vị Quê Restaurant`
    const heading = document.querySelector(".banner-menu-detail h2")
    if (heading) heading.textContent = title
  }, [pathname])

  return createPortal(
    account?.role === "admin" ? (
      <nav className="vq-order-tools vq-order-tools--admin" aria-label="Quản lý nhà hàng">
        <a href="/admin">Tổng quan quản lý</a>
        <NavLink to="/quan-ly/thuc-don">Quản lý thực đơn</NavLink>
        <NavLink to="/quan-ly/pickup">Quản lý pickup</NavLink>
      </nav>
    ) : (
      <nav className="vq-order-tools" aria-label="Giỏ hàng và đơn của bạn">
        <NavLink className="vq-order-tools__cart" to="/gio-hang">Giỏ hàng <span className="vq-header__count" aria-label={`${count} phần món`}>{count}</span></NavLink>
        {account && <NavLink className="vq-order-tools__history" to="/lich-su">Lịch sử đơn</NavLink>}
      </nav>
    ),
    document.getElementById("menu-tools-root")
  )
}

