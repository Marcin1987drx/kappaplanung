import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { nextUrl } = request;
  
  // Logowanie dla debugowania
  const allCookies = request.cookies.getAll();
  console.log('[Middleware] Path:', nextUrl.pathname);
  console.log('[Middleware] Cookies:', allCookies.map(c => c.name).join(', '));
  
  // Pobierz token z cookies
  // NextAuth v5 używa authjs.session-token (lub __Secure- dla HTTPS)
  const sessionToken = 
    request.cookies.get('__Secure-authjs.session-token')?.value ||
    request.cookies.get('authjs.session-token')?.value ||
    // Fallback dla kompatybilności wstecznej
    request.cookies.get('__Secure-next-auth.session-token')?.value ||
    request.cookies.get('next-auth.session-token')?.value;
  
  const isLoggedIn = !!sessionToken;
  console.log('[Middleware] isLoggedIn:', isLoggedIn, 'tokenLength:', sessionToken?.length || 0);
  
  // Publiczne ścieżki
  const publicPaths = ['/auth/logowanie', '/auth/rejestracja', '/auth/reset-hasla', '/auth/blad'];
  const isPublicPath = publicPaths.some(path => nextUrl.pathname === path);
  
  // API auth jest zawsze publiczne
  const isAuthApi = nextUrl.pathname.startsWith('/api/auth');
  
  if (isAuthApi) {
    return NextResponse.next();
  }
  
  // Przekierowanie zalogowanych z publicznych stron
  if (isPublicPath && isLoggedIn) {
    console.log('[Middleware] Redirecting logged-in user from public path to /');
    return NextResponse.redirect(new URL('/', nextUrl));
  }
  
  // Niezalogowani na chronione strony (w tym strona główna)
  if (!isPublicPath && !isLoggedIn && !nextUrl.pathname.startsWith('/api/public')) {
    console.log('[Middleware] Redirecting to login from:', nextUrl.pathname);
    const loginUrl = new URL('/auth/logowanie', nextUrl);
    // Ustaw callbackUrl tylko jeśli nie jest to strona główna
    if (nextUrl.pathname !== '/') {
      loginUrl.searchParams.set('callbackUrl', nextUrl.pathname);
    }
    return NextResponse.redirect(loginUrl);
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: [
    // Wszystko poza statycznymi plikami i _next
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
