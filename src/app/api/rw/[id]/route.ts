
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// PUT: mengedit data RW
export async function PUT(
  request: NextRequest,
  { params }: RouteContext
) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const { id } = await params;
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

    if (!number || !/^[0-9]{1,3}$/.test(number)) {
      return NextResponse.json(
        {
          success: false,
          message: "Nomor RW harus berupa 1–3 digit angka",
        },
        { status: 400 }
      );
    }

    const normalizedNumber = number.padStart(2, "0");

    const existing = await prisma.rw.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Data RW tidak ditemukan" },
        { status: 404 }
      );
    }

    const updated = await prisma.rw.update({
      where: { id },
      data: {
        number: normalizedNumber,
        name: name || `RW ${normalizedNumber}`,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Data RW berhasil diperbarui",
      data: updated,
    });
  } catch (error) {
    console.error("PUT RW error:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { success: false, message: "Nomor RW sudah digunakan" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: false, message: "Gagal memperbarui data RW" },
      { status: 500 }
    );
  }
}

// DELETE: menghapus data RW
export async function DELETE(
  request: NextRequest,
  { params }: RouteContext
) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const { id } = await params;

    const rw = await prisma.rw.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            users: true,
            cameras: true,
            reports: true,
          },
        },
      },
    });

    if (!rw) {
      return NextResponse.json(
        { success: false, message: "Data RW tidak ditemukan" },
        { status: 404 }
      );
    }

    const hasRelations =
      rw._count.users > 0 ||
      rw._count.cameras > 0 ||
      rw._count.reports > 0;

    if (hasRelations) {
      return NextResponse.json(
        {
          success: false,
          message:
            "RW tidak bisa dihapus karena masih memiliki data warga, CCTV, atau laporan.",
          details: rw._count,
        },
        { status: 409 }
      );
    }

    await prisma.rw.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Data RW berhasil dihapus",
    });
  } catch (error) {
    console.error("DELETE RW error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal menghapus data RW" },
      { status: 500 }
    );
  }
}
