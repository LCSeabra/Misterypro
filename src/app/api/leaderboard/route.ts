import { NextResponse } from 'next/server';
import { handleRouteError } from '@/lib/server/api-response';
import { requireAuthenticatedUser } from '@/lib/server/auth-context';
import { getAgencyHonorRoll } from '@/lib/server/session-service';
import { createSupabaseSessionRepository } from '@/lib/server/supabase-session-repository';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const user = await requireAuthenticatedUser();
    const repo = createSupabaseSessionRepository();
    const data = await getAgencyHonorRoll(repo, user);

    return NextResponse.json(data, {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
