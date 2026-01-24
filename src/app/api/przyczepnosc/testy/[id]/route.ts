import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET - pobierz test po ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const test = await prisma.testPrzyczepnosci.findUnique({
      where: { id },
      include: {
        szablon: {
          include: {
            punktyPomiarowe: {
              orderBy: { kolejnosc: 'asc' }
            }
          }
        },
        wyniki: {
          include: {
            punkt: true
          },
          orderBy: {
            punkt: { kolejnosc: 'asc' }
          }
        }
      }
    });

    if (!test) {
      return NextResponse.json(
        { error: 'Test nie został znaleziony' },
        { status: 404 }
      );
    }

    return NextResponse.json(test);
  } catch (error) {
    console.error('Błąd pobierania testu:', error);
    return NextResponse.json(
      { error: 'Wystąpił błąd podczas pobierania testu' },
      { status: 500 }
    );
  }
}

// PUT - aktualizuj test (dodaj wyniki)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const {
      status,
      komentarz,
      numerPartii,
      wyniki
    } = body;

    // Pobierz test z szablonem
    const test = await prisma.testPrzyczepnosci.findUnique({
      where: { id },
      include: {
        szablon: true
      }
    });

    if (!test) {
      return NextResponse.json(
        { error: 'Test nie został znaleziony' },
        { status: 404 }
      );
    }

    // Jeśli przekazano nowe wyniki, przetwórz je
    if (wyniki && wyniki.length > 0) {
      // Usuń stare wyniki
      await prisma.wynikPomiaruPrzyczepnosc.deleteMany({
        where: { testId: id }
      });

      // Oblicz status dla każdego wyniku
      const wynikiZeStatusem = wyniki.map((w: { punktId: string; wartosc: number; komentarz?: string; dodatkowy?: boolean }) => {
        let statusWyniku: 'OK' | 'OSTRZEZENIE' | 'NOK' = 'OK';
        if (w.wartosc < test.szablon.tolerancjaGraniczna) {
          statusWyniku = 'NOK';
        } else if (w.wartosc < test.szablon.tolerancjaOstrzegawcza) {
          statusWyniku = 'OSTRZEZENIE';
        }
        return {
          testId: id,
          punktId: w.punktId,
          wartosc: w.wartosc,
          status: statusWyniku,
          komentarz: w.komentarz,
          dodatkowy: w.dodatkowy || false
        };
      });

      // Dodaj nowe wyniki
      await prisma.wynikPomiaruPrzyczepnosc.createMany({
        data: wynikiZeStatusem
      });

      // Oblicz statystyki
      const wartosci = wynikiZeStatusem.map((w: { wartosc: number }) => w.wartosc);
      const srednia = wartosci.reduce((a: number, b: number) => a + b, 0) / wartosci.length;
      const minimum = Math.min(...wartosci);
      const maksimum = Math.max(...wartosci);

      // Określ wynik ogólny
      let wynikOgolny: 'OK' | 'OSTRZEZENIE' | 'NOK' = 'OK';
      if (wynikiZeStatusem.some((w: { status: string }) => w.status === 'NOK')) {
        wynikOgolny = 'NOK';
      } else if (wynikiZeStatusem.some((w: { status: string }) => w.status === 'OSTRZEZENIE')) {
        wynikOgolny = 'OSTRZEZENIE';
      }

      // Aktualizuj test
      await prisma.testPrzyczepnosci.update({
        where: { id },
        data: {
          status: status || 'zakonczony',
          komentarz,
          numerPartii,
          wynikOgolny,
          srednia,
          minimum,
          maksimum
        }
      });
    } else {
      // Tylko aktualizuj podstawowe pola
      await prisma.testPrzyczepnosci.update({
        where: { id },
        data: {
          status,
          komentarz,
          numerPartii
        }
      });
    }

    // Pobierz zaktualizowany test
    const zaktualizowanyTest = await prisma.testPrzyczepnosci.findUnique({
      where: { id },
      include: {
        szablon: true,
        wyniki: {
          include: {
            punkt: true
          },
          orderBy: {
            punkt: { kolejnosc: 'asc' }
          }
        }
      }
    });

    return NextResponse.json(zaktualizowanyTest);
  } catch (error) {
    console.error('Błąd aktualizacji testu:', error);
    return NextResponse.json(
      { error: 'Wystąpił błąd podczas aktualizacji testu' },
      { status: 500 }
    );
  }
}

// DELETE - usuń test
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    await prisma.testPrzyczepnosci.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Błąd usuwania testu:', error);
    return NextResponse.json(
      { error: 'Wystąpił błąd podczas usuwania testu' },
      { status: 500 }
    );
  }
}
