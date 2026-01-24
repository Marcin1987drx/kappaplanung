import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { eksportujLogiCSV } from '@/lib/audit-logger';
import { sprawdzDostep } from '@/lib/auth-service';
import { logAktywnosc } from '@/lib/audit-logger';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Nie zalogowano' }, { status: 401 });
    }

    // Sprawdź uprawnienia
    const maDostep = await sprawdzDostep(session.user.id, 'logi', 'odczyt');
    if (!maDostep) {
      return NextResponse.json({ error: 'Brak uprawnień' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    
    const params = {
      dataOd: searchParams.get('dataOd') ? new Date(searchParams.get('dataOd')!) : undefined,
      dataDo: searchParams.get('dataDo') ? new Date(searchParams.get('dataDo')!) : undefined,
      modul: searchParams.get('modul') as Parameters<typeof eksportujLogiCSV>[0]['modul'],
    };

    const csv = await eksportujLogiCSV(params);

    // Loguj eksport
    await logAktywnosc({
      kontoId: session.user.id,
      emailUzytkownika: session.user.email,
      imieNazwisko: `${session.user.imie} ${session.user.nazwisko}`,
      rola: session.user.rola,
      typAkcji: 'EKSPORT_DANYCH',
      modul: 'RAPORTY',
      poziom: 'INFO',
      opis: `Eksport logów do CSV${params.modul ? ` (moduł: ${params.modul})` : ''}`,
      sukces: true,
    });

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="logi_${new Date().toISOString().split('T')[0]}.csv"`,
      },
    });
  } catch (error) {
    console.error('Błąd eksportu logów:', error);
    return NextResponse.json(
      { error: 'Błąd eksportu logów' },
      { status: 500 }
    );
  }
}
