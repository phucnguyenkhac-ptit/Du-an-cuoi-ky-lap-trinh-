"use strict";

/* 1. Navbar ẩn hiện khi cuộn */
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


/* 2. Hiệu ứng scroll reveal */
(function initScrollReveal() {
    const selectors = [
        ".booking-intro",
        ".booking-form",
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


/* 3. Hiệu ứng loading page */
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


/* 4. Nút back to top */
(function initBackToTop() {
    const btn = document.getElementById("back-to-top");
    if (!btn) return;

    window.addEventListener("scroll", () => {
        btn.classList.toggle("visible", window.scrollY > 400);
    }, { passive: true });

    btn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    });
})();


const bookingAccess = (() => {
    const form = document.querySelector(".booking-form");
    const panel = document.getElementById("booking-access");
    const message = document.getElementById("booking-access-message");
    const login = document.getElementById("booking-login");
    const retry = document.getElementById("booking-access-retry");
    let checkNumber = 0;
    let previousUser;

    function lock(text, showLogin, showRetry) {
        form.hidden = true;
        panel.hidden = false;
        message.textContent = text;
        login.hidden = !showLogin;
        retry.hidden = !showRetry;
    }

    function requireLogin() {
        ++checkNumber;
        lock("Bạn cần đăng nhập để điền và gửi phiếu đặt bàn.", true, false);
    }

    async function check() {
        const current = ++checkNumber;
        lock("Đang kiểm tra đăng nhập…", false, false);
        try {
            const response = await fetch("/api/auth/me", { cache: "no-store", signal: AbortSignal.timeout(15000) });
            if (current !== checkNumber) return;
            if (response.status === 401) { requireLogin(); return; }
            if (!response.ok) throw new Error("SESSION_CHECK_FAILED");
            const { user } = await response.json();
            if (current !== checkNumber) return;
            if (!user?.id) throw new Error("INVALID_SESSION");
            if (previousUser && previousUser !== user.id) { window.location.reload(); return; }
            previousUser = user.id;
            panel.hidden = true;
            form.hidden = false;
        } catch {
            if (current === checkNumber) lock("Chưa kiểm tra được tài khoản. Vui lòng thử lại.", false, true);
        }
    }

    retry.addEventListener("click", check);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
    window.addEventListener("pageshow", event => { if (event.persisted) check(); });
    check();
    return { requireLogin };
})();

/* 5. Lịch đặt bàn theo giờ Việt Nam */
(function initSlotPicker() {
    const dateInput = document.getElementById("date");
    const guestsInput = document.getElementById("guests");
    const slotWrapper = document.getElementById("slot-wrapper");
    const slotHidden = document.getElementById("res_time_hidden");

    const vnToday = Date.now() + 7 * 3600000;
    dateInput.min = new Date(vnToday).toISOString().slice(0, 10);
    dateInput.max = new Date(vnToday + 90 * 86400000).toISOString().slice(0, 10);
    if (!document.getElementById("slot-picker-css")) {
        const style = document.createElement("style");
        style.id = "slot-picker-css";
        style.textContent = `
            .slot-picker-label {
                font-family: 'Cormorant Garamond', serif;
                font-size: 14px; font-weight: 600;
                color: #2c2c2c; margin-bottom: 10px;
                display: flex; align-items: center; gap: 10px;
            }
            .slot-legend {
                display: flex; gap: 14px; flex-wrap: wrap;
                margin-bottom: 14px;
            }
            .slot-legend span {
                font-family: 'Cormorant Garamond', serif;
                font-size: 12px; display: flex;
                align-items: center; gap: 5px; color: #555;
            }
            .slot-legend i {
                display: inline-block; width: 12px; height: 12px; border-radius: 2px;
            }

            .slot-grid {
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
                gap: 10px;
            }

            .slot-btn {
                display: flex; flex-direction: column;
                align-items: center; justify-content: center;
                padding: 10px 6px; border-radius: 4px;
                border: 1.5px solid #e0d9cf;
                background: #faf8f5; cursor: pointer;
                transition: all 0.2s ease;
                font-family: 'Cormorant Garamond', serif;
            }
            .slot-btn .slot-time {
                font-size: 15px; font-weight: 700; color: #2c2c2c;
                line-height: 1.2;
            }
            .slot-btn .slot-avail {
                font-size: 11px; margin-top: 4px; line-height: 1;
            }

            .slot-btn.available:hover {
                border-color: #c89b6d;
                background: #fdf6ee;
                transform: translateY(-2px);
                box-shadow: 0 4px 12px rgba(200,155,109,0.18);
            }
            .slot-btn.available .slot-avail { color: #2e8b57; }


            .slot-btn.limited { border-color: #e0a058; background: #fff8f0; }
            .slot-btn.limited:hover {
                border-color: #c0782a;
                transform: translateY(-2px);
                box-shadow: 0 4px 12px rgba(200,120,40,0.15);
            }
            .slot-btn.limited .slot-avail { color: #c0782a; }


            .slot-btn.selected {
                border-color: #c89b6d !important;
                background: #c89b6d !important;
                box-shadow: 0 4px 16px rgba(200,155,109,0.35);
                transform: translateY(-2px);
            }
            .slot-btn.selected .slot-time { color: #fff; }
            .slot-btn.selected .slot-avail { color: rgba(255,255,255,0.85); }


            .slot-btn.full {
                border-color: #e0d9cf; background: #f0ece6;
                cursor: not-allowed; opacity: 0.55;
            }
            .slot-btn.full .slot-time { color: #aaa; }
            .slot-btn.full .slot-avail { color: #aaa; }

            .slot-btn.past {
                border-color: #ddd; background: #f5f5f5;
                cursor: not-allowed; opacity: 0.4;
            }
            .slot-btn.past .slot-time { color: #bbb; }
            .slot-btn.past .slot-avail { color: #bbb; }

            .slot-placeholder {
                font-family: 'Cormorant Garamond', serif;
                font-size: 15px; color: #aaa;
                padding: 18px 0; text-align: center;
                border: 1.5px dashed #e0d9cf;
                border-radius: 4px; background: #faf8f5;
            }

            .slot-loading {
                text-align: center; padding: 24px;
                font-family: 'Cormorant Garamond', serif;
                font-size: 15px; color: #c89b6d;
                letter-spacing: 0.5px;
            }

            @media (max-width: 600px) {
                .slot-grid { grid-template-columns: repeat(3, 1fr); }
            }
        `;
        document.head.appendChild(style);
    }


    let revision = 0;
    function showHint(text) {
        const hint = document.createElement("p");
        hint.className = "slot-placeholder";
        hint.setAttribute("role", "status");
        hint.textContent = text;
        slotWrapper.replaceChildren(hint);
    }

    async function refreshSlots() {
        const current = ++revision;
        slotHidden.value = "";
        const date = dateInput.value;
        const guests = guestsInput.value;
        if (!date || !guests || !dateInput.validity.valid) {
            showHint("Chọn ngày đến hợp lệ và số khách để xem giờ còn chỗ.");
            return;
        }
        showHint("Đang kiểm tra bàn trống…");
        try {
            const query = new URLSearchParams({ date, guests });
            const response = await fetch("/api/reservations/availability?" + query, {
                cache: "no-store", signal: AbortSignal.timeout(15000)
            });
            if (!response.ok) throw new Error("AVAILABILITY_FAILED");
            const { slots } = await response.json();
            if (current !== revision) return;
            const grid = document.createElement("div");
            grid.className = "slot-grid";
            for (const slot of slots) {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.disabled = !slot.available;
                const state = !slot.available ? "full" : slot.freeTables <= 5 ? "limited" : "available";
                btn.className = "slot-btn " + state;
                btn.setAttribute("aria-pressed", "false");
                const time = document.createElement("span");
                time.className = "slot-time";
                time.textContent = slot.time;
                const note = document.createElement("span");
                note.className = "slot-avail";
                note.textContent = slot.available ? `Còn ${slot.freeTables} bàn` : "Không thể chọn";
                btn.append(time, note);
                btn.addEventListener("click", () => {
                    const previous = grid.querySelector(".selected");
                    if (previous) {
                        previous.classList.remove("selected");
                        previous.setAttribute("aria-pressed", "false");
                    }
                    btn.classList.add("selected");
                    btn.setAttribute("aria-pressed", "true");
                    slotHidden.value = slot.time;
                    const error = slotWrapper.parentElement.querySelector(".field-error");
                    if (error) error.textContent = "";
                });
                grid.appendChild(btn);
            }
            slotWrapper.replaceChildren(grid);
        } catch {
            if (current !== revision) return;
            showHint("Chưa tải được lịch bàn.");
            const retry = document.createElement("button");
            retry.type = "button";
            retry.className = "slot-btn";
            retry.textContent = "Tải lại lịch bàn";
            retry.addEventListener("click", refreshSlots);
            slotWrapper.appendChild(retry);
        }
    }
    dateInput.addEventListener("change", refreshSlots);
    guestsInput.addEventListener("change", refreshSlots);
    refreshSlots();
})();

/* 7. Chỉ cho nhập số ở ô điện thoại */
(function initPhoneInput() {
    const phoneInput = document.getElementById("phone");
    if (!phoneInput) return;

    phoneInput.addEventListener("input", () => {
        phoneInput.value = phoneInput.value.replace(/\D/g, "").slice(0, 10);
    });
})();


/* 8. Validate form và hiển thị lỗi inline */
(function initFormValidation() {
    const form = document.querySelector(".booking-form");
    if (!form) return;

    function showError(field, msg) {
        let err = field.parentElement.querySelector(".field-error");
        if (!err) {
            err = document.createElement("span");
            err.className = "field-error";
            err.style.cssText = "display:block; margin-top:6px; font-size:12px; font-family:'Cormorant Garamond',serif; color:#c0392b;";
            field.parentElement.appendChild(err);
        }
        err.textContent         = msg;
        field.style.borderColor = "#c0392b";
        field.style.boxShadow   = "0 0 0 3px rgba(192,57,43,0.12)";
    }

    function clearError(field) {
        const err = field.parentElement.querySelector(".field-error");
        if (err) err.textContent = "";
        field.style.borderColor = "#2e8b57";
        field.style.boxShadow   = "0 0 0 3px rgba(46,139,87,0.10)";
    }

    const rules = {
        date:   val => !val ? "Vui lòng chọn ngày đặt bàn." : null,
        guests: val => !val ? "Vui lòng chọn số khách." : null,
        name:   val => !val.trim() ? "Vui lòng nhập họ và tên." : null,
        phone:  val => !/^0[0-9]{9}$/.test(val) ? "Số điện thoại gồm 10 chữ số, bắt đầu bằng 0." : null,
        email:  val => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) ? "Địa chỉ email chưa đúng định dạng." : null,
    };

    const fields = {
        date:   document.getElementById("date"),
        guests: document.getElementById("guests"),
        name:   document.getElementById("name"),
        phone:  document.getElementById("phone"),
        email:  document.getElementById("email"),
    };

    Object.entries(fields).forEach(([key, field]) => {
        if (!field) return;
        field.addEventListener("blur", () => {
            const err = rules[key](field.value);
            err ? showError(field, err) : clearError(field);
        });
    });

    const submitBtn = form.querySelector(".btn-send");

    form.addEventListener("submit", async e => {
        e.preventDefault();
        if (form.hidden || submitBtn.disabled) return;

        let hasError = false;
        Object.entries(fields).forEach(([key, field]) => {
            if (!field) return;
            const err = rules[key](field.value);
            if (err) { showError(field, err); hasError = true; }
            else        clearError(field);
        });

        const slotHidden   = document.getElementById("res_time_hidden");
        const slotWrapper  = document.getElementById("slot-wrapper");
        if (!slotHidden || !slotHidden.value) {

            let err = slotWrapper.parentElement.querySelector(".field-error");
            if (!err) {
                err = document.createElement("span");
                err.className = "field-error";
                err.style.cssText = "display:block; margin-top:6px; font-size:12px; font-family:'Cormorant Garamond',serif; color:#c0392b;";
                slotWrapper.parentElement.appendChild(err);
            }
            err.textContent = "Vui lòng chọn khung giờ đặt bàn.";
            hasError = true;
        } else {
            const err = slotWrapper.parentElement.querySelector(".field-error");
            if (err) err.textContent = "";
        }

        if (hasError) {

            const firstBad = form.querySelector(".field-error:not(:empty)");
            if (firstBad) firstBad.scrollIntoView({ behavior: "smooth", block: "center" });
            return;
        }

        const data = Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, field.value.trim()]));
        data.guests = Number(data.guests);
        data.time = slotHidden.value;
        data.requests = document.getElementById("requests").value.trim();

        const status = document.getElementById("booking-status");
        const submitLabel = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = "Đang gửi…";
        form.inert = true;
        status.textContent = "";
        try {
            const response = await fetch(form.action, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
                signal: AbortSignal.timeout(25000)
            });
            if (response.status === 401) {
                bookingAccess.requireLogin();
                document.getElementById("booking-login").focus();
                return;
            }
            const result = await response.json();
            if (!response.ok) {
                status.textContent = result.message || "Chưa gửi được yêu cầu.";
                if (response.status === 409) fields.date.dispatchEvent(new Event("change"));
                return;
            }
            if (response.status !== 201 || result.status !== "pending" || !result.id) throw new Error("INVALID_RECEIPT");
            form.replaceChildren();
            const heading = document.createElement("h3");
            heading.className = "form-section-title";
            heading.textContent = "Đã gửi yêu cầu đặt bàn";
            heading.tabIndex = -1;
            const receipt = document.createElement("p");
            receipt.textContent = `Mã phiếu: ${result.id}. Phiếu đang chờ quản lý xác nhận.`;
            const home = document.createElement("a");
            home.href = "/";
            home.textContent = "Về trang chủ Vị Quê";
            form.append(heading, receipt, home);
            form.inert = false;
            heading.focus();
        } catch {
            status.textContent = "Chưa nhận được kết quả từ máy chủ. Vui lòng liên hệ nhà hàng để kiểm tra phiếu trước khi gửi lại.";
        } finally {
            form.inert = false;
            submitBtn.disabled = false;
            submitBtn.textContent = submitLabel;
        }
    });
})();
