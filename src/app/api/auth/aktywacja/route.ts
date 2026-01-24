import { NextRequest, NextResponse } from 'next/server';
import { aktywujKonto } from '@/lib/auth-service';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');

    if (!token) {
      return NextResponse.json(
        { error: 'Token jest wymagany' },
        { status: 400 }
      );
    }

    await aktywujKonto(token);

    // Przekierowanie na stronę logowania z komunikatem
    return NextResponse.redirect(new URL('/auth/logowanie?activated=true', request.url));
  } catch (error) {
    console.error('Błąd aktywacji:', error);
    return NextResponse.redirect(
      new URL(`/auth/blad?message=${encodeURIComponent(error instanceof Error ? error.message : 'Błąd aktywacji')}`, request.url)
    );
  }
}
