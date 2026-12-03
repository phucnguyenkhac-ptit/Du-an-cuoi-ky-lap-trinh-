"use strict";
window.VQ = (() => {
  const TK = "vq_token", UK = "vq_user";
  const token = () => localStorage.getItem(TK);
  const user = () => { try { return JSON.parse(localStorage.getItem(UK)); } catch { return null; } };
  const save = d => { localStorage.setItem(TK, d.token); localStorage.setItem(UK, JSON.stringify(d.user)); };
  const logout = () => { localStorage.removeItem(TK); localStorage.removeItem(UK); location.href = "/"; };
  async function api(path, { method = "GET", body } = {}) {
    const h = { "Content-Type": "application/json" };
    if (token()) h.Authorization = "Bearer " + token();
    const r = await fetch("/api" + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(d.message || "Có lỗi xảy ra"); e.status = r.status; throw e; }
    return d;
  }
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtTime = iso => new Date(iso).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh" });
  const fmtDate = iso => new Date(iso).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
  const todayVN = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const STATUS = { pending: "Chờ xác nhận", confirmed: "Đã xác nhận", seated: "Đang phục vụ", completed: "Hoàn tất", rejected: "Bị từ chối", cancelled: "Đã hủy" };
  function toast(msg, bad) {
    const t = document.createElement("div");
    t.className = "toast" + (bad ? " bad" : ""); t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 3500);
  }
  function requireRole(role) {
    const u = user();
    if (!token() || !u || (role && u.role !== role)) { location.href = "/dang-nhap?next=" + encodeURIComponent(location.pathname); return false; }
    return true;
  }
  document.addEventListener("DOMContentLoaded", () => {
    const nav = document.querySelector(".navbar"); if (!nav) return;
    const anchor = nav.querySelector(".btn-reserve, .btn-reserve-active");
    const add = (href, text, fn) => {
      const a = document.createElement("a"); a.href = href; a.textContent = text;
      if (fn) a.addEventListener("click", e => { e.preventDefault(); fn(); });
      nav.insertBefore(a, anchor);
    };
    const u = user();
    if (u && token()) {
      add("/lich-su", "Lịch đặt của tôi");
      if (u.role === "manager") { add("/quan-ly/ban", "Quản lý bàn"); add("/quan-ly/luot-dat", "Lượt đặt"); }
      add("#", "Đăng xuất", logout);
    } else add("/dang-nhap", "Đăng nhập");
  });
  return { token, user, save, logout, api, esc, fmtTime, fmtDate, todayVN, STATUS, toast, requireRole };
})();
