"use strict";

/*1. Navbar ẩn hiện */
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

/* 2. Tạo hiệu ứng scroll reveal */
const srEls = document.querySelectorAll('.sr-hidden');
const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('sr-visible');
            observer.unobserve(entry.target);
        }
    });
}, { threshold: 0.12 });

srEls.forEach(el => observer.observe(el));

/* 3. Hiệu ứng nút back to head page */ 
const btn = document.getElementById('back-to-top');
window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 400);
});
btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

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