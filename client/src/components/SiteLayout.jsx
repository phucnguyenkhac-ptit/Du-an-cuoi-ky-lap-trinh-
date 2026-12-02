import { useEffect, useRef, useState } from "react"
import { Link, NavLink } from "react-router-dom"
import DemoAccountBar from "./DemoAccountBar.jsx"
import { useDemoSession } from "../store/demoSession.temp.js"
import { useCart } from "../store/cartStore.js"
import "../styles/site-layout.css"

// Khung chung cho các trang của TV4: thanh trên cùng, thanh điều hướng, banner, chân trang
// và nút lên đầu trang, chuyển từ menu.html, menu.css, menu.js của nguyên mẫu.
// Dùng: <SiteLayout title="Giỏ hàng"> ...nội dung trang... </SiteLayout>
// Bốn tùy chọn thêm, trang nào không truyền thì giữ nguyên như cũ:
// - banner: phần banner riêng của trang, thay cho banner mặc định (ảnh và tiêu đề)
// - className: class gắn thêm vào khung ngoài cùng để trang tự chỉnh bố cục
// - showDemoBar: đặt false để ẩn khung chọn tài khoản demo
// - contentTag: thẻ bọc nội dung, mặc định "main". Đặt "div" khi trang con đã tự có thẻ <main>

const NAV_LINKS = [
  { to: "/", label: "Trang chủ", end: true },
  { to: "/thuc-don", label: "Thực đơn" },
  { to: "/gioi-thieu", label: "Giới thiệu" },
  { to: "/lien-he", label: "Liên hệ" },
  { to: "/gio-hang", label: "Giỏ hàng" }
]

const activeClass = ({ isActive }) => (isActive ? "active" : undefined)

// Theo dõi vị trí cuộn: ẩn thanh trên cùng, làm đặc thanh điều hướng, hiện nút lên đầu trang
function useScrollState() {
  const [scrolled, setScrolled] = useState(false)
  const [showTop, setShowTop] = useState(false)
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40)
      setShowTop(window.scrollY > 400)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])
  return { scrolled, showTop }
}

// Thanh trên cùng và thanh điều hướng đều nằm cố định, đè lên đầu trang. Đo chiều cao của chúng để:
// - đặt thanh điều hướng ngay dưới thanh trên cùng (menu.js của nguyên mẫu cũng làm vậy)
// - chừa chỗ ở đầu banner cho tiêu đề không bị che, kể cả khi menu xuống dòng trên màn hình hẹp
function useHeaderHeights(topBarRef, navRef) {
  const [heights, setHeights] = useState({ topBar: 40, nav: 70 })
  useEffect(() => {
    const measure = () => {
      if (window.scrollY > 40) return   // khi đã cuộn, thanh điều hướng thu gọn nên không lấy số đo lúc đó
      const topBar = topBarRef.current?.offsetHeight ?? 40
      const nav = navRef.current?.offsetHeight ?? 70
      setHeights(old => (old.topBar === topBar && old.nav === nav ? old : { topBar, nav }))
    }
    measure()
    window.addEventListener("resize", measure)
    const observer = "ResizeObserver" in window ? new ResizeObserver(measure) : null
    if (observer && navRef.current) observer.observe(navRef.current)
    return () => {
      window.removeEventListener("resize", measure)
      observer?.disconnect()
    }
  }, [topBarRef, navRef])
  return heights
}

export default function SiteLayout({
  title,
  bannerImage = "/images/bannermenu.jpg",
  banner,
  className = "",
  showDemoBar = true,
  contentTag: Content = "main",
  children
}) {
  const { scrolled, showTop } = useScrollState()
  const topBarRef = useRef(null)
  const navRef = useRef(null)
  const heights = useHeaderHeights(topBarRef, navRef)
  const account = useDemoSession(state => state.account)
  const cartCount = useCart(state => state.items.reduce((sum, line) => sum + line.quantity, 0))

  useEffect(() => {
    const oldTitle = document.title
    document.title = `${title} | Vị Quê Restaurant`
    document.body.classList.add("site-body")   // bỏ giới hạn bề rộng của #root, chỉ ở các trang dùng khung này
    return () => {
      document.title = oldTitle
      document.body.classList.remove("site-body")
    }
  }, [title])

  return (
    <div className={`site-layout${className ? ` ${className}` : ""}`} style={{ "--header-h": `${heights.topBar + heights.nav}px` }}>
      {/* Thanh trên cùng */}
      <div ref={topBarRef} className={`top-bar${scrolled ? " hidden" : ""}`}>
        <div className="top-bar-left">
          <h5>Vị Quê Restaurant - Authentic Vietnamese Cuisine in Ha Noi Old Quarter</h5>
        </div>
        <div className="top-bar-right">
          <a href="tel:+84896415313" className="contact-button-top">+84896415313</a>
          <a href="mailto:viquerestaurant@gmail.com" className="contact-button-top">EMAIL US</a>
        </div>
      </div>

      {/* Thanh điều hướng */}
      <header id="navbar" ref={navRef} className={scrolled ? "scrolled" : undefined} style={scrolled ? undefined : { top: heights.topBar }}>
        <div className="logo">
          <Link to="/" className="logomain">
            <img src="/images/logo-vi-que.svg" alt="Vị Quê Restaurant" />
          </Link>
        </div>
        <nav className="navbar">
          {NAV_LINKS.map(link => (
            <NavLink key={link.to} to={link.to} end={link.end} className={activeClass}>
              {link.label}{link.to === "/gio-hang" && cartCount > 0 ? ` (${cartCount})` : ""}
            </NavLink>
          ))}
          {account?.role === "customer" && <NavLink to="/lich-su" className={activeClass}>Lịch sử</NavLink>}
          {account?.role === "admin" && <NavLink to="/quan-ly/pickup" className={activeClass}>Quản lý pickup</NavLink>}
          {account?.role === "admin" && <NavLink to="/quan-ly/thuc-don" className={activeClass}>Quản lý thực đơn</NavLink>}
          <Link to="/dat-ban" className="btn-reserve">Đặt Bàn</Link>
        </nav>
      </header>

      {banner ?? (
        <section className="page-banner">
          <img src={bannerImage} alt="" />
          <h1>{title}</h1>
        </section>
      )}

      <Content className="page-content">
        {showDemoBar && <DemoAccountBar />}
        {children}
      </Content>

      {/* Chân trang */}
      <footer className="footer">
        <div className="footer-top">
          <div className="footer-contact">
            <p><strong>Hotline:</strong> <a href="tel:+84896415313" className="contact-button">+84896415313</a></p>
            <p>Email: viquerestaurant@gmail.com</p>
          </div>
          <div className="footer-hour">
            <p><strong>Opening Hours</strong></p>
            <p>10:30am - 10pm, Monday - Sunday</p>
          </div>
          <div className="footer-address">
            <p><strong>Address</strong></p>
            <p>Hang Trong, Hoan Kiem, Ha Noi, Viet Nam</p>
          </div>
        </div>

        <hr />

        <div className="footer-middle">
          <div className="copyright">
            <p>&copy; 2026 Vị Quê Restaurant</p>
          </div>
          <div className="social-media">
            <a href="https://www.facebook.com/share/18QTEhTKpm/" target="_blank" rel="noreferrer">Facebook</a>
            <a href="https://www.instagram.com/kh.phuc/" target="_blank" rel="noreferrer">Instagram</a>
            <a href="https://www.tiktok.com/@khacphuc_03?lang=vi-VN" target="_blank" rel="noreferrer">Tiktok</a>
          </div>
        </div>

        <hr />

        <div className="footer-bottom">
          <h4>CÔNG TY CỔ PHẦN HA NOI CHEF</h4>
          <ul className="plus-list">
            <li>Địa chỉ văn phòng: Số 1, Phố Hàng Trống, Quận Hoàn Kiếm, Hà Nội</li>
            <li>Số Giấy CNĐKDN: 0110694907, đăng ký lần đầu ngày 23/04/2023. Nơi cấp: Sở Kế hoạch và Đầu tư Thành phố Hà Nội - Phòng Đăng ký Kinh doanh</li>
            <li>
              <strong>Thông tin liên hệ:</strong><br />
              <strong>Điện Thoại</strong>
              <a href="tel:+84896415313" className="contact-button">+84896415313</a><br />
              <strong>Email</strong>
              <a href="mailto:viquerestaurant@gmail.com" className="contact-button">viquerestaurant@gmail.com</a>
            </li>
          </ul>
        </div>
      </footer>

      <button
        id="back-to-top"
        type="button"
        className={showTop ? "visible" : undefined}
        aria-label="Về đầu trang"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      >
        &#8679;
      </button>
    </div>
  )
}