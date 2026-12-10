import { NextRequest, NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { hashOtp } from "@/lib/auth";
import { getEmailProvider, sendOtpEmail } from "@/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const nodeEnvironment = process.env.NODE_ENV;
  const otpSecret = process.env.AUTH_OTP_SECRET;
  const emailProvider = getEmailProvider();

  if (
    !otpSecret ||
    otpSecret.length < 32 ||
    (nodeEnvironment === "production" && !emailProvider) ||
    (nodeEnvironment !== "development" && nodeEnvironment !== "production")
  ) {
    return NextResponse.json(
      { success: false, message: "Layanan OTP belum dikonfigurasi. Periksa pengaturan email server." },
      { status: 503 }
    );
  }

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, message: "Format permintaan tidak valid" }, { status: 400 });
  }
  if (typeof body !== "object" || body === null || !("email" in body) || typeof body.email !== "string") {
    return NextResponse.json({ success: false, message: "Alamat email tidak valid" }, { status: 400 });
  }

  const email = body.email.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ success: false, message: "Alamat email tidak valid" }, { status: 400 });
  }

  try {
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    // Use the same response for existing and unknown email addresses.
    if (!user) return NextResponse.json({ success: true, message: "Jika email terdaftar, kode masuk akan dikirim." });

    const now = new Date();
    const recent = await prisma.otpVerification.count({
      where: { email, createdAt: { gt: new Date(now.getTime() - 60 * 60 * 1000) } },
    });
    const latest = await prisma.otpVerification.findFirst({ where: { email }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
    if (recent >= 5 || (latest && now.getTime() - latest.createdAt.getTime() < 60 * 1000)) {
      return NextResponse.json({ success: false, message: "Terlalu banyak permintaan kode. Coba lagi beberapa saat." }, { status: 429 });
    }

    const code = randomCode();
    const expiresAt = new Date(now.getTime() + 5 * 60 * 1000);
    await prisma.otpVerification.updateMany({ where: { email, consumedAt: null }, data: { consumedAt: now } });
    const otp = await prisma.otpVerification.create({ data: { email, codeHash: hashOtp(email, code), expiresAt } });

    // Development tanpa pengirim email: kode dicetak di terminal server
    if (!emailProvider) {
      const maskedEmail = email.replace(/^(.).+(@.*)$/, "$1***$2");
      console.info(`[Development OTP] ${maskedEmail}: ${code} (berlaku sampai ${expiresAt.toISOString()})`);
      return NextResponse.json({
        success: true,
        message: "Jika email terdaftar, kode OTP tersedia di terminal server (development).",
      });
    }

    try {
      await sendOtpEmail(email, code);
    } catch (error) {
      await prisma.otpVerification.update({ where: { id: otp.id }, data: { consumedAt: new Date() } });
      console.error(
        `Email OTP gagal dikirim lewat ${emailProvider}:`,
        error instanceof Error ? error.message : error
      );
      return NextResponse.json({ success: false, message: "Email kode masuk gagal dikirim. Coba lagi nanti." }, { status: 502 });
    }

    return NextResponse.json({ success: true, message: "Jika email terdaftar, kode masuk akan dikirim." });
  } catch (error) {
    console.error("Request OTP error:", error);
    return NextResponse.json({ success: false, message: "Kode masuk gagal diminta" }, { status: 500 });
  }
}

function randomCode() {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}
