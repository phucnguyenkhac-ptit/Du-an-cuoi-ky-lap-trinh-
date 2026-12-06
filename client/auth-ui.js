"use strict";

document.querySelectorAll(".auth-toggle").forEach((button) => {
  const input = document.getElementById(button.getAttribute("aria-controls"));
  button.addEventListener("click", () => {
    const visible = input.type === "password";
    input.type = visible ? "text" : "password";
    button.textContent = visible ? "Ẩn" : "Hiện";
    button.setAttribute("aria-pressed", String(visible));
  });
});

const password = document.getElementById("password");
const confirmation = document.getElementById("confirm-password");
if (confirmation) {
  const validate = () => {
    confirmation.setCustomValidity(
      confirmation.value !== password.value ? "Mật khẩu nhập lại chưa khớp." : ""
    );
  };
  password.addEventListener("input", validate);
  confirmation.addEventListener("input", validate);
  confirmation.form.addEventListener("reset", () => confirmation.setCustomValidity(""));
}
