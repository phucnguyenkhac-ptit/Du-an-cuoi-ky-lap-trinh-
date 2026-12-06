"use strict";

/*1.Navbar ẩn hiện*/
(function initNavbar() {
    const navbar = document.getElementById("navbar");
    const topBar = document.querySelector(".top-bar");
    if (!navbar) return;

    function onScroll() {
        const scrolled = window.scrollY > 80;

        if (scrolled) {
            navbar.style.position        = "fixed";
            navbar.style.top             = "0";
            navbar.style.background      = "rgba(10,30,22,0.93)";
            navbar.style.backdropFilter  = "blur(12px)";
            navbar.style.webkitBackdropFilter = "blur(12px)";
            navbar.style.boxShadow       = "0 4px 28px rgba(0,0,0,0.35)";
            navbar.style.height          = "62px";
            if (topBar) {
                topBar.style.position = "fixed";
                topBar.style.top      = "0";
            }
        } else {
            navbar.style.position    = "absolute";
            navbar.style.top         = "40px";
            navbar.style.background  = "transparent";
            navbar.style.backdropFilter = "none";
            navbar.style.boxShadow   = "none";
            navbar.style.height      = "70px";
            if (topBar) topBar.style.position = "absolute";
        }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
})();


/*2. Hiệu ứng hiện chữ*/
(function initScrollReveal() {
    const selectors = [
        ".intro-container",
        ".about-img-wrap",
        ".menu-images",
        ".menu-content",
        ".stats-bar",
        ".reservation h4",
        ".reservation > p",
        ".reverse-button",
        ".contact-button-mid",
        ".reservation iframe",
        ".footer-top > *",
        ".footer-middle",
        ".footer-bottom",
    ];

    const els = selectors.flatMap(s => [...document.querySelectorAll(s)]);

    els.forEach((el, i) => {
        el.classList.add("sr-hidden");
        el.style.transitionDelay = `${(i % 4) * 80}ms`;
    });

    const io = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("sr-visible");
            io.unobserve(entry.target);
        });
    }, { threshold: 0.12 });

    els.forEach(el => io.observe(el));
})();


/*3. Hiệu ứng cuộn chuột */
document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener("click", function (e) {
        const target = document.querySelector(this.getAttribute("href"));
        if (!target) return;
        e.preventDefault();
        const offset = document.getElementById("navbar")?.offsetHeight || 70;
        const top = target.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top, behavior: "smooth" });
    });
});


/*4. Tạo hiệu ứng Parallax */
(function initParallax() {
    const wraps = [...document.querySelectorAll(".about-img-wrap")];
    if (!wraps.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    function onScroll() {
        const scrollY = window.scrollY;
        wraps.forEach((w, i) => {
            const depth = (i - 1) * 0.035;
            w.querySelector("img").style.transform =
                `translateY(${scrollY * depth}px)`;
        });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
})();


/* 5. Tạo thanh thống kê động bổ sung */
(function initStatCounters() {
    const reservation = document.querySelector(".reservation");
    if (!reservation) return;

    const statsBar = document.createElement("div");
    statsBar.className = "stats-bar";
    statsBar.innerHTML = `
        <div class="stat-item">
            <span class="stat-num" data-target="12">0</span>
            <span class="stat-label">Năm kinh nghiệm</span>
        </div>
        <div class="stat-item">
            <span class="stat-num" data-target="80">0</span>
            <span class="stat-label">Món ăn đặc sắc</span>
        </div>
        <div class="stat-item">
            <span class="stat-num" data-target="15000">0</span>
            <span class="stat-label">Thực khách hài lòng</span>
        </div>
    `;

    const firstP = reservation.querySelector("p");
    reservation.insertBefore(statsBar, firstP);

    function countUp(el) {
        const target   = parseInt(el.dataset.target, 10);
        const duration = 1800;
        const start    = performance.now();

        function step(now) {
            const pct  = Math.min((now - start) / duration, 1);
            const ease = 1 - Math.pow(1 - pct, 3);
            el.textContent = Math.floor(ease * target).toLocaleString("vi-VN");
            if (pct < 1) requestAnimationFrame(step);
        }

        requestAnimationFrame(step);
    }

    const io = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            entry.target.querySelectorAll(".stat-num").forEach(countUp);
            io.unobserve(entry.target);
        });
    }, { threshold: 0.3 });

    io.observe(statsBar);
})();

/* 6. Hiệu ứng loading page */
(function initPageLoader() {
    const loader = document.createElement("div");
    loader.id = "page-loader";
    loader.innerHTML = `<span class="loader-brand">Vị Quê</span>`;
    document.body.prepend(loader);

    const css = document.createElement("style");
    css.textContent = `
        #page-loader {
            position: fixed; inset: 0; z-index: 9999;
            background: #0f2d22;
            display: flex; align-items: center; justify-content: center;
            transition: opacity 0.8s ease, visibility 0.8s ease;
        }
        #page-loader.hidden { opacity: 0; visibility: hidden; }
        .loader-brand {
            font-family: 'Dancing Script', cursive;
            font-size: 54px; color: #d4a373; letter-spacing: 4px;
            animation: loaderPulse 1.1s ease-in-out infinite alternate;
        }
        @keyframes loaderPulse {
            from { opacity: 0.35; transform: scale(0.97); }
            to   { opacity: 1;    transform: scale(1.04); }
        }
    `;
    document.head.appendChild(css);

    window.addEventListener("load", () => {
        setTimeout(() => loader.classList.add("hidden"), 400);
        setTimeout(() => loader.remove(), 1300);
    });
})();


/* 8. Hiệu ứng nút back to head page */
(function initBackToTop() {
    const btn = document.createElement("button");
    btn.id = "back-to-top";
    btn.innerHTML = "&#8679;";
    btn.setAttribute("aria-label", "Lên đầu trang");
    document.body.appendChild(btn);

    window.addEventListener("scroll", () => {
        btn.classList.toggle("visible", window.scrollY > 400);
    }, { passive: true });

    btn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    });
})();


/* 9. Tạo hiệu ứng ảnh dần hiện */
(function initImgFade() {
    const style = document.createElement("style");
    style.textContent = `
        .about-img-wrap img, .menu-images img {
            opacity: 0;
            transition: opacity 0.6s ease, transform 0.55s cubic-bezier(.22,.68,0,1.1),
                        box-shadow 0.4s ease;
        }
        .about-img-wrap img.img-loaded, .menu-images img.img-loaded {
            opacity: 1;
        }
    `;
    document.head.appendChild(style);

    document.querySelectorAll(".about-img-wrap img, .menu-images img").forEach(img => {
        if (img.complete) {
            img.classList.add("img-loaded");
        } else {
            img.addEventListener("load", () => img.classList.add("img-loaded"));
        }
    });
})();

/* 10. Tạo kết nối phần navbar tới API */
;(() => {
  async function initAccountMenu() {
    const login = document.getElementById("account-login");
    const name = document.getElementById("account-name");
    const logout = document.getElementById("account-logout");
    const adminLink = document.getElementById("account-admin");

    if (!login || !name || !logout) return;

    try {
      const response = await fetch("/api/auth/me");
      if (response.status === 401) return;
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const { user } = await response.json();
      if (adminLink) {
        adminLink.hidden = user.role !== "admin";
      }
      name.textContent = `Xin chào, ${user.name}`;
      name.hidden = false;
      logout.hidden = false;
      login.hidden = true;
    } catch (error) {
      console.error("Không thể tải thông tin tài khoản:", error);
      return;
    }

    logout.addEventListener("click", async () => {
      logout.disabled = true;

      try {
        const response = await fetch("/api/auth/logout", { method: "POST" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        window.location.reload();
      } catch (error) {
        logout.disabled = false;
        window.alert("Đăng xuất chưa thành công. Bạn hãy thử lại.");
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAccountMenu);
  } else {
    initAccountMenu();
  }
})();