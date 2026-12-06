"use strict";

(() => {
  const form = document.getElementById("recovery-form");
  const message = document.getElementById("message");
  const button = form.querySelector('button[type="submit"]');
  const resetting = form.dataset.mode === "reset";
  let token = "";

  if (resetting) {
    token = new URLSearchParams(window.location.hash.slice(1)).get("token") || "";
    // Keep the token in memory only while this page is open.
    window.history.replaceState(null, "", window.location.pathname);
    if (!/^[a-f0-9]{64}$/.test(token)) {
      form.hidden = true;
      message.dataset.state = "error";
      message.textContent = "Thiếu liên kết hợp lệ. Vui lòng yêu cầu email đặt lại mật khẩu mới.";
    }
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (button.disabled || form.hidden || !form.reportValidity()) return;
    const payload = resetting ? {
      token,
      password: form.elements.namedItem("password").value,
      confirmPassword: form.elements.namedItem("confirm-password").value
    } : { email: form.elements.namedItem("email").value.trim() };

    button.disabled = true;
    message.dataset.state = "loading";
    message.textContent = "Đang xử lý yêu cầu…";
    try {
      const response = await fetch(`/api/auth/${resetting ? "reset-password" : "forgot-password"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      message.dataset.state = response.ok ? "success" : "error";
      message.textContent = data.message || "Chưa xử lý được yêu cầu. Vui lòng thử lại.";
      if (response.ok && resetting) {
        token = "";
        form.reset();
        form.hidden = true;
      }
    } catch {
      message.dataset.state = "error";
      message.textContent = "Chưa kết nối được máy chủ. Vui lòng thử lại.";
    } finally {
      button.disabled = false;
    }
  });
})();
