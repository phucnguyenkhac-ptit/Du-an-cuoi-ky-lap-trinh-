import { useEffect, useLayoutEffect } from "react"
import { createPortal } from "react-dom"
import { NavLink, useLocation } from "react-router-dom"
import { useCart } from "../store/cartStore"
import { useSession } from "../store/session"
import "../styles/menu-header.css"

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

  useLayoutEffect(() => {
    const root = document.getElementById("menu-header-root")
    const header = root.querySelector(".vq-header")
    const topBar = document.querySelector(".top-bar")

    function positionHeader() {
      const top = Math.max(0, topBar?.getBoundingClientRect().bottom ?? 0)
      header.style.top = `${top}px`
      root.style.height = `${header.getBoundingClientRect().height}px`
    }

    positionHeader()
    const observer = new ResizeObserver(positionHeader)
    observer.observe(header)
    if (topBar) observer.observe(topBar)
    window.addEventListener("scroll", positionHeader, { passive: true })
    window.addEventListener("resize", positionHeader)

    return () => {
      observer.disconnect()
      window.removeEventListener("scroll", positionHeader)
      window.removeEventListener("resize", positionHeader)
    }
  }, [])

  useEffect(() => {
    const title = pageTitle(pathname)
    document.title = `${title} | Vị Quê Restaurant`
    const heading = document.querySelector(".banner-menu-detail h2")
    if (heading) heading.textContent = title
  }, [pathname])

  return <>{createPortal(
    <header className="vq-header">
      <div className="vq-header__main">
        <a className="vq-header__brand" href="/" aria-label="Trang chủ Vị Quê">
          <img src="/images/logo-vi-que.svg" alt="Vị Quê Restaurant" />
        </a>
        <nav className="vq-header__pages" aria-label="Điều hướng chính">
          <a href="/">Trang chủ</a>
          <NavLink to="/thuc-don">Thực đơn</NavLink>
          <a href="/about.html">Giới thiệu</a>
          <a href="/contact.html">Liên hệ</a>
          <a className="vq-header__reserve" href="/reserve.html">Đặt Bàn</a>
        </nav>
      </div>
      {(account?.role === "admin" || !account) && <div className="vq-header__tools">
        {account?.role === "admin" && <nav className="vq-header__actions" aria-label="Quản lý nhà hàng">
          <a href="/admin">Tổng quan quản lý</a>
          <NavLink to="/quan-ly/thuc-don">Quản lý thực đơn</NavLink>
          <NavLink to="/quan-ly/pickup">Quản lý pickup</NavLink>
        </nav>}
        {!account && <div className="vq-header__account"><a href="/login.html">Đăng nhập</a></div>}
      </div>}

    </header>,
    document.getElementById("menu-header-root")
  )}
  {account?.role !== "admin" && createPortal(
    <nav className="vq-order-tools" aria-label="Giỏ hàng và đơn của bạn">
      <NavLink className="vq-order-tools__cart" to="/gio-hang">Giỏ hàng <span className="vq-header__count" aria-label={`${count} phần món`}>{count}</span></NavLink>
      {account && <NavLink className="vq-order-tools__history" to="/lich-su">Lịch sử đơn</NavLink>}
    </nav>,
    document.getElementById("menu-tools-root")
  )}
  </>
}
