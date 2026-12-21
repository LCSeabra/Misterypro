import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ReplaySessionRequestSchema } from '@/lib/contracts/terminal-dto.schema';
import { apiError, assertSameOrigin, handleRouteError } from '@/lib/server/api-response';
import { requireAuthenticatedUser } from '@/lib/server/auth-context';
import { startReplaySession } from '@/lib/server/session-service';
import { createSupabaseSessionRepository } from '@/lib/server/supabase-session-repository';

export const runtime = 'nodejs';

const SessionIdSchema = z.string().uuid();

export async function POST(
  request: Request,
  context: { params: Promise<{ sessionId: string }> },
) {
  try {
    assertSameOrigin(request);
    const user = await requireAuthenticatedUser();
    const { sessionId } = await context.params;
    if (!SessionIdSchema.safeParse(sessionId).success) {
      return apiError(400, 'INVALID_SESSION_ID', 'Identificador de sessão inválido.');
    }

    let rawBody: unknown = {};
    try {
      rawBody = await request.json();
    } catch {
      return apiError(400, 'INVALID_JSON', 'Corpo JSON inválido.');
    }

    const parsed = ReplaySessionRequestSchema.parse(rawBody);
    const repo = createSupabaseSessionRepository();
    const result = await startReplaySession(repo, user, sessionId, parsed);

    return NextResponse.json(result, {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
