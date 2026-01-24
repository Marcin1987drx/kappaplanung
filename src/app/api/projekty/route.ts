import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { StatusProjektu, TypProjektu } from '@prisma/client';

// GET - pobierz wszystkie projekty
export async function GET() {
  try {
    const projekty = await prisma.projekt.findMany({
      include: {
        czesci: {
          include: {
            zalaczniki: true,
          },
        },
        uwagiPerKw: true,
      },
      orderBy: { nazwa: 'asc' },
    });

    // Transformacja do formatu zgodnego z frontendem
    const transformed = projekty.map((p) => ({
      id: p.id,
      nazwa: p.nazwa,
      klient: p.klient,
      status: p.status,
      typ: p.typ,
      start: p.start?.toISOString(),
      koniec: p.koniec?.toISOString(),
      kw: p.kw,
      czasPrzewidywany: p.czasPrzewidywany,
      uwagi: p.uwagi,
      czesci: p.czesci.map((c) => ({
        id: c.id,
        nazwa: c.nazwa,
        sapNumer: c.sapNumer,
        iloscAudyt: c.iloscAudyt,
        czasAudyt: c.czasAudyt,
        iloscPrzyczepnosc: c.iloscPrzyczepnosc,
        czasPrzyczepnosc: c.czasPrzyczepnosc,
        zdjecie: c.zdjecie,
        zalaczniki: c.zalaczniki.map((z) => ({
          id: z.id,
          nazwa: z.nazwa,
          typ: z.typ,
          data: z.data,
          rozmiar: z.rozmiar,
        })),
      })),
      uwagiPerKw: p.uwagiPerKw.reduce((acc, u) => {
        acc[`${u.rok}_${u.tydzien}`] = u.uwaga;
        return acc;
      }, {} as Record<string, string>),
    }));

    return NextResponse.json(transformed);
  } catch (error) {
    console.error('Error fetching projects:', error);
    return NextResponse.json({ error: 'Błąd pobierania projektów' }, { status: 500 });
  }
}

// POST - dodaj nowy projekt
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const projekt = await prisma.projekt.create({
      data: {
        nazwa: body.nazwa,
        klient: body.klient,
        status: (body.status as StatusProjektu) || 'planowany',
        typ: body.typ as TypProjektu,
        start: body.start ? new Date(body.start) : null,
        koniec: body.koniec ? new Date(body.koniec) : null,
        kw: body.kw,
        czasPrzewidywany: body.czasPrzewidywany,
        uwagi: body.uwagi,
        czesci: body.czesci ? {
          create: body.czesci.map((c: any) => ({
            nazwa: c.nazwa,
            sapNumer: c.sapNumer,
            iloscAudyt: c.iloscAudyt || 0,
            czasAudyt: c.czasAudyt || 0,
            iloscPrzyczepnosc: c.iloscPrzyczepnosc || 0,
            czasPrzyczepnosc: c.czasPrzyczepnosc || 0,
            zdjecie: c.zdjecie,
          })),
        } : undefined,
      },
      include: {
        czesci: true,
      },
    });

    return NextResponse.json({
      id: projekt.id,
      nazwa: projekt.nazwa,
      klient: projekt.klient,
      status: projekt.status,
      typ: projekt.typ,
      start: projekt.start?.toISOString(),
      koniec: projekt.koniec?.toISOString(),
      kw: projekt.kw,
      czasPrzewidywany: projekt.czasPrzewidywany,
      uwagi: projekt.uwagi,
      czesci: projekt.czesci.map((c) => ({
        id: c.id,
        nazwa: c.nazwa,
        sapNumer: c.sapNumer,
        iloscAudyt: c.iloscAudyt,
        czasAudyt: c.czasAudyt,
        iloscPrzyczepnosc: c.iloscPrzyczepnosc,
        czasPrzyczepnosc: c.czasPrzyczepnosc,
        zdjecie: c.zdjecie,
        zalaczniki: [],
      })),
      uwagiPerKw: {},
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating project:', error);
    return NextResponse.json({ error: 'Błąd tworzenia projektu' }, { status: 500 });
  }
}
