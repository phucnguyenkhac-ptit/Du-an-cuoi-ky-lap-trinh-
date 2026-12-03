"use strict";
const $ = id => document.getElementById(id);
let tables = [];
if (VQ.requireRole("manager")) { load(); setInterval(stats, 30000); }
async function stats() {
  const s = await VQ.api("/manager/table-summary?date=" + VQ.todayVN());
  $("stats").innerHTML = [["Tổng bàn", s.totalTables], ["Bàn trống", s.freeTables], ["Bàn đang giữ", s.heldTables], ["Đang phục vụ", s.occupiedTables], ["Khách đang ngồi", s.seatedGuestsNow]]
    .map(([l, v]) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`).join("");
}
async function load() {
  try { tables = await VQ.api("/tables"); await stats(); } catch (e) { return VQ.toast(e.message, true); }
  $("rows").innerHTML = tables.map(t => `<tr><td><b>${VQ.esc(t.code)}</b></td><td>${t.capacity}</td><td>${VQ.esc(t.area)}</td>
    <td><span class="badge ${t.active ? "confirmed" : "cancelled"}">${t.active ? "Hoạt động" : "Tạm ngừng"}</span></td>
    <td><button class="btn sm" data-a="edit" data-id="${t._id}">Sửa</button><button class="btn danger sm" data-a="del" data-id="${t._id}">Xóa</button></td></tr>`).join("")
    || `<tr><td colspan="5" class="empty">Chưa có bàn nào.</td></tr>`;
}
function reset() { $("tf").reset(); $("tid").value = ""; $("form-title").textContent = "Thêm bàn"; $("cancel-edit").hidden = true; }
$("cancel-edit").onclick = reset;
$("tf").addEventListener("submit", async e => {
  e.preventDefault();
  const body = { code: $("code").value, capacity: $("capacity").value, area: $("area").value, active: $("active").value === "true" }, id = $("tid").value;
  try {
    await VQ.api(id ? "/tables/" + id : "/tables", { method: id ? "PATCH" : "POST", body });
    VQ.toast(id ? "Đã cập nhật bàn" : "Đã thêm bàn"); reset(); load();
  } catch (er) { VQ.toast(er.message, true); }
});
$("rows").addEventListener("click", async e => {
  const { a, id } = e.target.dataset; if (!a) return;
  const t = tables.find(x => x._id === id);
  if (a === "edit") {
    $("tid").value = id; $("code").value = t.code; $("capacity").value = t.capacity; $("area").value = t.area; $("active").value = String(t.active);
    $("form-title").textContent = "Sửa bàn " + t.code; $("cancel-edit").hidden = false; scrollTo({ top: 0, behavior: "smooth" });
  } else if (confirm("Xóa bàn " + t.code + "?")) {
    try { await VQ.api("/tables/" + id, { method: "DELETE" }); VQ.toast("Đã xóa bàn"); load(); } catch (er) { VQ.toast(er.message, true); }
  }
});
