import "server-only";
import nodemailer from "nodemailer";

const APP_NAME = "Command Center Sukamiskin";
const SUBJECT = "Kode masuk Command Center Sukamiskin";

// Pengirim email OTP yang dipakai, sesuai isi .env:
// 1. Gmail SMTP  -> SMTP_USER + SMTP_PASS (gratis, tanpa domain)
// 2. Resend      -> RESEND_API_KEY + AUTH_EMAIL_FROM (butuh domain terverifikasi)
// Jika keduanya kosong, tidak ada email yang dikirim.
export type EmailProvider = "gmail" | "resend";

export function getEmailProvider(): EmailProvider | null {
  if (process.env.SMTP_USER && process.env.SMTP_PASS) return "gmail";
  if (process.env.RESEND_API_KEY && process.env.AUTH_EMAIL_FROM) return "resend";
  return null;
}

function otpText(code: string) {
  return `Kode masuk Anda: ${code}. Kode berlaku selama 5 menit. Jika Anda tidak meminta kode ini, abaikan email ini.`;
}

function otpHtml(code: string) {
  return `<div style="font-family:Arial,sans-serif;max-width:420px;margin:0 auto;padding:24px;color:#1e293b">
  <p style="margin:0 0 4px;font-size:12px;font-weight:bold;letter-spacing:.1em;color:#64748b;text-transform:uppercase">${APP_NAME}</p>
  <h1 style="margin:0 0 16px;font-size:20px">Kode masuk Anda</h1>
  <p style="margin:0 0 16px;font-size:32px;font-weight:bold;letter-spacing:.3em;color:#2563eb">${code}</p>
  <p style="margin:0 0 8px;font-size:14px">Kode berlaku selama <strong>5 menit</strong>.</p>
  <p style="margin:0;font-size:13px;color:#64748b">Jika Anda tidak meminta kode ini, abaikan email ini.</p>
</div>`;
}

/**
 * Mengirim kode OTP ke email. Melempar error jika pengiriman gagal.
 * Panggil hanya jika getEmailProvider() tidak null.
 */
export async function sendOtpEmail(to: string, code: string) {
  const provider = getEmailProvider();

  if (provider === "gmail") {
    const user = process.env.SMTP_USER!;
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user,
        // App Password Google ditampilkan dengan spasi; spasinya dibuang
        pass: process.env.SMTP_PASS!.replace(/\s+/g, ""),
      },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });

    await transporter.sendMail({
      from: { name: APP_NAME, address: user },
      to,
      subject: SUBJECT,
      text: otpText(code),
      html: otpHtml(code),
    });
    return;
  }

  if (provider === "resend") {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.AUTH_EMAIL_FROM,
        to: [to],
        subject: SUBJECT,
        text: otpText(code),
        html: otpHtml(code),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      throw new Error(`Resend menolak pengiriman (status ${response.status})`);
    }
    return;
  }

  throw new Error("Pengirim email belum dikonfigurasi");
}
