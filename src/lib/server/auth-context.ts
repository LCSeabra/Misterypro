import 'server-only';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { ApiServiceError } from '@/lib/server/api-response';
import type { AuthenticatedUser } from '@/lib/server/session-repository';

/**
 * Resolve o usuário autenticado validando o JWT junto ao Supabase Auth (`getUser()`).
 * Jamais confia apenas em `getSession()` no servidor.
 */
export async function requireAuthenticatedUser(): Promise<AuthenticatedUser> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user || !user.email) {
    throw new ApiServiceError(
      401,
      'UNAUTHORIZED',
      'Sessão expirada ou não autenticada. Faça login novamente.',
    );
  }

  return {
    id: user.id,
    email: user.email.trim().toLowerCase(),
  };
}
