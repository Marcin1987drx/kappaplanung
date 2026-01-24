#!/usr/bin/env npx tsx
/**
 * Database Health Check
 * 
 * Uruchamiany przy każdym starcie kontenera.
 * Sprawdza czy baza jest OK i czy ma dane.
 */

import { existsSync } from 'fs';
import { execSync } from 'child_process';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'prisma', 'data', 'kappaplanung.db');

async function check() {
  console.log('🔍 Checking database health...\n');

  // Check if file exists
  if (!existsSync(DB_PATH)) {
    console.log('⚠️  Database file not found! Running setup...');
    execSync('npm run db:setup', { stdio: 'inherit' });
    return;
  }

  try {
    const { PrismaClient } = await import('@prisma/client');
    const { PrismaBetterSqlite3 } = await import('@prisma/adapter-better-sqlite3');
    
    const adapter = new PrismaBetterSqlite3({ url: `file:${DB_PATH}` });
    const prisma = new PrismaClient({ adapter });

    const stats = await Promise.all([
      prisma.uzytkownik.count(),
      prisma.projekt.count(),
      prisma.przypisanie.count(),
      prisma.konto.count(),
    ]);

    const [users, projects, assignments, accounts] = stats;

    console.log('📊 Database Status:');
    console.log(`   👥 Users: ${users}`);
    console.log(`   📁 Projects: ${projects}`);
    console.log(`   📅 Assignments: ${assignments}`);
    console.log(`   🔐 Accounts: ${accounts}`);

    if (users < 2) {
      console.log('\n⚠️  Database seems empty, running seed...');
      await prisma.$disconnect();
      execSync('npx tsx prisma/seed.ts', { stdio: 'inherit' });
    } else {
      console.log('\n✅ Database is healthy and ready!');
    }

    await prisma.$disconnect();
  } catch (error) {
    console.error('❌ Database check failed:', error);
    console.log('🔄 Attempting to repair by running setup...');
    execSync('npm run db:setup', { stdio: 'inherit' });
  }
}

check().catch(console.error);
