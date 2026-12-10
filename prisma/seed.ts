
import { prisma } from "../src/lib/prisma";

async function main() {
  console.log("Memulai Prisma Seed...");

  // 1. Kelurahan
  const kelurahan = await prisma.kelurahan.upsert({
    where: {
      code: "SUKAMISKIN-DEMO",
    },
    update: {
      name: "Kelurahan Sukamiskin",
    },
    create: {
      name: "Kelurahan Sukamiskin",
      code: "SUKAMISKIN-DEMO",
    },
  });

  // 2. Tiga RW contoh
  const rwList = [];

  for (const number of ["01", "02", "03"]) {
    const rw = await prisma.rw.upsert({
      where: {
        kelurahanId_number: {
          kelurahanId: kelurahan.id,
          number,
        },
      },
      update: {},
      create: {
        number,
        name: `RW ${number} (Data Demo)`,
        kelurahanId: kelurahan.id,
      },
    });

    rwList.push(rw);
  }

  // 3. Akun contoh
  const admin = await prisma.user.upsert({
    where: {
      email: "admin.demo@example.com",
    },
    update: {
      name: "Administrator Demo",
      role: "ADMIN",
    },
    create: {
      name: "Administrator Demo",
      email: "admin.demo@example.com",
      role: "ADMIN",
    },
  });

  // Admin tambahan dari .env (misalnya Gmail Anda), agar bisa login dengan OTP
  const seedAdminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();

  if (seedAdminEmail) {
    await prisma.user.upsert({
      where: { email: seedAdminEmail },
      update: { role: "ADMIN" },
      create: {
        name: "Administrator",
        email: seedAdminEmail,
        role: "ADMIN",
      },
    });
  }

  const warga = await prisma.user.upsert({
    where: {
      email: "warga.demo@example.com",
    },
    update: {
      name: "Warga Demo",
      role: "WARGA",
      rwId: rwList[0].id,
    },
    create: {
      name: "Warga Demo",
      email: "warga.demo@example.com",
      role: "WARGA",
      rwId: rwList[0].id,
    },
  });

  // 4. Laporan contoh
  const report1 = await prisma.citizenReport.findFirst({
    where: {
      title: "Lampu jalan perlu diperbaiki (Demo)",
      reporterId: warga.id,
    },
  });

  if (!report1) {
    await prisma.citizenReport.create({
      data: {
        title: "Lampu jalan perlu diperbaiki (Demo)",
        category: "Infrastruktur",
        description:
          "Contoh laporan untuk pengujian dashboard.",
        status: "PENDING",
        reporterId: warga.id,
        rwId: rwList[0].id,
      },
    });
  }

  const report2 = await prisma.citizenReport.findFirst({
    where: {
      title: "Saluran air perlu diperiksa (Demo)",
      reporterId: warga.id,
    },
  });

  if (!report2) {
    await prisma.citizenReport.create({
      data: {
        title: "Saluran air perlu diperiksa (Demo)",
        category: "Lingkungan",
        description:
          "Contoh laporan kedua untuk pengujian dashboard.",
        status: "RESOLVED",
        reporterId: warga.id,
        rwId: rwList[1].id,
        resolvedAt: new Date(),
      },
    });
  }

  // 5. Koordinat laporan contoh (perkiraan di sekitar Sukamiskin)
  const reportLocations = [
    {
      title: "Lampu jalan perlu diperbaiki (Demo)",
      latitude: -6.9118,
      longitude: 107.6641,
    },
    {
      title: "Saluran air perlu diperiksa (Demo)",
      latitude: -6.9152,
      longitude: 107.6689,
    },
  ];

  for (const location of reportLocations) {
    await prisma.citizenReport.updateMany({
      where: { title: location.title, reporterId: warga.id },
      data: { latitude: location.latitude, longitude: location.longitude },
    });
  }

  const report3 = await prisma.citizenReport.findFirst({
    where: {
      title: "Tumpukan sampah di pinggir jalan (Demo)",
      reporterId: warga.id,
    },
  });

  if (!report3) {
    await prisma.citizenReport.create({
      data: {
        title: "Tumpukan sampah di pinggir jalan (Demo)",
        category: "Kebersihan",
        description: "Contoh laporan dengan lokasi untuk pengujian peta.",
        status: "IN_PROGRESS",
        latitude: -6.9131,
        longitude: 107.6702,
        reporterId: warga.id,
        rwId: rwList[2].id,
      },
    });
  }

  // 6. CCTV contoh (lokasi perkiraan, hanya untuk demo peta)
  const cctvList = [
    {
      name: "CCTV Gerbang Kelurahan (Demo)",
      description: "Pintu masuk kantor kelurahan",
      latitude: -6.9135,
      longitude: 107.666,
      status: "ONLINE",
      rwId: rwList[0].id,
    },
    {
      name: "CCTV Simpang Utara (Demo)",
      description: "Persimpangan jalan utama sisi utara",
      latitude: -6.9109,
      longitude: 107.6655,
      status: "ONLINE",
      rwId: rwList[0].id,
    },
    {
      name: "CCTV Taman Warga (Demo)",
      description: "Area taman dan lapangan RW 02",
      latitude: -6.9158,
      longitude: 107.6672,
      status: "OFFLINE",
      rwId: rwList[1].id,
    },
    {
      name: "CCTV Pos Ronda RW 03 (Demo)",
      description: "Pos ronda di sisi timur",
      latitude: -6.9126,
      longitude: 107.6712,
      status: "UNKNOWN",
      rwId: rwList[2].id,
    },
  ] as const;

  for (const cctv of cctvList) {
    const existing = await prisma.cctvDevice.findFirst({
      where: { name: cctv.name, kelurahanId: kelurahan.id },
    });

    if (existing) {
      await prisma.cctvDevice.update({
        where: { id: existing.id },
        data: { ...cctv },
      });
    } else {
      await prisma.cctvDevice.create({
        data: { ...cctv, kelurahanId: kelurahan.id },
      });
    }
  }

  // 7. Aktivitas contoh
  const existingActivity = await prisma.activityLog.findFirst({
    where: {
      action: "Data demo berhasil dibuat",
      entityId: "seed-demo-v1",
    },
  });

  if (!existingActivity) {
    await prisma.activityLog.create({
      data: {
        action: "Data demo berhasil dibuat",
        entityType: "SYSTEM",
        entityId: "seed-demo-v1",
        userId: admin.id,
        metadata: {
          source: "Prisma Seed",
          version: 1,
        },
      },
    });
  }

  console.log("Prisma Seed berhasil!");
  console.log({
    kelurahan: kelurahan.name,
    totalRW: rwList.length,
    admin: admin.email,
    adminTambahan: seedAdminEmail ?? "-",
    warga: warga.email,
    totalCCTV: cctvList.length,
  });
}

main()
  .catch((error) => {
    console.error("Prisma Seed gagal:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
