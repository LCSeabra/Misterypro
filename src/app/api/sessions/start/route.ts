import { NextResponse } from 'next/server';
import { StartSessionRequestSchema } from '@/lib/contracts/terminal-dto.schema';
import { apiError, assertSameOrigin, handleRouteError } from '@/lib/server/api-response';
import { requireAuthenticatedUser } from '@/lib/server/auth-context';
import { startOrResumeSession } from '@/lib/server/session-service';
import { createSupabaseSessionRepository } from '@/lib/server/supabase-session-repository';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireAuthenticatedUser();

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return apiError(400, 'INVALID_JSON', 'Corpo JSON inválido.');
    }

    const parsed = StartSessionRequestSchema.parse(rawBody);
    const repo = createSupabaseSessionRepository();
    const result = await startOrResumeSession(repo, user, parsed);

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return handleRouteError(err);
  }
}
