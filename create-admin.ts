import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';

const dbPath = process.env.DATABASE_PATH || path.join(process.cwd(), 'prisma', 'data', 'kappaplanung.db');
const adapter = new PrismaBetterSqlite3({ url: `file:${dbPath}` });

const prisma = new PrismaClient({ adapter });

async function createAdmin() {
  const hasloHash = await bcrypt.hash('Admin123!', 12);
  
  // Check if account exists
  const existing = await prisma.konto.findUnique({ where: { email: 'admin@kappa.de' }});
  if (existing) {
    console.log('Admin account already exists, updating password...');
    await prisma.konto.update({
      where: { email: 'admin@kappa.de' },
      data: { hasloHash, statusKonta: 'aktywne' }
    });
  } else {
    // First create a user
    const user = await prisma.uzytkownik.create({
      data: {
        imie: 'Admin',
        nazwisko: 'System',
        email: 'admin@kappa.de',
        stanowisko: 'Administrator',
        kolor: '#3b82f6',
        status: 'aktywny'
      }
    });
    
    await prisma.konto.create({
      data: {
        email: 'admin@kappa.de',
        hasloHash,
        rola: 'admin',
        statusKonta: 'aktywne',
        uzytkownikId: user.id
      }
    });
    console.log('Admin account created!');
  }
  
  // List all accounts
  const konta = await prisma.konto.findMany();
  console.log('All accounts:', konta.map(k => ({ email: k.email, rola: k.rola, status: k.statusKonta })));
  
  await prisma.$disconnect();
}

createAdmin().catch(console.error);
