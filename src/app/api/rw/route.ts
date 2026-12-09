
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

// GET: mengambil semua data RW
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const data = await prisma.rw.findMany({
      orderBy: {
        number: "asc",
      },
      include: {
        kelurahan: {
          select: {
            name: true,
          },
        },
        _count: {
          select: {
            users: { where: { role: "WARGA" } },
            cameras: true,
            reports: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("GET RW error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengambil data RW" },
      { status: 500 }
    );
  }
}

// POST: menambahkan RW baru
export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const body: unknown = await request.json();

    if (typeof body !== "object" || body === null) {
      return NextResponse.json(
        { success: false, message: "Format data tidak valid" },
        { status: 400 }
      );
    }

    const input = body as Record<string, unknown>;

    const number = typeof input.number === "string" ? input.number.trim() : "";
    const name = typeof input.name === "string" ? input.name.trim() : "";

    if (!number) {
      return NextResponse.json(
        { success: false, message: "Nomor RW wajib diisi" },
        { status: 400 }
      );
    }

    if (!/^[0-9]{1,3}$/.test(number)) {
      return NextResponse.json(
        { success: false, message: "Nomor RW harus berupa 1–3 digit angka" },
        { status: 400 }
      );
    }

    const kelurahan = await prisma.kelurahan.findUnique({
      where: {
        code: "SUKAMISKIN-DEMO",
      },
    });

    if (!kelurahan) {
      return NextResponse.json(
        { success: false, message: "Data kelurahan belum tersedia" },
        { status: 404 }
      );
    }

    const rw = await prisma.rw.create({
      data: {
        number: number.padStart(2, "0"),
        name: name || `RW ${number.padStart(2, "0")}`,
        kelurahanId: kelurahan.id,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "RW berhasil ditambahkan",
        data: rw,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST RW error:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { success: false, message: "Nomor RW tersebut sudah terdaftar" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: false, message: "Gagal menambahkan RW" },
      { status: 500 }
    );
  }
}
