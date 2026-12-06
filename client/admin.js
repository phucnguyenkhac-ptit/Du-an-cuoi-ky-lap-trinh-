"use strict";

(() => {
  const greeting = document.getElementById("admin-greeting");
  const reload = document.getElementById("admin-reload");
  const feedback = document.getElementById("admin-feedback");
  const dateLabel = document.getElementById("admin-date");
  const counts = document.querySelectorAll("[data-admin-count]");
  const today = () => new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date()).reduce((parts, part) => ({ ...parts, [part.type]: part.value }), {});

  async function loadSummary() {
    reload.disabled = true;
    feedback.textContent = "Đang tải số liệu…";
    counts.forEach(element => { element.textContent = "—"; });
    const parts = today();
    const date = `${parts.year}-${parts.month}-${parts.day}`;
    dateLabel.textContent = `Ngày hẹn ${parts.day}/${parts.month}/${parts.year} · Giờ Việt Nam`;
    try {
      const response = await fetch(`/api/manager/pickup-summary?date=${date}`, { cache: "no-store" });
      if (response.status === 401) { window.location.replace("/login.html"); return; }
      if (!response.ok) throw new Error("LOAD_FAILED");
      const { data } = await response.json();
      const values = {
        total: data.total,
        pending: data.byStatus.pending,
        processing: data.byStatus.preparing + data.byStatus.ready,
        completed: data.byStatus.completed
      };
      if (!Object.values(values).every(value => Number.isInteger(value) && value >= 0)) throw new Error("INVALID_DATA");
      counts.forEach(element => { element.textContent = String(values[element.dataset.adminCount]); });
      feedback.textContent = "Đã cập nhật số liệu. Tổng đơn gồm cả đơn đã hủy, không gồm giỏ hàng nháp.";
    } catch {
      feedback.textContent = "Chưa tải được số liệu. Nhấn Tải lại để thử lại.";
    } finally { reload.disabled = false; }
  }

  const reservationList = document.getElementById("reservation-list");
  const reservationStatus = document.getElementById("reservation-status");
  const reservationReload = document.getElementById("reservation-reload");
  const more = document.getElementById("reservation-more");
  const notice = document.getElementById("reservation-feedback");
  const vnTime = new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short"
  });
  let nextPage = null;
  let requestNumber = 0;

  function reservationCard(row) {
    const card = document.createElement("details");
    card.className = "reservation-card";
    const summary = document.createElement("summary");
    summary.textContent = `${vnTime.format(new Date(row.startAt))} · ${row.guests} khách · ${row.name}`;
    card.appendChild(summary);
    const lines = [
      `Mã phiếu: ${row._id}`,
      `Thời điểm gửi: ${vnTime.format(new Date(row.createdAt))} (giờ Việt Nam)`,
      `Điện thoại: ${row.phone}`, `Email: ${row.email}`,
      `Yêu cầu đặc biệt: ${row.requests || "Không có"}`
    ];
    if (row.status === "confirmed") {
      lines.push(`Bàn đã giữ: ${row.tableIds.join(", ")}`,
        `Giữ đến: ${vnTime.format(new Date(row.endAt))} (giờ Việt Nam)`,
        `Xác nhận lúc: ${vnTime.format(new Date(row.confirmedAt))} (giờ Việt Nam)`);
    }
    if (row.status === "canceled") {
      lines.push(`Bàn đã giải phóng: ${row.tableIds.join(", ")}`,
        `Hủy lúc: ${vnTime.format(new Date(row.canceledAt))} (giờ Việt Nam)`);
    }
    for (const line of lines) {
      const p = document.createElement("p");
      p.textContent = line;
      card.appendChild(p);
    }
    const cancel = row.status === "confirmed";
    if (row.status !== "pending" && !(cancel && new Date(row.startAt).getTime() > Date.now())) return card;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "admin-button";
    button.textContent = cancel ? "Hủy phiếu và giải phóng bàn" : "Xác nhận và giữ bàn";
    const message = document.createElement("p");
    message.setAttribute("role", "status");
    button.addEventListener("click", async () => {
      if (button.disabled) return;
      if (cancel && !window.confirm(`Hủy phiếu của ${row.name} lúc ${vnTime.format(new Date(row.startAt))} và giải phóng bàn ${row.tableIds.join(", ")}?`)) return;
      button.disabled = true;
      message.textContent = cancel ? "Đang hủy phiếu…" : "Đang kiểm tra bàn trống…";
      try {
        const response = await fetch(`/api/manager/reservations/${row._id}/${cancel ? "cancel" : "confirm"}`, { method: "PATCH" });
        if (response.status === 401 || response.status === 403) {
          window.location.replace(response.status === 401 ? "/login.html" : "/");
          return;
        }
        const result = await response.json();
        if (!response.ok) {
          message.textContent = result.message || "Chưa cập nhật được phiếu.";
          return;
        }
        card.remove();
        const receipt = document.getElementById("reservation-confirmation");
        receipt.textContent = cancel
          ? `Đã hủy phiếu ${row._id}. Bàn đã giải phóng: ${result.tableIds.join(", ")}.`
          : `Đã xác nhận phiếu ${row._id} cho ${row.name}. Bàn đã giữ: ${result.tableIds.join(", ")}.`;
        await loadReservations();
      } catch {
        message.textContent = "Chưa nhận được kết quả. Vui lòng tải lại phiếu để kiểm tra.";
      } finally {
        button.disabled = false;
      }
    });
    card.append(button, message);
    return card;
  }

  async function loadReservations(append = false) {
    const current = ++requestNumber;
    reservationReload.disabled = more.disabled = true;
    notice.textContent = "Đang tải phiếu…";
    try {
      const query = new URLSearchParams({ status: reservationStatus.value });
      if (append && nextPage) query.set("before", nextPage);
      const response = await fetch("/api/manager/reservations?" + query, { cache: "no-store" });
      if (current !== requestNumber) return;
      if (response.status === 401 || response.status === 403) {
        reservationList.replaceChildren();
        more.hidden = true;
        window.location.replace(response.status === 401 ? "/login.html" : "/");
        return;
      }
      if (!response.ok) throw new Error("LOAD_FAILED");
      const { data, next } = await response.json();
      if (current !== requestNumber) return;
      const cards = data.map(reservationCard);
      if (append) reservationList.append(...cards);
      else reservationList.replaceChildren(...cards);
      nextPage = next;
      more.hidden = !nextPage;
      notice.textContent = reservationList.childElementCount
        ? `Đang hiển thị ${reservationList.childElementCount} phiếu. Chọn một phiếu để xem chi tiết.`
         : `Chưa có phiếu đặt bàn ${reservationStatus.selectedOptions[0].textContent.toLowerCase()}.`;
    } catch {
      if (current !== requestNumber) return;
      notice.textContent = "Chưa cập nhật được danh sách. Vui lòng thử lại.";
    } finally {
      if (current === requestNumber) reservationReload.disabled = more.disabled = false;
    }
  }

  async function init() {
    try {
      const response = await fetch("/api/auth/me", { cache: "no-store" });
      if (response.status === 401) { window.location.replace("/login.html"); return; }
      if (!response.ok) throw new Error("AUTH_FAILED");
      const { user } = await response.json();
      if (user.role !== "admin") { window.location.replace("/"); return; }
      greeting.textContent = `Xin chào, ${user.name}!`;
      await Promise.all([loadSummary(), loadReservations()]);
    } catch { greeting.textContent = "Chưa tải được thông tin tài khoản. Vui lòng tải lại trang."; }
  }
  reservationStatus.addEventListener("change", () => {
    nextPage = null;
    more.hidden = true;
    reservationList.replaceChildren();
    loadReservations();
  });
  reservationReload.addEventListener("click", () => loadReservations());
  more.addEventListener("click", () => loadReservations(true));
  reload.addEventListener("click", loadSummary);
  init();
})();
