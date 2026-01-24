import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { pobierzLogi, eksportujLogiCSV, generujRaportAudytowy } from '@/lib/audit-logger';
import { sprawdzDostep } from '@/lib/auth-service';

// GET - pobierz logi z filtrowaniem
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Nie zalogowano' }, { status: 401 });
    }

    // Sprawdź uprawnienia
    const maDostep = await sprawdzDostep(session.user.id, 'logi', 'odczyt');
    if (!maDostep) {
      return NextResponse.json({ error: 'Brak uprawnień do logów' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    
    const params = {
      strona: parseInt(searchParams.get('strona') || '1'),
      naStrone: parseInt(searchParams.get('naStrone') || '50'),
      dataOd: searchParams.get('dataOd') ? new Date(searchParams.get('dataOd')!) : undefined,
      dataDo: searchParams.get('dataDo') ? new Date(searchParams.get('dataDo')!) : undefined,
      kontoId: searchParams.get('kontoId') || undefined,
      modul: searchParams.get('modul') as Parameters<typeof pobierzLogi>[0]['modul'],
      typAkcji: searchParams.get('typAkcji') as Parameters<typeof pobierzLogi>[0]['typAkcji'],
      poziom: searchParams.get('poziom') as Parameters<typeof pobierzLogi>[0]['poziom'],
      typZasobu: searchParams.get('typZasobu') || undefined,
      idZasobu: searchParams.get('idZasobu') || undefined,
      sukces: searchParams.has('sukces') ? searchParams.get('sukces') === 'true' : undefined,
      szukaj: searchParams.get('szukaj') || undefined,
    };

    const result = await pobierzLogi(params);

    return NextResponse.json(result);
  } catch (error) {
    console.error('Błąd pobierania logów:', error);
    return NextResponse.json(
      { error: 'Błąd pobierania logów' },
      { status: 500 }
    );
  }
}
