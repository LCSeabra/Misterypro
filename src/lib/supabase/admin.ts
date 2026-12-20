import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { getServerEnv } from '@/lib/env';

/**
 * Cliente administrativo Supabase (SERVICE_ROLE).
 * USO EXCLUSIVO EM SERVER ROUTE HANDLERS.
 * Jamais expor este cliente ou resultados brutos de `case_blueprints` ao cliente.
 */
export function createSupabaseAdminClient() {
  const env = getServerEnv();
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
