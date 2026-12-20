import type { EmailOtpType } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { sanitizeNextPath } from '@/lib/security/safe-redirect';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const tokenHash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type') as EmailOtpType | null;
  const nextPath = sanitizeNextPath(url.searchParams.get('next'), '/agencia');

  const supabase = await createSupabaseServerClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(nextPath, url.origin));
    }
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    if (!error) {
      return NextResponse.redirect(new URL(nextPath, url.origin));
    }
  }

  const errorUrl = new URL('/', url.origin);
  errorUrl.searchParams.set('auth_error', 'link_invalido');
  return NextResponse.redirect(errorUrl);
}
