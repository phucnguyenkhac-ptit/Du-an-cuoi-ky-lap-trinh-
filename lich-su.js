"use strict";
if (VQ.requireRole()) load();
async function load() {
  const rows = document.getElementById("rows");
  try {
    const list = await VQ.api("/reservations/me");
    if (!list.length) { rows.innerHTML = `<tr><td colspan="6" class="empty">Bạn chưa có lượt đặt nào.</td></tr>`; return; }
    rows.innerHTML = list.map(r => {
      const canCancel = ["pending", "confirmed"].includes(r.status) && new Date(r.startAt) - Date.now() >= 2 * 3600e3;
      return `<tr><td>${VQ.fmtDate(r.startAt)}</td><td>${VQ.fmtTime(r.startAt)}</td><td>${VQ.esc(r.tableId?.code || "—")}</td>
      <td>${r.guestCount}</td><td><span class="badge ${r.status}">${VQ.STATUS[r.status]}</span></td>
      <td>${canCancel ? `<button class="btn danger sm" data-id="${r._id}">Hủy</button>` : ""}</td></tr>`;
    }).join("");
  } catch (e) { VQ.toast(e.message, true); }
}
document.getElementById("rows").addEventListener("click", async e => {
  const id = e.target.dataset.id; if (!id || !confirm("Hủy lượt đặt này?")) return;
  try { await VQ.api(`/reservations/${id}/cancel`, { method: "PATCH" }); VQ.toast("Đã hủy lượt đặt"); load(); }
  catch (er) { VQ.toast(er.message, true); }
});
