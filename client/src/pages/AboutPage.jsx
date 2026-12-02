import { useEffect, useRef, useState } from "react"
import { Link, NavLink } from "react-router-dom"
import "../styles/about.css"

// Trang Giới thiệu, chuyển từ about.html của nguyên mẫu.
// Header (top-bar + navbar) và footer hiện nằm ngay trong trang này để giữ đúng giao diện gốc.
// TODO: nếu nhóm có Layout dùng chung (Header/Footer), xóa hai phần đó khỏi file này.
// Các đường dẫn /lien-he, /dat-ban cần thống nhất với bạn làm trang Liên hệ và Đặt bàn.

const NAV_LINKS = [
  { to: "/", label: "Trang chủ", end: true },
  { to: "/thuc-don", label: "Thực đơn" },
  { to: "/gioi-thieu", label: "Giới thiệu" },
  { to: "/lien-he", label: "Liên hệ" }
]

const FEATURES = [
  {
    title: "Trang trí & Không gian độc đáo",
    text: "Ngôi nhà ống 2 cửa truyền thống với tông màu đất, tôn vinh làng nghề thủ công địa phương qua tường đất sét, đá ong, tranh dân gian, gốm cổ và vải thủ công."
  },
  {
    title: "Công thức bí truyền",
    text: "Thực đơn kết hợp nguyên liệu tươi cùng thảo dược, lấy cảm hứng từ các phương pháp nấu ăn truyền thống của nhân dân Việt Nam 3 miền."
  },
  {
    title: "Phương thức nấu ăn sáng tạo",
    text: "Sử dụng kỹ thuật nấu ăn cổ điển kết hợp các phương pháp hiện đại để nâng tầm ẩm thực Việt, đồng thời giữ trọn vẹn hương vị truyền thống trong từng món ăn."
  },
  {
    title: "Vị trí đắc địa",
    text: "Tọa lạc ngay trung tâm phố cổ Hà Nội, con phố nổi tiếng với những hàng quán và di sản văn hóa lâu đời của Thủ đô ngàn năm văn hiến."
  }
]

// Khối "ảnh + chữ" lặp lại 4 lần (câu chuyện, không gian, đầu bếp, nhân viên)
const SECTIONS = [
  {
    key: "story", imageFirst: false, img: "/images/story.jpg", alt: "Câu chuyện thương hiệu",
    title: "Câu chuyện thương hiệu",
    text: "Vị Quê lấy cảm hứng từ những giá trị truyền thống của ẩm thực Việt Nam, kết hợp cùng hơi thở hiện đại để tạo nên một hành trình vị giác đầy cảm xúc. Mỗi món ăn không chỉ là hương vị, mà còn là một câu chuyện về ký ức và quê hương."
  },
  {
    key: "space", imageFirst: true, img: "/images/space.jpg", alt: "Không gian nhà hàng",
    title: "Không gian & Kiến trúc",
    text: "Vị Quê được xây dựng trên nền căn biệt thự cổ gần 100 tuổi, mang đậm dấu ấn của thời gian. Không gian được bài trí theo phong cách tân cổ điển với những đường nét thanh lịch và tinh tế, mang lại sự thoải mái và bình yên cho thực khách khi ghé thăm."
  },
  {
    key: "chef", imageFirst: false, img: "/images/chef.jpg", alt: "Đội ngũ đầu bếp",
    title: "Đội ngũ đầu bếp",
    text: "Đội ngũ đầu bếp của Vị Quê là những người đam mê và tận tâm với nghề, luôn nỗ lực để mang đến những món ăn ngon nhất cho thực khách. Họ không chỉ là những nghệ nhân ẩm thực mà còn là những người kể chuyện qua từng món ăn, truyền tải hương vị và ký ức của quê hương."
  },
  {
    key: "team", imageFirst: true, img: "/images/team.jpg", alt: "Đội ngũ nhân viên",
    title: "Đội ngũ nhân viên",
    text: "Đội ngũ nhân viên của Vị Quê luôn sẵn sàng phục vụ với sự nhiệt tình và chuyên nghiệp, mang đến trải nghiệm tuyệt vời cho khách hàng. Chúng tôi tin rằng dịch vụ tốt là một phần quan trọng trong việc tạo nên sự hài lòng và ấn tượng tốt đối với thực khách."
  }
]

// Theo dõi vị trí cuộn: thu gọn top-bar/navbar và hiện nút "lên đầu trang"
function useScrollState() {
  const [scrolled, setScrolled] = useState(false)
  const [showTop, setShowTop] = useState(false)
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 60)
      setShowTop(window.scrollY > 500)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])
  return { scrolled, showTop }
}

// Hiệu ứng hiện dần khi cuộn tới: thêm class sr-visible cho các phần tử .sr-hidden
function useScrollReveal(rootRef) {
  useEffect(() => {
    const els = rootRef.current ? rootRef.current.querySelectorAll(".sr-hidden") : []
    if (!("IntersectionObserver" in window)) {
      els.forEach(el => el.classList.add("sr-visible"))
      return
    }
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("sr-visible")
          io.unobserve(entry.target)
        }
      })
    }, { threshold: 0.1, rootMargin: "0px 0px -6% 0px" })
    els.forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [rootRef])
}

// Vệt sáng mờ đi theo con trỏ chuột (chỉ trên thiết bị có chuột)
function useCursorGlow(glowRef) {
  useEffect(() => {
    const el = glowRef.current
    if (!el || !window.matchMedia("(pointer: fine)").matches) return
    const move = e => {
      el.style.left = `${e.clientX}px`
      el.style.top = `${e.clientY}px`
      el.style.opacity = "1"
    }
    const leave = () => { el.style.opacity = "0" }
    window.addEventListener("mousemove", move)
    document.addEventListener("mouseleave", leave)
    return () => {
      window.removeEventListener("mousemove", move)
      document.removeEventListener("mouseleave", leave)
    }
  }, [glowRef])
}

export default function AboutPage() {
  const rootRef = useRef(null)
  const glowRef = useRef(null)
  const { scrolled, showTop } = useScrollState()
  useScrollReveal(rootRef)
  useCursorGlow(glowRef)

    useEffect(() => {
    const old = document.title
    document.title = "Giới thiệu | Vị Quê Restaurant"
    document.body.classList.add("about-body")   // bỏ lề mặc định của body, chỉ ở trang này
    return () => {
      document.title = old
      document.body.classList.remove("about-body")
    }
  }, [])

  return (
    <div className="about-page" ref={rootRef}>
      {/* Thanh trên cùng */}
      <div className={`top-bar${scrolled ? " hidden" : ""}`}>
        <div className="top-bar-left">
          <h5>Vị Quê Restaurant - Authentic Vietnamese Cuisine in Ha Noi Old Quarter</h5>
        </div>
        <div className="top-bar-right">
          <a href="tel:+84896415313" className="contact-button-top">+84896415313</a>
          <a href="mailto:viquerestaurant@gmail.com" className="contact-button-top">EMAIL US</a>
        </div>
      </div>

      {/* Thanh điều hướng */}
      <header id="navbar" className={scrolled ? "scrolled" : undefined}>
        <div className="logo">
          <Link to="/" className="logomain">
            <img src="/images/logo-vi-que.svg" alt="Vị Quê Restaurant" />
          </Link>
        </div>
        <nav className="navbar">
          {NAV_LINKS.map(l => (
            <NavLink key={l.to} to={l.to} end={l.end}
                     className={({ isActive }) => (isActive ? "active" : undefined)}>
              {l.label}
            </NavLink>
          ))}
          <Link to="/dat-ban" className="btn-reserve">Đặt Bàn</Link>
        </nav>
      </header>

      <main>
        <section className="banner-about-top">
          <img src="/images/banner_about_top.jpg" alt="Banner giới thiệu" />
          <h2>Giới thiệu</h2>
        </section>

        <section className="intro sr-hidden">
          <div className="container">
            <h2>Chào mừng đến với nhà hàng Vị Quê</h2>
            <p className="subtitle">Ẩm thực Việt Nam giữa lòng Hà Nội</p>
            <div className="line"></div>
          </div>
        </section>

        {SECTIONS.map(s => {
          const image = (
            <div className="images">
              <img src={s.img} alt={s.alt} loading="lazy" />
            </div>
          )
          const text = (
            <div className="text">
              <h2>{s.title}</h2>
              <div className="section-line"></div>
              <p>{s.text}</p>
            </div>
          )
          return (
            <section key={s.key} className={s.key}>
              <div className="container sr-hidden">
                {s.imageFirst ? <>{image}{text}</> : <>{text}{image}</>}
              </div>
            </section>
          )
        })}

        <section className="why-us">
          <div className="container">
            <h2 className="sr-hidden">Tại sao nên chọn Vị Quê</h2>
            <span className="section-subtitle sr-hidden">Những giá trị chúng tôi mang đến</span>
            <div className="feature">
              {FEATURES.map(f => (
                <div className="box sr-hidden" key={f.title}>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="reservation">
          <div className="banner_about_last">
            <img src="/images/banner_about_last.jpg" alt="Banner đặt bàn" loading="lazy" />
            <h2>Đặt bàn ngay để trải nghiệm dịch vụ của chúng tôi</h2>
            <Link to="/dat-ban" className="reservation-button">ĐẶT BÀN NGAY</Link>
          </div>
        </section>
      </main>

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

      <div id="cursor-glow" ref={glowRef}></div>
    </div>
  )
}
