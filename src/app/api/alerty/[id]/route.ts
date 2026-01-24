import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';

// PATCH - oznacz alert jako przeczytany/potwierdzony
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Nieautoryzowany' }, { status: 401 });
    }

    const konto = await prisma.konto.findUnique({
      where: { email: session.user.email },
    });

    if (!konto) {
      return NextResponse.json({ error: 'Konto nie znalezione' }, { status: 404 });
    }

    const { id } = await params;
    const body = await request.json();
    const { akcja } = body; // 'przeczytaj' | 'potwierdz'

    const alert = await prisma.alertSystemowy.findUnique({
      where: { id },
    });

    if (!alert) {
      return NextResponse.json({ error: 'Alert nie znaleziony' }, { status: 404 });
    }

    // Upsert potwierdzenia
    const data: any = {};
    if (akcja === 'przeczytaj') {
      data.dataPrzeczytania = new Date();
    } else if (akcja === 'potwierdz') {
      data.dataPrzeczytania = new Date();
      data.dataPotwierdzenia = new Date();
    }

    const potwierdzenie = await prisma.potwierdzenieAlertu.upsert({
      where: {
        alertId_kontoId: {
          alertId: id,
          kontoId: konto.id,
        },
      },
      update: data,
      create: {
        alertId: id,
        kontoId: konto.id,
        ...data,
      },
    });

    // Zwiększ licznik wyświetleń
    await prisma.alertSystemowy.update({
      where: { id },
      data: { liczbaWyswietlen: { increment: 1 } },
    });

    return NextResponse.json(potwierdzenie);
  } catch (error) {
    console.error('Błąd aktualizacji alertu:', error);
    return NextResponse.json({ error: 'Błąd serwera' }, { status: 500 });
  }
}

// DELETE - usuń alert (tylko autor lub admin)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Nieautoryzowany' }, { status: 401 });
    }

    const konto = await prisma.konto.findUnique({
      where: { email: session.user.email },
    });

    if (!konto) {
      return NextResponse.json({ error: 'Konto nie znalezione' }, { status: 404 });
    }

    const { id } = await params;

    const alert = await prisma.alertSystemowy.findUnique({
      where: { id },
    });

    if (!alert) {
      return NextResponse.json({ error: 'Alert nie znaleziony' }, { status: 404 });
    }

    // Tylko autor lub admin może usunąć
    if (alert.autorId !== konto.id && konto.rola !== 'admin') {
      return NextResponse.json(
        { error: 'Brak uprawnień do usunięcia alertu' },
        { status: 403 }
      );
    }

    await prisma.alertSystemowy.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Błąd usuwania alertu:', error);
    return NextResponse.json({ error: 'Błąd serwera' }, { status: 500 });
  }
}
