
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const [
      totalWarga,
      totalRw,
      totalCctv,
      laporanMasuk,
      laporanTerbaru,
      aktivitasTerbaru,
    ] = await Promise.all([
      prisma.user.count({
        where: { role: "WARGA" },
      }),

      prisma.rw.count(),

      prisma.cctvDevice.count(),

      prisma.citizenReport.count({
        where: { status: "PENDING" },
      }),

      prisma.citizenReport.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          title: true,
          category: true,
          status: true,
          createdAt: true,
          rw: {
            select: {
              number: true,
            },
          },
        },
      }),

      prisma.activityLog.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          action: true,
          entityType: true,
          createdAt: true,
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      stats: {
        totalWarga,
        totalRw,
        totalCctv,
        laporanMasuk,
      },
      reports: laporanTerbaru,
      activities: aktivitasTerbaru,
    });
  } catch (error) {
    console.error("Dashboard API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal mengambil data dashboard",
      },
      { status: 500 }
    );
  }
}
