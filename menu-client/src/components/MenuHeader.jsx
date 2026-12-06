import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { NavLink, useLocation } from "react-router-dom"
import { useCart } from "../store/cartStore"
import { useSession, refreshSession } from "../store/session"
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
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    const topBar = document.querySelector(".top-bar")
    const measure = () => document.documentElement.style.setProperty("--vq-topbar-height", `${topBar?.offsetHeight ?? 0}px`)
    measure()
    const observer = new ResizeObserver(measure)
    if (topBar) observer.observe(topBar)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const title = pageTitle(pathname)
    document.title = `${title} | Vị Quê Restaurant`
    const heading = document.querySelector(".banner-menu-detail h2")
    if (heading) heading.textContent = title
    setError("")
  }, [pathname])

  async function logout() {
    setBusy(true)
    setError("")
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" })
      if (!response.ok) throw new Error("Chưa đăng xuất được. Vui lòng thử lại.")
      useSession.setState({ account: null })
      useCart.getState().applyServer({ items: [], draftId: null })
      await refreshSession()
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  return createPortal(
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
      <div className="vq-header__tools">
        <nav className="vq-header__actions" aria-label={account?.role === "admin" ? "Quản lý nhà hàng" : "Đặt món"}>
          {account?.role === "admin" ? <>
            <a href="/admin">Tổng quan quản lý</a>
            <NavLink to="/quan-ly/thuc-don">Quản lý thực đơn</NavLink>
            <NavLink to="/quan-ly/pickup">Quản lý pickup</NavLink>
          </> : <>
            <NavLink to="/gio-hang">Giỏ hàng <span className="vq-header__count" aria-label={`${count} phần món`}>{count}</span></NavLink>
            {account && <NavLink to="/lich-su">Lịch sử đơn</NavLink>}
          </>}
        </nav>
        <div className="vq-header__account">
          {account ? <>
            <span className="vq-header__greeting">Xin chào, {account.name}!</span>
            <button type="button" disabled={busy} onClick={logout}>{busy ? "Đang đăng xuất…" : "Đăng xuất"}</button>
          </> : <a href="/login.html">Đăng nhập</a>}
        </div>
      </div>
      {error && <p className="vq-header__error" role="alert">{error}</p>}
    </header>,
    document.getElementById("menu-header-root")
  )
}
