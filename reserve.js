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


/* 5. Giới hạn ngày đặt bàn (hôm nay → 90 ngày tới) */
(function initDateLimit() {
    const dateInput = document.getElementById("date");
    if (!dateInput) return;

    const today   = new Date();
    const maxDate = new Date();
    maxDate.setDate(today.getDate() + 90);

    const toStr = d => d.toISOString().split("T")[0];
    dateInput.setAttribute("min", toStr(today));
    dateInput.setAttribute("max", toStr(maxDate));
})();


/* 6. Slot picker — chọn giờ trực quan với số bàn còn lại */
(function initSlotPicker() {
    const dateInput   = document.getElementById("date");
    const slotWrapper = document.getElementById("slot-wrapper");   
    const slotHidden  = document.getElementById("res_time_hidden"); 
    if (!dateInput || !slotWrapper || !slotHidden) return;

    const OPEN_H      = 10, OPEN_M  = 30;  
    const CLOSE_H     = 21, CLOSE_M = 30;  
    const STEP_MIN    = 30;                
    const BUFFER_MIN  = 120;              
    const TOTAL_TABLES = 32;               

    function buildAllSlots() {
        const slots = [];
        let h = OPEN_H, m = OPEN_M;
        while (h * 60 + m <= CLOSE_H * 60 + CLOSE_M) {
            const hh  = String(h).padStart(2, "0");
            const mm  = String(m).padStart(2, "0");
            const ampm = h < 12 ? "AM" : "PM";
            const h12  = h > 12 ? h - 12 : h;
            slots.push({
                value: `${hh}:${mm}`,                         
                label: `${h12}:${mm} ${ampm}`,              
            });
            m += STEP_MIN;
            if (m >= 60) { m -= 60; h++; }
        }
        return slots;
    }

    function fakeFetchAvailability(dateStr) {
        const seed = dateStr.replace(/-/g, "").split("").reduce((a, c) => a + c.charCodeAt(0), 0);

        return buildAllSlots().map((slot, i) => {
            const [h] = slot.value.split(":").map(Number);
            const isPeak = (h >= 11 && h <= 13) || (h >= 18 && h <= 20);

            const rand   = ((seed * (i + 7) * 1103515245) & 0x7fffffff) % 100 / 100;
            const booked = isPeak
                ? Math.floor(rand * TOTAL_TABLES * 0.9)   
                : Math.floor(rand * TOTAL_TABLES * 0.5);

            return {
                ...slot,
                tablesLeft: TOTAL_TABLES - booked,
            };
        });
    }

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

    function renderSlots(dateStr) {

        slotWrapper.innerHTML = `<div class="slot-loading">Đang kiểm tra bàn trống…</div>`;
        slotHidden.value = "";

        setTimeout(() => {
            const todayStr   = new Date().toISOString().split("T")[0];
            const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();
            const slots      = fakeFetchAvailability(dateStr);

            slotWrapper.innerHTML = `
                <div class="slot-legend">
                    <span><i style="background:#2e8b57"></i> Còn nhiều bàn</span>
                    <span><i style="background:#c0782a"></i> Sắp hết bàn (≤ 5)</span>
                    <span><i style="background:#ccc"></i> Hết bàn / Đã qua</span>
                </div>
                <div class="slot-grid" id="slot-grid"></div>
            `;

            const grid = document.getElementById("slot-grid");

            slots.forEach(slot => {
                const [h, m]      = slot.value.split(":").map(Number);
                const slotMinutes = h * 60 + m;
                const isPast      = dateStr === todayStr && slotMinutes < nowMinutes + BUFFER_MIN;
                const isFull      = slot.tablesLeft <= 0;

                let status = "available";
                if (isPast)                          status = "past";
                else if (isFull)                     status = "full";
                else if (slot.tablesLeft <= 5)       status = "limited";

                let availText = "";
                if (status === "past")      availText = "Đã qua";
                else if (status === "full") availText = "Hết bàn";
                else                        availText = `Còn ${slot.tablesLeft} bàn`;

                const btn = document.createElement("button");
                btn.type      = "button";
                btn.className = `slot-btn ${status}`;
                btn.dataset.value = slot.value;
                btn.innerHTML = `
                    <span class="slot-time">${slot.label}</span>
                    <span class="slot-avail">${availText}</span>
                `;

                if (status === "available" || status === "limited") {
                    btn.addEventListener("click", () => {
                        grid.querySelectorAll(".slot-btn").forEach(b => b.classList.remove("selected"));
                        btn.classList.add("selected");
                        slotHidden.value = slot.value; 
                    });
                }

                grid.appendChild(btn);
            });
        }, 400);
    }


    slotWrapper.innerHTML = `<div class="slot-placeholder">Vui lòng chọn ngày để xem khung giờ trống</div>`;

    dateInput.addEventListener("change", () => {
        if (dateInput.value) renderSlots(dateInput.value);
        else slotWrapper.innerHTML = `<div class="slot-placeholder">Vui lòng chọn ngày để xem khung giờ trống</div>`;
    });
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

    form.addEventListener("submit", e => {
        e.preventDefault();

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

        submitBtn.disabled      = true;
        submitBtn.textContent   = "Đang gửi…";
        submitBtn.style.opacity = "0.75";
        submitBtn.style.cursor  = "not-allowed";

        setTimeout(() => showSuccess(form), 1400);
    });

    function showSuccess(formEl) {
        if (!document.getElementById("reserve-keyframes")) {
            const style = document.createElement("style");
            style.id = "reserve-keyframes";
            style.textContent = `
                @keyframes fadeInUp {
                    from { opacity: 0; transform: translateY(24px); }
                    to   { opacity: 1; transform: translateY(0); }
                }
            `;
            document.head.appendChild(style);
        }

        formEl.style.transition = "opacity 0.35s";
        formEl.style.opacity    = "0";

        setTimeout(() => {
            formEl.innerHTML = `
                <div style="text-align:center; padding:64px 40px; animation:fadeInUp 0.6s ease both;">
                    <div style="width:72px; height:72px; border-radius:50%; background:#f5f0e8; border:2px solid #c89b6d; display:flex; align-items:center; justify-content:center; margin:0 auto 28px; font-size:32px; color:#c89b6d;">✓</div>
                    <h3 style="font-family:'Dancing Script',cursive; font-size:36px; font-weight:700; color:#2c2c2c; margin-bottom:16px; letter-spacing:1px;">Yêu cầu đã được gửi!</h3>
                    <p style="font-family:'Cormorant Garamond',serif; font-size:17px; color:#3a3a3a; line-height:1.9; max-width:480px; margin:0 auto 32px;">
                        Cảm ơn bạn đã chọn Vị Quê. Chúng tôi sẽ xác nhận đặt bàn qua email trong vòng <strong>1 giờ</strong> — hoặc tối đa <strong>6 giờ làm việc</strong>.
                    </p>
                    <a href="index.html"
                        style="display:inline-block; padding:13px 44px; border:1.5px solid #c89b6d; color:#c89b6d; font-family:'Cormorant Garamond',serif; font-size:14px; font-weight:700; letter-spacing:2px; text-transform:uppercase; text-decoration:none; transition:background 0.3s, color 0.3s;"
                        onmouseover="this.style.background='#c89b6d';this.style.color='#fff'"
                        onmouseout="this.style.background='transparent';this.style.color='#c89b6d'"
                    >Quay về trang chủ</a>
                </div>
            `;
            formEl.style.opacity = "1";
            formEl.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 380);
    }
})();