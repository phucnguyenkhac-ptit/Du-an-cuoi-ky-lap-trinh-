"use strict";
const $ = id => document.getElementById(id);
let list = [], tables = [];
const ACTIONS = { pending: [["confirm", "Xác nhận", "ok"], ["reject", "Từ chối", "danger"]], confirmed: [["seat", "Nhận khách", "ok"], ["cancel", "Hủy", "danger"]], seated: [["complete", "Trả bàn", ""]] };
if (VQ.requireRole("manager")) init();
async function init() {
  $("date").value = VQ.todayVN();
  try {
    tables = await VQ.api("/tables");
    $("w-table").innerHTML += tables.filter(t => t.active).map(t => `<option value="${t._id}">${VQ.esc(t.code)} (${t.capacity} chỗ)</option>`).join("");
  } catch (e) { VQ.toast(e.message, true); }
  load(); setInterval(load, 30000);
}
async function load() {
  try {
    const d = $("date").value;
    const [s, rs] = await Promise.all([VQ.api("/manager/table-summary?date=" + d), VQ.api("/manager/reservations?date=" + d)]);
    list = rs;
    $("stats").innerHTML = [["Bàn trống", s.freeTables], ["Bàn đang giữ", s.heldTables], ["Đang phục vụ", s.occupiedTables], ["Khách đang ngồi", s.seatedGuestsNow], ["Khách đã xác nhận (ngày)", s.confirmedGuests], ["Chờ xác nhận", s.pendingCount]]
      .map(([l, v]) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`).join("");
    $("rows").innerHTML = rs.map(r => {
      const acts = (ACTIONS[r.status] || []).map(([a, l, c]) => `<button class="btn sm ${c}" data-a="${a}" data-id="${r._id}">${l}</button>`).join("");
      const move = ["pending", "confirmed"].includes(r.status) ? `<button class="btn sm" data-a="move" data-id="${r._id}">Đổi bàn/giờ</button>` : "";
      const who = r.userId?.name || r.contactName || "—";
      return `<tr><td>${VQ.fmtTime(r.startAt)}–${VQ.fmtTime(r.endAt)}</td><td><b>${VQ.esc(r.tableId?.code)}</b></td>
      <td>${r.status === "seated" ? r.actualGuests : r.guestCount}</td><td>${VQ.esc(who)}<br><small>${VQ.esc(r.phone || "")}</small></td>
      <td>${r.source === "walk-in" ? "Vãng lai" : "Online"}</td><td><span class="badge ${r.status}">${VQ.STATUS[r.status]}</span></td><td>${acts}${move}</td></tr>`;
    }).join("") || `<tr><td colspan="7" class="empty">Không có lượt đặt trong ngày này.</td></tr>`;
  } catch (e) { VQ.toast(e.message, true); }
}
$("date").onchange = $("reload").onclick = load;
$("rows").addEventListener("click", async e => {
  const { a, id } = e.target.dataset; if (!a) return;
  try {
    if (a === "move") {
      const r = list.find(x => x._id === id);
      const code = prompt("Mã bàn mới (để trống = giữ nguyên bàn " + r.tableId.code + ")", "");
      const time = prompt("Giờ mới HH:MM (để trống = giữ nguyên)", "");
      const body = {};
      if (code) { const t = tables.find(x => x.code === code.trim().toUpperCase()); if (!t) return VQ.toast("Không có bàn " + code, true); body.tableId = t._id; }
      if (time) body.startAt = `${$("date").value}T${time.trim()}:00+07:00`;
      if (!body.tableId && !body.startAt) return;
      await VQ.api("/manager/reservations/" + id, { method: "PATCH", body });
    } else {
      const body = { action: a };
      if (a === "seat") { const g = prompt("Số khách thực tế", list.find(x => x._id === id).guestCount); if (!g) return; body.actualGuests = Number(g); }
      await VQ.api(`/manager/reservations/${id}/status`, { method: "PATCH", body });
    }
    VQ.toast("Đã cập nhật"); load();
  } catch (er) { VQ.toast(er.message, true); }
});
$("wf").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    await VQ.api("/manager/walk-ins", { method: "POST", body: { guestCount: Number($("w-guests").value), tableId: $("w-table").value || undefined, contactName: $("w-name").value, phone: $("w-phone").value } });
    VQ.toast("Đã nhận khách vãng lai"); $("wf").reset(); load();
  } catch (er) { VQ.toast(er.message, true); }
});
