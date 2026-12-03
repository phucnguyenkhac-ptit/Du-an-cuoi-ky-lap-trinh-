"use strict";
let mode = "login";
const $ = id => document.getElementById(id);
function setMode(m) {
  mode = m;
  $("tab-login").classList.toggle("active", m === "login"); $("tab-reg").classList.toggle("active", m === "reg");
  $("l-name").hidden = $("l-phone").hidden = m === "login";
  $("submit").textContent = m === "login" ? "Đăng nhập" : "Đăng ký";
}
$("tab-login").onclick = () => setMode("login");
$("tab-reg").onclick = () => setMode("reg");
$("f").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    const body = { email: $("email").value, password: $("password").value };
    if (mode === "reg") { body.name = $("name").value; body.phone = $("phone").value; }
    const d = await VQ.api(mode === "login" ? "/auth/login" : "/auth/register", { method: "POST", body });
    VQ.save(d);
    const next = new URLSearchParams(location.search).get("next");
    location.href = next && next.startsWith("/") ? next : (d.user.role === "manager" ? "/quan-ly/luot-dat" : "/dat-ban");
  } catch (er) { VQ.toast(er.message, true); }
});
