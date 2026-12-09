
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

  // 5. Aktivitas contoh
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
    warga: warga.email,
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
