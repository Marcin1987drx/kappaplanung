import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { prisma } from './prisma';
import { logAktywnosc } from './audit-logger';

// Wykryj czy działamy w Codespaces (HTTPS) czy lokalnie
const isCodespaces = process.env.CODESPACES === 'true' || process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN;
const useSecureCookies = Boolean(isCodespaces || process.env.NODE_ENV === 'production');

export const { handlers, signIn, signOut, auth } = NextAuth({
  debug: process.env.NODE_ENV === 'development',
  pages: {
    signIn: '/auth/logowanie',
    signOut: '/auth/wylogowanie',
    error: '/auth/blad',
    verifyRequest: '/auth/weryfikacja',
    newUser: '/auth/nowe-konto',
  },
  // Konfiguracja cookies dla Codespaces (HTTPS z cross-origin)
  cookies: {
    sessionToken: {
      name: useSecureCookies ? '__Secure-authjs.session-token' : 'authjs.session-token',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: useSecureCookies,
      },
    },
    callbackUrl: {
      name: useSecureCookies ? '__Secure-authjs.callback-url' : 'authjs.callback-url',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: useSecureCookies,
      },
    },
    csrfToken: {
      name: useSecureCookies ? '__Host-authjs.csrf-token' : 'authjs.csrf-token',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: useSecureCookies,
      },
    },
  },
  providers: [
    Credentials({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Hasło', type: 'password' },
      },
      async authorize(credentials) {
        console.log('=== AUTHORIZE CALLED ===');
        console.log('Credentials:', { email: credentials?.email, hasPassword: !!credentials?.password });
        
        if (!credentials?.email || !credentials?.password) {
          console.log('Missing credentials');
          return null;
        }

        const email = credentials.email as string;
        const password = credentials.password as string;
        
        console.log('Attempting login for:', email);
        
        // W v5 nie mamy dostępu do req w authorize
        const ip = 'unknown';
        const userAgent = 'unknown';

        try {
          console.log('Searching for account with email:', email);
          const konto = await prisma.konto.findUnique({
            where: { email },
            include: {
              uzytkownik: true,
            },
          });

          console.log('Found account:', konto ? { id: konto.id, email: konto.email, status: konto.statusKonta } : 'null');

          if (!konto) {
            // Logujemy nieudaną próbę (nie zdradzamy czy email istnieje) - fire-and-forget
            logAktywnosc({
              typAkcji: 'NIEUDANE_LOGOWANIE',
              modul: 'AUTH',
              poziom: 'WARNING',
              opis: `Nieudana próba logowania na email: ${email}`,
              adresIP: ip,
              userAgent: userAgent,
              sukces: false,
              komunikatBledu: 'Nieprawidłowy email lub hasło',
            });
            return null;
          }

          // Sprawdź czy konto jest zablokowane
          if (konto.statusKonta === 'zablokowane') {
            logAktywnosc({
              kontoId: konto.id,
              emailUzytkownika: konto.email,
              imieNazwisko: konto.uzytkownik 
                ? `${konto.uzytkownik.imie} ${konto.uzytkownik.nazwisko || ''}`.trim()
                : undefined,
              rola: konto.rola,
              typAkcji: 'NIEUDANE_LOGOWANIE',
              modul: 'AUTH',
              poziom: 'SECURITY',
              opis: 'Próba logowania na zablokowane konto',
              adresIP: ip,
              userAgent: userAgent,
              sukces: false,
              komunikatBledu: 'Konto zablokowane',
            });
            return null;
          }

          // Sprawdź tymczasową blokadę
          if (konto.zablokowanyDo && new Date(konto.zablokowanyDo) > new Date()) {
            logAktywnosc({
              kontoId: konto.id,
              emailUzytkownika: konto.email,
              imieNazwisko: konto.uzytkownik 
                ? `${konto.uzytkownik.imie} ${konto.uzytkownik.nazwisko || ''}`.trim()
                : undefined,
              rola: konto.rola,
              typAkcji: 'NIEUDANE_LOGOWANIE',
              modul: 'AUTH',
              poziom: 'WARNING',
              opis: 'Próba logowania w czasie tymczasowej blokady',
              adresIP: ip,
              userAgent: userAgent,
              sukces: false,
              komunikatBledu: 'Konto tymczasowo zablokowane',
            });
            return null;
          }

          // Weryfikacja hasła
          const isValid = await bcrypt.compare(password, konto.hasloHash);

          if (!isValid) {
            // Zwiększ licznik nieudanych prób
            const nowaLiczbaProb = konto.liczbaProb + 1;
            const czyZablokowac = nowaLiczbaProb >= 5;
            
            await prisma.konto.update({
              where: { id: konto.id },
              data: {
                liczbaProb: nowaLiczbaProb,
                zablokowanyDo: czyZablokowac 
                  ? new Date(Date.now() + 15 * 60 * 1000) // 15 minut
                  : undefined,
              },
            });

            logAktywnosc({
              kontoId: konto.id,
              emailUzytkownika: konto.email,
              imieNazwisko: konto.uzytkownik 
                ? `${konto.uzytkownik.imie} ${konto.uzytkownik.nazwisko || ''}`.trim()
                : undefined,
              rola: konto.rola,
              typAkcji: 'NIEUDANE_LOGOWANIE',
              modul: 'AUTH',
              poziom: czyZablokowac ? 'SECURITY' : 'WARNING',
              opis: czyZablokowac 
                ? `Konto tymczasowo zablokowane po ${nowaLiczbaProb} nieudanych próbach`
                : `Nieudana próba logowania (próba ${nowaLiczbaProb}/5)`,
              szczegoly: JSON.stringify({ liczbaProb: nowaLiczbaProb }),
              adresIP: ip,
              userAgent: userAgent,
              sukces: false,
              komunikatBledu: 'Nieprawidłowe hasło',
            });

            return null;
          }

          // Pomyślne logowanie - resetuj licznik prób
          await prisma.konto.update({
            where: { id: konto.id },
            data: {
              liczbaProb: 0,
              zablokowanyDo: null,
              ostatnieLogowanie: new Date(),
              ostatnieIP: ip,
            },
          });

          // Loguj pomyślne logowanie - fire-and-forget (nie blokuj)
          logAktywnosc({
            kontoId: konto.id,
            emailUzytkownika: konto.email,
            imieNazwisko: konto.uzytkownik 
              ? `${konto.uzytkownik.imie} ${konto.uzytkownik.nazwisko || ''}`.trim()
              : undefined,
            rola: konto.rola,
            typAkcji: 'LOGOWANIE',
            modul: 'AUTH',
            poziom: 'INFO',
            opis: 'Pomyślne logowanie do systemu',
            adresIP: ip,
            userAgent: userAgent,
            sukces: true,
          });

          return {
            id: konto.id,
            email: konto.email,
            rola: konto.rola,
            imie: konto.uzytkownik?.imie || '',
            nazwisko: konto.uzytkownik?.nazwisko || '',
            uzytkownikId: konto.uzytkownikId || '',
          };
        } catch (error) {
          console.error('Błąd autoryzacji:', error);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.rola = (user as any).rola;
        token.imie = (user as any).imie;
        token.nazwisko = (user as any).nazwisko;
        token.uzytkownikId = (user as any).uzytkownikId;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        (session.user as any).id = token.id;
        (session.user as any).rola = token.rola;
        (session.user as any).imie = token.imie;
        (session.user as any).nazwisko = token.nazwisko;
        (session.user as any).uzytkownikId = token.uzytkownikId;
      }
      return session;
    },
  },
  session: {
    strategy: 'jwt',
    maxAge: 8 * 60 * 60, // 8 godzin
  },
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
  trustHost: true,
});

// Typy dla TypeScript
declare module 'next-auth' {
  interface User {
    id: string;
    email: string;
    rola: string;
    imie: string;
    nazwisko: string;
    uzytkownikId: string;
  }

  interface Session {
    user: {
      id: string;
      email: string;
      rola: string;
      imie: string;
      nazwisko: string;
      uzytkownikId: string;
    };
  }
}
