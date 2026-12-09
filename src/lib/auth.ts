import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const SESSION_COOKIE = "cc_session";
export const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7;

export function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function hashOtp(email: string, code: string) {
  const secret = process.env.AUTH_OTP_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_OTP_SECRET harus dikonfigurasi dengan minimal 32 karakter");
  }
  return createHmac("sha256", secret).update(`${email}:${code}`).digest("hex");
}

export function verifyOtpHash(email: string, code: string, expected: string) {
  const actual = Buffer.from(hashOtp(email, code), "hex");
  const stored = Buffer.from(expected, "hex");
  return actual.length === stored.length && timingSafeEqual(actual, stored);
}

export function createSessionToken() {
  return randomBytes(32).toString("base64url");
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    select: { expiresAt: true, user: { select: { id: true, name: true, email: true, role: true, rwId: true } } },
  });
  if (!session || session.expiresAt <= new Date()) return null;
  return session.user;
}

export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Silakan masuk terlebih dahulu" }, { status: 401 });
  }
  if (user.role !== "ADMIN") {
    return NextResponse.json({ success: false, message: "Akses hanya tersedia untuk administrator" }, { status: 403 });
  }
  return null;
}
