import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, { params }: RouteContext) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const { id } = await params;
    const body: unknown = await request.json();
    if (typeof body !== "object" || body === null) {
      return NextResponse.json({ success: false, message: "Format data tidak valid" }, { status: 400 });
    }

    const input = body as Record<string, unknown>;
    const name = typeof input.name === "string" ? input.name.trim() : "";
    const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
    const rwId = typeof input.rwId === "string" && input.rwId ? input.rwId : null;
    if (name.length < 2 || name.length > 100) {
      return NextResponse.json({ success: false, message: "Nama harus terdiri dari 2 sampai 100 karakter" }, { status: 400 });
    }
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ success: false, message: "Alamat email tidak valid" }, { status: 400 });
    }
    if (rwId && !(await prisma.rw.findUnique({ where: { id: rwId }, select: { id: true } }))) {
      return NextResponse.json({ success: false, message: "RW yang dipilih tidak ditemukan" }, { status: 400 });
    }

    const current = await prisma.user.findUnique({ where: { id }, select: { id: true, role: true } });
    if (!current || current.role !== "WARGA") {
      return NextResponse.json({ success: false, message: "Data warga tidak ditemukan" }, { status: 404 });
    }
    const data = await prisma.user.update({
      where: { id },
      data: { name, email, rwId },
      select: { id: true, name: true, email: true, createdAt: true, rw: { select: { id: true, number: true, name: true } } },
    });
    return NextResponse.json({ success: true, message: "Data warga berhasil diperbarui", data });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ success: false, message: "Email tersebut sudah digunakan" }, { status: 409 });
    }
    console.error("PUT warga error:", error);
    return NextResponse.json({ success: false, message: "Gagal memperbarui data warga" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const { id } = await params;
    const warga = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true, _count: { select: { reports: true } } },
    });
    if (!warga || warga.role !== "WARGA") {
      return NextResponse.json({ success: false, message: "Data warga tidak ditemukan" }, { status: 404 });
    }
    if (warga._count.reports > 0) {
      return NextResponse.json(
        { success: false, message: "Warga tidak bisa dihapus karena masih memiliki laporan", details: { reports: warga._count.reports } },
        { status: 409 }
      );
    }

    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ success: true, message: "Data warga berhasil dihapus" });
  } catch (error) {
    console.error("DELETE warga error:", error);
    return NextResponse.json({ success: false, message: "Gagal menghapus data warga" }, { status: 500 });
  }
}
