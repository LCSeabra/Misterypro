import { NextResponse } from 'next/server';
import { UpdateSelectedEraRequestSchema } from '@/lib/contracts/terminal-dto.schema';
import { apiError, assertSameOrigin, handleRouteError } from '@/lib/server/api-response';
import { requireAuthenticatedUser } from '@/lib/server/auth-context';
import { updateSelectedEra } from '@/lib/server/session-service';
import { createSupabaseSessionRepository } from '@/lib/server/supabase-session-repository';

export const runtime = 'nodejs';

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireAuthenticatedUser();

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return apiError(400, 'INVALID_JSON', 'Corpo JSON inválido.');
    }

    const parsed = UpdateSelectedEraRequestSchema.parse(rawBody);
    const repo = createSupabaseSessionRepository();
    const result = await updateSelectedEra(repo, user, parsed);

    return NextResponse.json(result, {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
