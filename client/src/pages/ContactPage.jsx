import { useEffect, useLayoutEffect, useRef, useState } from "react"
import SiteLayout from "../components/SiteLayout.jsx"
import "../styles/contact.css"

// Trang /lien-he, chuyển từ contact.html, contact.css và contact.js của nguyên mẫu.
// Thanh điều hướng, chân trang và nút lên đầu trang đã có sẵn trong SiteLayout.

const RESTAURANT_EMAIL = "viquerestaurant@gmail.com"
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_MESSAGE = 600   // giữ liên kết mailto: đủ ngắn để ứng dụng email nào cũng nhận
const MAP_URL = "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2633.3364512951644!2d105.85098971503221!3d21.02867943982586!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3135ab952ba31a31%3A0xe4182b099be6c860!2zVGjDoXAgUsO5YQ!5e0!3m2!1svi!2s!4v1773385647368!5m2!1svi!2s"

// Các phần hiện dần khi cuộn tới, theo đúng danh sách trong contact.js
const REVEAL_SELECTORS = [
  ".ct-banner__text",
  ".ct-card",
  ".ct-formbox",
  ".ct-map",
  ".footer-top > *",
  ".footer-middle",
  ".footer-bottom"
]

// Màn hình chờ chữ "Vị Quê" (mục 4 trong contact.js): chờ trang tải xong, mờ dần rồi gỡ khỏi trang
function PageLoader() {
  const [phase, setPhase] = useState("show")   // show | hide | gone

  useEffect(() => {
    let hideTimer
    let removeTimer
    const start = () => {
      hideTimer = setTimeout(() => setPhase("hide"), 400)
      removeTimer = setTimeout(() => setPhase("gone"), 1300)
    }
    if (document.readyState === "complete") start()
    else window.addEventListener("load", start, { once: true })
    return () => {
      window.removeEventListener("load", start)
      clearTimeout(hideTimer)
      clearTimeout(removeTimer)
    }
  }, [])

  if (phase === "gone") return null
  return (
    <div className={`ct-loader${phase === "hide" ? " ct-loader--hidden" : ""}`} aria-hidden="true">
      <span className="ct-loader__brand">Vị Quê</span>
    </div>
  )
}

// Hiện dần khi cuộn tới, mỗi phần chỉ chạy một lần (mục 2 trong contact.js).
// Chân trang nằm trong SiteLayout nên ở đây gắn class thẳng vào phần tử như nguyên mẫu đã làm.
function useScrollReveal(anchorRef) {
  useLayoutEffect(() => {
    const root = anchorRef.current?.closest(".site-layout")
    if (!root || !("IntersectionObserver" in window)) return undefined
    // Máy đặt "giảm chuyển động" thì hiện ngay mọi thứ, như contact.css của nguyên mẫu
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined

    const elements = REVEAL_SELECTORS.flatMap(selector => [...root.querySelectorAll(selector)])
    const clear = element => {
      element.classList.remove("ct-reveal", "ct-reveal--in")
      element.style.transitionDelay = ""
    }

    elements.forEach((element, index) => {
      element.classList.add("ct-reveal")
      element.style.transitionDelay = `${(index % 4) * 80}ms`
    })

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return
        const element = entry.target
        observer.unobserve(element)
        element.classList.add("ct-reveal--in")
        // Hiện xong thì gỡ class, để hiệu ứng rê chuột của hai khung thông tin không bị chậm theo
        element.addEventListener("transitionend", function done(event) {
          if (event.target !== element || event.propertyName !== "opacity") return
          element.removeEventListener("transitionend", done)
          clear(element)
        })
      })
    }, { threshold: 0.12 })

    elements.forEach(element => observer.observe(element))
    return () => {
      observer.disconnect()
      elements.forEach(clear)
    }
  }, [anchorRef])
}

// Tạo liên kết mailto: gửi tới email nhà hàng, tiêu đề và nội dung điền sẵn từ form
function buildMailto({ name, email, subject, message }) {
  const lines = [`Họ và tên: ${name}`, `Email liên hệ: ${email}`]
  if (message) lines.push("", ...message.split(/\r?\n/))
  const body = lines.join("\r\n")
  return `mailto:${RESTAURANT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

// Mở ứng dụng email mặc định của khách
function openMailApp(url) {
  const link = document.createElement("a")
  link.href = url
  link.hidden = true
  document.body.appendChild(link)
  link.click()
  link.remove()
}

// Form "Gửi tin nhắn". Không có API: bấm gửi sẽ mở ứng dụng email của khách với nội dung điền sẵn.
function ContactForm() {
  const [error, setError] = useState(null)     // { field, text }
  const [opened, setOpened] = useState(false)  // vừa mở ứng dụng email, nút tạm khóa 3 giây
  const [showDone, setShowDone] = useState(false)
  const timerRef = useRef(null)

  useEffect(() => () => clearTimeout(timerRef.current), [])

  function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const values = {
      name: String(data.get("name") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
      subject: String(data.get("subject") ?? "").trim(),
      message: String(data.get("message") ?? "").trim()
    }

    let problem = null
    if (!values.name) problem = { field: "name", text: "Vui lòng nhập họ và tên." }
    else if (!EMAIL_PATTERN.test(values.email)) problem = { field: "email", text: "Email chưa đúng định dạng, ví dụ ten@example.com." }
    else if (!values.subject) problem = { field: "subject", text: "Vui lòng nhập tiêu đề." }

    if (problem) {
      setError(problem)
      setShowDone(false)
      form.elements[problem.field].focus()
      return
    }

    setError(null)
    openMailApp(buildMailto(values))
    setOpened(true)
    setShowDone(true)
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setOpened(false), 3000)
  }

  const invalid = field => (error?.field === field ? "true" : undefined)

  return (
    <form className="ct-form" onSubmit={handleSubmit} noValidate>
      <div className="ct-form__row">
        <div>
          <label htmlFor="ct-name">Họ và tên</label>
          <input type="text" id="ct-name" name="name" placeholder="Nguyễn Văn A" maxLength={80}
                 autoComplete="name" aria-invalid={invalid("name")} />
        </div>
        <div>
          <label htmlFor="ct-email">Email</label>
          <input type="email" id="ct-email" name="email" placeholder="example@email.com" maxLength={120}
                 autoComplete="email" aria-invalid={invalid("email")} />
        </div>
      </div>

      <label htmlFor="ct-subject">Tiêu đề</label>
      <input type="text" id="ct-subject" name="subject" placeholder="Chủ đề tin nhắn" maxLength={120}
             aria-invalid={invalid("subject")} />

      <label htmlFor="ct-message">Nội dung (không bắt buộc, tối đa {MAX_MESSAGE} ký tự)</label>
      <textarea id="ct-message" name="message" placeholder="Nhập nội dung tại đây..." maxLength={MAX_MESSAGE} />

      {error && <p className="ct-form__error" role="alert">{error.text}</p>}

      <p className="ct-form__hint">Bấm nút sẽ mở ứng dụng email của bạn với nội dung đã điền sẵn.</p>
      <button type="submit" className={`ct-submit${opened ? " ct-submit--done" : ""}`} disabled={opened}>
        {opened ? "Đã mở email" : "Gửi tin nhắn"}
      </button>

      {showDone && (
        <p className="ct-form__done" role="status">
          Hãy bấm Gửi trong ứng dụng email vừa mở để hoàn tất. Nếu không có ứng dụng nào mở ra,
          bạn gửi thư tới {RESTAURANT_EMAIL} giúp chúng tôi nhé.
        </p>
      )}
    </form>
  )
}

export default function ContactPage() {
  const [bannerLoaded, setBannerLoaded] = useState(false)
  const rowRef = useRef(null)
  useScrollReveal(rowRef)

  const banner = (
    <section className="ct-banner">
      <img src="/images/banner_contact.jpg" alt=""
           className={bannerLoaded ? "ct-banner__img--loaded" : undefined}
           onLoad={() => setBannerLoaded(true)} />
      <div className="ct-banner__text">
        <h1>Liên hệ chúng tôi</h1>
        <p>
          Để đặt bàn hoặc đăng ký các sự kiện cũng như lớp dạy nấu ăn,
          liên hệ với chúng tôi theo các cách dưới đây.
        </p>
      </div>
    </section>
  )

  return (
    <>
      <PageLoader />
      <SiteLayout title="Liên hệ" className="ct-page" banner={banner} showDemoBar={false}>
        <div className="ct-row" ref={rowRef}>
          <section className="ct-card">
            <img src="/images/call.jpg" alt="" />
            <h3>Gọi cho chúng tôi</h3>
            <p>Đội ngũ hỗ trợ luôn sẵn sàng trong giờ làm việc</p>
            <a className="ct-phone" href="tel:+84335606564">Đặt bàn: +84335606564</a>
            <a className="ct-phone" href="tel:+84896415313">Hotline: +84896415313</a>
          </section>

          <section className="ct-card ct-card--info">
            <img src="/images/location.jpg" alt="" />
            <h3>Vị Quê Restaurant</h3>
            <p><b>Địa chỉ: </b>Hàng Trống, Hoàn Kiếm, Hà Nội, Việt Nam</p>
            <p><b>Email: </b>{RESTAURANT_EMAIL}</p>
            <p><b>Giờ mở cửa: </b>10:30am – 10pm, Thứ Hai – Chủ Nhật</p>
          </section>
        </div>

        <section className="ct-formbox">
          <h2>Gửi tin nhắn cho chúng tôi</h2>
          <ContactForm />
        </section>

        <section className="ct-map">
          <iframe title="Bản đồ đường đến Vị Quê Restaurant" src={MAP_URL} loading="lazy"
                  allowFullScreen referrerPolicy="no-referrer-when-downgrade" />
        </section>
      </SiteLayout>
    </>
  )
}