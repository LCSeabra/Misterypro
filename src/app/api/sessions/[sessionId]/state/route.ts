import { NextResponse } from 'next/server';
import { z } from 'zod';
import { apiError, handleRouteError } from '@/lib/server/api-response';
import { requireAuthenticatedUser } from '@/lib/server/auth-context';
import { getTerminalState } from '@/lib/server/session-service';
import { createSupabaseSessionRepository } from '@/lib/server/supabase-session-repository';

export const runtime = 'nodejs';

const SessionIdSchema = z.string().uuid();

export async function GET(
  _request: Request,
  context: { params: Promise<{ sessionId: string }> },
) {
  try {
    const user = await requireAuthenticatedUser();
    const { sessionId } = await context.params;
    if (!SessionIdSchema.safeParse(sessionId).success) {
      return apiError(400, 'INVALID_SESSION_ID', 'Identificador de sessão inválido.');
    }

    const repo = createSupabaseSessionRepository();
    const dto = await getTerminalState(repo, user, sessionId);

    return NextResponse.json(dto, {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
