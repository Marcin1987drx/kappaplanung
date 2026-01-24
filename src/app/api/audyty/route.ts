import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { StatusAudytu } from '@prisma/client';

// GET - pobierz wszystkie audyty
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const checklistaId = searchParams.get('checklistaId');
    const status = searchParams.get('status');

    const where: any = {};
    if (checklistaId) where.checklistaId = checklistaId;
    if (status) where.status = status;

    const audyty = await prisma.audyt.findMany({
      where,
      include: {
        checklista: true,
        odpowiedzi: {
          include: {
            pytanie: true,
          },
        },
      },
      orderBy: { dataAudytu: 'desc' },
    });

    const transformed = audyty.map((a) => ({
      id: a.id,
      dataAudytu: a.dataAudytu.toISOString(),
      status: a.status,
      notatki: a.notatki,
      wynik: a.wynik,
      checklistaId: a.checklistaId,
      audytorId: a.audytorId,
      checklista: a.checklista ? {
        id: a.checklista.id,
        nazwa: a.checklista.nazwa,
      } : null,
      odpowiedzi: a.odpowiedzi.map((o) => ({
        id: o.id,
        pytanieId: o.pytanieId,
        odpowiedz: o.odpowiedz,
        komentarz: o.komentarz,
        pytanie: o.pytanie ? {
          id: o.pytanie.id,
          tresc: o.pytanie.tresc,
        } : null,
      })),
    }));

    return NextResponse.json(transformed);
  } catch (error) {
    console.error('Error fetching audits:', error);
    return NextResponse.json({ error: 'Błąd pobierania audytów' }, { status: 500 });
  }
}

// POST - dodaj nowy audyt
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const audyt = await prisma.audyt.create({
      data: {
        dataAudytu: new Date(body.dataAudytu),
        status: (body.status as StatusAudytu) || 'zaplanowany',
        notatki: body.notatki,
        wynik: body.wynik,
        checklistaId: body.checklistaId,
        audytorId: body.audytorId,
        odpowiedzi: body.odpowiedzi ? {
          create: body.odpowiedzi.map((o: any) => ({
            pytanieId: o.pytanieId,
            odpowiedz: o.odpowiedz,
            komentarz: o.komentarz,
          })),
        } : undefined,
      },
      include: {
        checklista: true,
        odpowiedzi: true,
      },
    });

    return NextResponse.json({
      id: audyt.id,
      dataAudytu: audyt.dataAudytu.toISOString(),
      status: audyt.status,
      notatki: audyt.notatki,
      wynik: audyt.wynik,
      checklistaId: audyt.checklistaId,
      audytorId: audyt.audytorId,
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating audit:', error);
    return NextResponse.json({ error: 'Błąd tworzenia audytu' }, { status: 500 });
  }
}
