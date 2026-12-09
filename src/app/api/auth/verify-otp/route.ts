import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { createSessionToken, hashOtp, hashSessionToken, SESSION_COOKIE, SESSION_DURATION_SECONDS, verifyOtpHash } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, message: "Format permintaan tidak valid" }, { status: 400 });
  }
  if (typeof body !== "object" || body === null || !("email" in body) || typeof body.email !== "string" || !("code" in body) || typeof body.code !== "string") {
    return NextResponse.json({ success: false, message: "Email atau kode tidak valid" }, { status: 400 });
  }

  const email = body.email.trim().toLowerCase();
  const code = body.code.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(code)) {
    return NextResponse.json({ success: false, message: "Email atau kode tidak valid" }, { status: 400 });
  }

  try {
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    const now = new Date();
    const otp = await prisma.otpVerification.findFirst({
      where: { email, consumedAt: null, expiresAt: { gt: now }, attempts: { lt: 5 } },
      orderBy: { createdAt: "desc" },
    });
    if (!user || !otp) return invalidCode();

    if (!verifyOtpHash(email, code, otp.codeHash)) {
      await prisma.otpVerification.updateMany({ where: { id: otp.id, consumedAt: null, attempts: { lt: 5 } }, data: { attempts: { increment: 1 } } });
      return invalidCode();
    }

    const token = createSessionToken();
    const expiresAt = new Date(now.getTime() + SESSION_DURATION_SECONDS * 1000);
    const created = await prisma.$transaction(async (tx) => {
      const consumed = await tx.otpVerification.updateMany({
        where: { id: otp.id, consumedAt: null, expiresAt: { gt: now }, attempts: { lt: 5 }, codeHash: hashOtp(email, code) },
        data: { consumedAt: now },
      });
      if (consumed.count !== 1) return false;
      await tx.session.create({ data: { userId: user.id, tokenHash: hashSessionToken(token), expiresAt } });
      return true;
    });
    if (!created) return invalidCode();

    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires: expiresAt,
    });
    return NextResponse.json({ success: true, message: "Berhasil masuk" });
  } catch (error) {
    console.error("Verify OTP error:", error);
    return NextResponse.json({ success: false, message: "Kode masuk gagal diverifikasi" }, { status: 500 });
  }
}

function invalidCode() {
  return NextResponse.json({ success: false, message: "Kode tidak valid atau sudah kedaluwarsa" }, { status: 401 });
}
