import { NextResponse } from 'next/server';
import { assertSameOrigin, handleRouteError } from '@/lib/server/api-response';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
    const origin = new URL(request.url).origin;
    return NextResponse.redirect(new URL('/', origin), { status: 303 });
  } catch (err) {
    return handleRouteError(err);
  }
}
