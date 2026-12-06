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

  async function init() {
    try {
      const response = await fetch("/api/auth/me", { cache: "no-store" });
      if (response.status === 401) { window.location.replace("/login.html"); return; }
      if (!response.ok) throw new Error("AUTH_FAILED");
      const { user } = await response.json();
      if (user.role !== "admin") { window.location.replace("/"); return; }
      greeting.textContent = `Xin chào, ${user.name}!`;
      await loadSummary();
    } catch { greeting.textContent = "Chưa tải được thông tin tài khoản. Vui lòng tải lại trang."; }
  }
  reload.addEventListener("click", loadSummary);
  init();
})();
