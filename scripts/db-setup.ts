#!/usr/bin/env npx tsx
/**
 * Database Setup Script
 * 
 * Uruchamiany przy pierwszym starcie - tworzy bazę i ładuje dane.
 * "Mocne jak wyryte w kamieniu" 🪨
 */

import { execSync } from 'child_process';
import { existsSync } from 'fs';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'prisma', 'data', 'kappaplanung.db');

async function setup() {
  console.log('🪨 KappaPlanung Database Setup');
  console.log('================================\n');

  // Ensure data directory exists
  const dataDir = path.dirname(DB_PATH);
  if (!existsSync(dataDir)) {
    console.log('📁 Creating data directory...');
    execSync(`mkdir -p ${dataDir}`);
  }

  // Run migrations
  console.log('🔄 Running database migrations...');
  try {
    execSync('npx prisma migrate deploy', { stdio: 'inherit' });
    console.log('✅ Migrations applied\n');
  } catch (error) {
    console.log('⚠️  Migrations may already be applied, continuing...\n');
  }

  // Check if database needs seeding
  const needsSeed = await checkIfNeedsSeed();
  
  if (needsSeed) {
    console.log('🌱 Database is empty, seeding with initial data...');
    execSync('npx tsx prisma/seed.ts', { stdio: 'inherit' });
    console.log('\n✅ Database seeded successfully!');
  } else {
    console.log('✅ Database already has data, skipping seed.');
  }

  console.log('\n🪨 Setup complete! Database is ready.');
  console.log('   Data is stored in: ' + DB_PATH);
}

async function checkIfNeedsSeed(): Promise<boolean> {
  try {
    const { PrismaClient } = await import('@prisma/client');
    const { PrismaBetterSqlite3 } = await import('@prisma/adapter-better-sqlite3');
    
    const adapter = new PrismaBetterSqlite3({ url: `file:${DB_PATH}` });
    const prisma = new PrismaClient({ adapter });
    
    const userCount = await prisma.uzytkownik.count();
    await prisma.$disconnect();
    
    // If less than 2 users (only admin or empty), needs seed
    return userCount < 2;
  } catch (error) {
    // Database doesn't exist or is corrupted
    return true;
  }
}

setup().catch(console.error);
