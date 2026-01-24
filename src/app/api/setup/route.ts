import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

// GET - utwórz konto admina jeśli nie istnieje
export async function GET() {
  try {
    const email = 'admin@kappa.de';
    const haslo = 'Admin123!';
    
    // Sprawdź czy konto istnieje
    const existing = await prisma.konto.findUnique({ where: { email } });
    
    if (existing) {
      // Zaktualizuj hasło i status
      const hasloHash = await bcrypt.hash(haslo, 12);
      await prisma.konto.update({
        where: { email },
        data: { 
          hasloHash, 
          statusKonta: 'aktywne',
          liczbaProb: 0,
          zablokowanyDo: null
        }
      });
      return NextResponse.json({ 
        message: 'Konto admina zaktualizowane!',
        email,
        haslo
      });
    }
    
    // Utwórz użytkownika
    const user = await prisma.uzytkownik.create({
      data: {
        imie: 'Admin',
        nazwisko: 'System',
        email,
        stanowisko: 'Administrator',
        kolor: '#3b82f6',
        status: 'aktywny'
      }
    });
    
    // Utwórz konto
    const hasloHash = await bcrypt.hash(haslo, 12);
    await prisma.konto.create({
      data: {
        email,
        hasloHash,
        rola: 'admin',
        statusKonta: 'aktywne',
        uzytkownikId: user.id
      }
    });
    
    return NextResponse.json({ 
      message: 'Konto admina utworzone!',
      email,
      haslo
    });
    
  } catch (error: any) {
    console.error('Setup error:', error);
    return NextResponse.json({ 
      error: error.message,
      stack: error.stack
    }, { status: 500 });
  }
}
