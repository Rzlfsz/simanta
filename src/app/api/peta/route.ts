import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const [kelurahan, cameras, reports] = await Promise.all([
      prisma.kelurahan.findFirst({
        orderBy: { createdAt: "asc" },
        select: { name: true },
      }),

      prisma.cctvDevice.findMany({
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          description: true,
          latitude: true,
          longitude: true,
          status: true,
          rw: { select: { number: true } },
        },
      }),

      // Hanya laporan yang punya koordinat yang bisa ditampilkan di peta
      prisma.citizenReport.findMany({
        where: {
          latitude: { not: null },
          longitude: { not: null },
        },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          title: true,
          category: true,
          status: true,
          latitude: true,
          longitude: true,
          createdAt: true,
          rw: { select: { number: true } },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        kelurahan: kelurahan?.name ?? null,
        cameras,
        reports,
      },
    });
  } catch (error) {
    console.error("Peta API error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengambil data peta" },
      { status: 500 }
    );
  }
}
