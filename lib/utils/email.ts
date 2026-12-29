import "server-only";
import nodemailer from "nodemailer";

export interface InquiryEmailPayload {
  name: string;
  contact: string;
  message: string;
  createdAt?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendInquiryNotificationEmail(
  payload: InquiryEmailPayload
): Promise<{ sent: boolean; reason?: string }> {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (!smtpUser || !smtpPass) {
    console.warn("SMTP credentials are not configured; skipping inquiry email notification.");
    return { sent: false, reason: "smtp_not_configured" };
  }

  const recipient = process.env.INQUIRY_NOTIFICATION_EMAIL || "todor1629@gmail.com";
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || "465");
  const from = process.env.SMTP_FROM || `Kazanlak Woodcarving <${smtpUser}>`;
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://woodcarvingbg.eu";
  const adminUrl = `${baseUrl}/bg/admin`;
  const timestamp = payload.createdAt || new Date().toLocaleString("bg-BG", { timeZone: "Europe/Sofia" });

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  const subject = `Ново запитване от сайта — ${payload.name}`;
  const text = [
    "Ново запитване от woodcarvingbg.eu",
    "",
    `Име: ${payload.name}`,
    `Контакт: ${payload.contact}`,
    `Дата: ${timestamp}`,
    "",
    "Съобщение:",
    payload.message || "(няма текст)",
    "",
    `Отвори админ панела: ${adminUrl}`,
  ].join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; color: #2A2A2A; max-width: 600px; margin: 0 auto; border: 1px solid #E5E7EB; border-radius: 10px; overflow: hidden;">
      <div style="background: #1F3F2F; color: #FDFBF7; padding: 20px 24px;">
        <h2 style="margin: 0; font-size: 20px;">Ново запитване — Казанлък Дърворезба</h2>
      </div>
      <div style="padding: 24px; background: #FFFFFF;">
        <p style="margin: 0 0 12px;"><strong>Име:</strong> ${escapeHtml(payload.name)}</p>
        <p style="margin: 0 0 12px;"><strong>Контакт:</strong> ${escapeHtml(payload.contact)}</p>
        <p style="margin: 0 0 16px;"><strong>Дата:</strong> ${escapeHtml(timestamp)}</p>
        <div style="background: #FDFBF7; border-left: 4px solid #C9A66B; padding: 14px 16px; border-radius: 4px; white-space: pre-wrap;">
          ${escapeHtml(payload.message || "(няма текст)")}
        </div>
        <p style="margin: 24px 0 0;">
          <a href="${escapeHtml(adminUrl)}" style="display: inline-block; background: #1F3F2F; color: #FFFFFF; text-decoration: none; padding: 10px 18px; border-radius: 6px; font-weight: bold; font-size: 14px;">
            Преглед в Админ Панела
          </a>
        </p>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from,
    to: recipient,
    subject,
    text,
    html,
  });

  return { sent: true };
}
