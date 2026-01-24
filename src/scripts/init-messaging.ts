import prisma from '@/lib/prisma';

// Ten skrypt tworzy domyślne kanały wiadomości
// Uruchom: npx tsx src/scripts/init-messaging.ts

async function initMessaging() {
  console.log('🚀 Inicjalizacja systemu wiadomości...');

  // Sprawdź czy kanał ogólny istnieje
  const ogolny = await prisma.kanalWiadomosci.findFirst({
    where: { typ: 'ogolny' },
  });

  if (!ogolny) {
    // Stwórz kanał ogólny
    await prisma.kanalWiadomosci.create({
      data: {
        nazwa: 'Ogólny',
        opis: 'Główny kanał do komunikacji całego zespołu',
        typ: 'ogolny',
        ikona: '💬',
        tylkoOdczyt: false,
      },
    });
    console.log('✅ Utworzono kanał #Ogólny');
  } else {
    console.log('ℹ️  Kanał #Ogólny już istnieje');
  }

  // Stwórz kanał dla ogłoszeń (tylko admin/manager może pisać)
  const ogloszenia = await prisma.kanalWiadomosci.findFirst({
    where: { nazwa: 'Ogłoszenia' },
  });

  if (!ogloszenia) {
    await prisma.kanalWiadomosci.create({
      data: {
        nazwa: 'Ogłoszenia',
        opis: 'Ważne ogłoszenia od kierownictwa',
        typ: 'ogolny',
        ikona: '📢',
        tylkoOdczyt: true, // Tylko admin/manager może pisać
      },
    });
    console.log('✅ Utworzono kanał #Ogłoszenia');
  } else {
    console.log('ℹ️  Kanał #Ogłoszenia już istnieje');
  }

  // Dodaj wszystkich użytkowników do kanałów ogólnych
  const konta = await prisma.konto.findMany({
    where: { statusKonta: 'aktywne' },
    select: { id: true },
  });

  const kanalyOgolne = await prisma.kanalWiadomosci.findMany({
    where: { typ: 'ogolny' },
  });

  for (const kanal of kanalyOgolne) {
    for (const konto of konta) {
      await prisma.czlonekKanalu.upsert({
        where: {
          kanalId_kontoId: {
            kanalId: kanal.id,
            kontoId: konto.id,
          },
        },
        update: {},
        create: {
          kanalId: kanal.id,
          kontoId: konto.id,
          mozePisac: !kanal.tylkoOdczyt,
        },
      });
    }
  }
  console.log(`✅ Dodano ${konta.length} użytkowników do kanałów ogólnych`);

  // Stwórz przykładowy alert powitalny
  const alertPowitalny = await prisma.alertSystemowy.findFirst({
    where: { tytul: 'Witaj w systemie wiadomości!' },
  });

  if (!alertPowitalny) {
    await prisma.alertSystemowy.create({
      data: {
        tytul: 'Witaj w systemie wiadomości!',
        tresc: 'Nowy system komunikacji jest już dostępny. Możesz pisać do innych użytkowników, wymieniać się plikami i otrzymywać ważne powiadomienia.',
        poziom: 'info',
        wymagaPotwierdzenia: false,
        przypiety: false,
      },
    });
    console.log('✅ Utworzono alert powitalny');
  }

  console.log('\n🎉 Inicjalizacja zakończona!');
}

initMessaging()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
