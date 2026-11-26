import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL ?? 'admin@helpdesk.com').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'Admin@12345';

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: 'Admin',
      email: adminEmail,
      passwordHash: await bcrypt.hash(adminPassword, 10),
      role: Role.ADMIN,
    },
  });

  await prisma.user.upsert({
    where: { email: 'user@helpdesk.com' },
    update: {},
    create: {
      name: 'Demo User',
      email: 'user@helpdesk.com',
      passwordHash: await bcrypt.hash('User@12345', 10),
      role: Role.USER,
    },
  });

  console.log(`Seeded admin (${adminEmail}) and demo user (user@helpdesk.com)`);
}

main().finally(() => prisma.$disconnect());
