"use strict";

/*1.Navbar ẩn hiện*/                        
(function initNavbar() {
    const navbar = document.getElementById("navbar");
    const topBar = document.querySelector(".top-bar");
    if (!navbar) return;

    const TOP_BAR_H = topBar ? topBar.offsetHeight : 40;
    if (topBar) topBar.style.transition = "transform 0.35s ease";

    function onScroll() {
        const scrolled = window.scrollY > TOP_BAR_H;

        if (scrolled) {
            if (topBar) topBar.style.transform = "translateY(-100%)";
            navbar.style.top                  = "0";
            navbar.style.background           = "rgba(10,30,22,0.93)";
            navbar.style.backdropFilter       = "blur(12px)";
            navbar.style.webkitBackdropFilter = "blur(12px)";
            navbar.style.boxShadow            = "0 4px 28px rgba(0,0,0,0.35)";
            navbar.style.height               = "62px";
        } else {
            if (topBar) topBar.style.transform = "translateY(0)";
            navbar.style.top                  = TOP_BAR_H + "px";
            navbar.style.background           = "transparent";
            navbar.style.backdropFilter       = "none";
            navbar.style.webkitBackdropFilter = "none";
            navbar.style.boxShadow            = "none";
            navbar.style.height               = "70px";
        }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
})();

/* 2. Hiệu ứng chữ hiện (chỉ 1 lần) */
(function initScrollReveal() {
    const selectors = [
        ".banner-contact .text",
        ".row .box",
        ".box.big",
        ".reversations",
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

/* 3. Hiệu ứng cuộn mượt hơn  */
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

/* 4. Hiệu ứng loading page */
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

/* 5. Hiệu ứng ẩn hiện nút back to heading page */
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

/* 6. Hiệu ứng ảnh hiện  */
(function initImgFade() {
    const style = document.createElement("style");
    style.textContent = `
        .banner-contact img {
            opacity: 0;
            transition: opacity 0.8s ease, transform 8s ease;
        }
        .banner-contact img.img-loaded { opacity: 1; }
    `;
    document.head.appendChild(style);

    document.querySelectorAll(".banner-contact img").forEach(img => {
        if (img.complete) img.classList.add("img-loaded");
        else img.addEventListener("load", () => img.classList.add("img-loaded"));
    });
})();

/* 7. Gửi liên hệ qua API; chỉ xóa form sau khi dịch vụ email tiếp nhận. */
(function initForm() {
    const form = document.getElementById("contact-form");
    const feedback = document.getElementById("contact-feedback");
    if (!form || !feedback) return;
    const btn = form.querySelector(".submit-button");
    const original = btn.textContent;
    const fields = [...form.querySelectorAll("input, textarea")];

    form.addEventListener("submit", async function (event) {
        event.preventDefault();
        if (btn.disabled || !form.reportValidity()) return;
        const value = name => form.elements.namedItem(name).value.trim();
        const payload = { name: value("name"), email: value("email"), subject: value("subject"), message: value("message") };
        btn.disabled = true;
        fields.forEach(field => { field.disabled = true; });
        btn.textContent = "Đang gửi…";
        form.setAttribute("aria-busy", "true");
        feedback.dataset.state = "sending";
        feedback.textContent = "Đang gửi tin nhắn. Vui lòng chờ…";

        try {
            const response = await fetch("/api/contact", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
                signal: AbortSignal.timeout(25000)
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                feedback.dataset.state = "error";
                feedback.textContent = data.message || "Chưa gửi được tin nhắn. Vui lòng thử lại sau.";
                return;
            }
            feedback.dataset.state = "success";
            feedback.textContent = data.message || "Tin nhắn đã được tiếp nhận. Cảm ơn bạn đã liên hệ Vị Quê!";
            form.reset();
        } catch {
            feedback.dataset.state = "error";
            feedback.textContent = "Chưa xác nhận được kết quả gửi. Nội dung vẫn được giữ trên form. Vui lòng kiểm tra kết nối hoặc liên hệ qua số điện thoại trên trang.";
        } finally {
            fields.forEach(field => { field.disabled = false; });
            btn.disabled = false;
            btn.textContent = original;
            form.setAttribute("aria-busy", "false");
        }
    });
})();
