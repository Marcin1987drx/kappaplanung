import { NextRequest, NextResponse } from 'next/server';
import { zainicjujResetHasla, zresetujHaslo } from '@/lib/auth-service';

// POST - inicjuje reset hasła (wysyła email)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json(
        { error: 'Email jest wymagany' },
        { status: 400 }
      );
    }

    const result = await zainicjujResetHasla(email);

    return NextResponse.json({
      success: true,
      message: result.message,
      // Tylko do testów - w produkcji nie zwracaj tokenu!
      ...(process.env.NODE_ENV === 'development' && result.token && { token: result.token }),
    });
  } catch (error) {
    console.error('Błąd inicjowania resetu hasła:', error);
    return NextResponse.json(
      { error: 'Błąd serwera' },
      { status: 500 }
    );
  }
}

// PUT - wykonuje reset hasła
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { token, noweHaslo } = body;

    if (!token || !noweHaslo) {
      return NextResponse.json(
        { error: 'Token i nowe hasło są wymagane' },
        { status: 400 }
      );
    }

    if (noweHaslo.length < 8) {
      return NextResponse.json(
        { error: 'Hasło musi mieć co najmniej 8 znaków' },
        { status: 400 }
      );
    }

    await zresetujHaslo(token, noweHaslo);

    return NextResponse.json({
      success: true,
      message: 'Hasło zostało zmienione. Możesz się teraz zalogować.',
    });
  } catch (error) {
    console.error('Błąd resetu hasła:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Błąd resetu hasła' },
      { status: 500 }
    );
  }
}
