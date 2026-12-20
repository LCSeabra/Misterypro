import 'server-only';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import type { PaymentRepository } from '@/lib/server/payment-service';

export function createSupabasePaymentRepository(): PaymentRepository {
  const admin = createSupabaseAdminClient();

  return {
    async findCaseIdBySlug(slug: string): Promise<string | null> {
      const { data, error } = await admin
        .from('cases')
        .select('id')
        .eq('slug', slug)
        .maybeSingle();

      if (error) {
        throw error;
      }
      return (data?.id as string | undefined) ?? null;
    },

    async findUserIdByEmail(normalizedEmail: string): Promise<string | null> {
      const { data, error } = await admin
        .from('profiles')
        .select('id')
        .eq('email', normalizedEmail)
        .maybeSingle();

      if (error) {
        throw error;
      }
      return (data?.id as string | undefined) ?? null;
    },

    async upsertActiveEntitlement(input): Promise<void> {
      const { error } = await admin.from('entitlements').upsert(
        {
          buyer_email: input.buyer_email,
          user_id: input.user_id,
          case_id: input.case_id,
          access_tier: input.access_tier,
          bundle_code: input.bundle_code,
          status: 'active',
          source_provider: input.source_provider,
          external_order_id: input.external_order_id,
          revoked_at: null,
        },
        { onConflict: 'source_provider,external_order_id,case_id' },
      );

      if (error) {
        throw error;
      }
    },

    async revokeEntitlement(input): Promise<void> {
      const { error } = await admin
        .from('entitlements')
        .update({
          status: 'revoked',
          revoked_at: input.revoked_at,
        })
        .eq('source_provider', input.source_provider)
        .eq('external_order_id', input.external_order_id)
        .eq('case_id', input.case_id);

      if (error) {
        throw error;
      }
    },
  };
}
