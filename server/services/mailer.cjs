const RESTAURANT_EMAIL = "khacphuc1406@gmail.com";

function getMailConfig() {
  const key = process.env.BREVO_API_KEY?.trim();
  const email = process.env.MAIL_FROM_EMAIL?.trim();
  const name = process.env.MAIL_FROM_NAME?.trim() || "Vị Quê Restaurant";
  if (!key || !email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      /[\r\n]/.test(key + name) || name.length > 100) {
    throw new Error("MAIL_NOT_CONFIGURED");
  }
  return { key, sender: { email, name } };
}

async function sendMail(config, email, subject, text, { replyTo } = {}) {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": config.key, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      sender: config.sender, to: [{ email }], subject, textContent: text,
      ...(replyTo && { replyTo })
    }),
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) {
    // Provider responses may contain private data. Log only the HTTP status upstream.
    await response.text();
    throw new Error(`BREVO_HTTP_${response.status}`);
  }
  await response.text();
}

module.exports = { getMailConfig, sendMail, RESTAURANT_EMAIL };
