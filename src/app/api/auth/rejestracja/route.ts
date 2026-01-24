import { NextRequest, NextResponse } from 'next/server';
import { utworzKonto } from '@/lib/auth-service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, haslo, imie, nazwisko, telefon, stanowisko } = body;

    // Walidacja
    if (!email || !haslo || !imie) {
      return NextResponse.json(
        { error: 'Email, hasło i imię są wymagane' },
        { status: 400 }
      );
    }

    if (haslo.length < 8) {
      return NextResponse.json(
        { error: 'Hasło musi mieć co najmniej 8 znaków' },
        { status: 400 }
      );
    }

    // Utwórz konto (domyślnie jako pracownik)
    const { konto, tokenAktywacyjny } = await utworzKonto({
      email,
      haslo,
      imie,
      nazwisko,
      telefon,
      stanowisko,
      rola: 'pracownik',
    });

    // W środowisku produkcyjnym - wyślij email z linkiem aktywacyjnym
    // Na razie zwracamy token w odpowiedzi (tylko do testów!)
    
    return NextResponse.json({
      success: true,
      message: 'Konto utworzone. Sprawdź email, aby aktywować konto.',
      // Tylko do testów - w produkcji nie zwracaj tokenu!
      ...(process.env.NODE_ENV === 'development' && { tokenAktywacyjny }),
    });
  } catch (error) {
    console.error('Błąd rejestracji:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Błąd tworzenia konta' },
      { status: 500 }
    );
  }
}
