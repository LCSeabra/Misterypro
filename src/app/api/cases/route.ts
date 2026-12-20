import { NextResponse } from 'next/server';
import { handleRouteError } from '@/lib/server/api-response';
import { requireAuthenticatedUser } from '@/lib/server/auth-context';
import { listCasesForUser } from '@/lib/server/session-service';
import { createSupabaseSessionRepository } from '@/lib/server/supabase-session-repository';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const user = await requireAuthenticatedUser();
    const repo = createSupabaseSessionRepository();
    const data = await listCasesForUser(repo, user);
    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    return handleRouteError(err);
  }
}
