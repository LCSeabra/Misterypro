import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { sanitizeNextPath } from '@/lib/security/safe-redirect';

const PROTECTED_PAGE_PREFIXES = ['/agencia', '/terminal'];

type CookieToSet = {
  name: string;
  value: string;
  options: CookieOptions;
};

export async function middleware(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  // Valida JWT e rotaciona cookies expirados tanto em páginas quanto em chamadas /api/sessions/*
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  // Rotas de API nunca sofrem redirect HTML (retornam JSON 401 pelos próprios Route Handlers)
  if (pathname.startsWith('/api/')) {
    return response;
  }

  const isProtectedPage = PROTECTED_PAGE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (isProtectedPage && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/';
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname === '/' && user) {
    const safeNext = sanitizeNextPath(request.nextUrl.searchParams.get('next'), '/agencia');
    return NextResponse.redirect(new URL(safeNext, request.nextUrl.origin));
  }

  return response;
}

export const config = {
  matcher: [
    '/',
    '/agencia/:path*',
    '/terminal/:path*',
    '/api/cases',
    '/api/leaderboard',
    '/api/profile/:path*',
    '/api/sessions/:path*',
  ],
};
