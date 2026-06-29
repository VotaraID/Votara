import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:1234@localhost:5432/db_votara?schema=public';
const pool = new pg.Pool({
  connectionString,
  ssl: connectionString.includes('supabase.com') ? { rejectUnauthorized: false } : undefined,
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const email = process.argv[2];
  
  if (!email) {
    console.error("Harap masukkan email pengguna. Contoh: node scripts/make-admin.mjs user@example.com");
    process.exit(1);
  }

  const user = await prisma.user.findUnique({ where: { email } });
  
  if (!user) {
    console.error(`User dengan email ${email} tidak ditemukan.`);
    process.exit(1);
  }

  await prisma.user.update({
    where: { email },
    data: { role: 'admin' }
  });

  console.log(`✅ Berhasil mengubah ${email} (${user.fullName}) menjadi ADMIN.`);
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
    await prisma.$disconnect();
  });
