import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const search = request.nextUrl.searchParams.get("q")?.trim() ?? "";
    const rwId = request.nextUrl.searchParams.get("rwId")?.trim() ?? "";
    const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") ?? 1) || 1);
    const pageSize = 25;
    const where = {
      role: "WARGA" as const,
      ...(rwId ? { rwId } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" as const } },
              { email: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
          rw: { select: { id: true, number: true, name: true } },
        },
        orderBy: [{ name: "asc" }, { email: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.user.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data,
      pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    });
  } catch (error) {
    console.error("GET warga error:", error);
    return NextResponse.json(
      { success: false, message: "Gagal mengambil data warga" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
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

    const data = await prisma.user.create({
      data: { name, email, role: "WARGA", rwId },
      select: { id: true, name: true, email: true, createdAt: true, rw: { select: { id: true, number: true, name: true } } },
    });
    return NextResponse.json({ success: true, message: "Data warga berhasil ditambahkan", data }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ success: false, message: "Email tersebut sudah terdaftar" }, { status: 409 });
    }
    console.error("POST warga error:", error);
    return NextResponse.json({ success: false, message: "Gagal menambahkan data warga" }, { status: 500 });
  }
}
