
import { prisma } from "../src/lib/prisma";

async function main() {
  const result = await prisma.$queryRaw<
    { database: string; username: string; port: number }[]
  >`
    SELECT
      current_database() AS database,
      current_user AS username,
      inet_server_port() AS port
  `;

  console.log("Database berhasil terhubung!");
  console.log(result);
}

main()
  .catch((error) => {
    console.error("Koneksi database gagal:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
