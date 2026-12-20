import 'server-only';
import { CaseBlueprintSchema, type CaseBlueprint } from '@/lib/contracts/case-blueprint.schema';
import type {
  BadgeCode,
  CaseDifficulty,
  DetectiveRank,
  SessionStatus,
} from '@/lib/contracts/terminal-dto.schema';
import type { RawCommunityStatsRow } from '@/lib/engine/terminal-projector';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import type {
  AuthenticatedUser,
  CaseCatalogRecord,
  InvestigationSessionRecord,
  ProfileRecord,
  SessionEventType,
  SessionRepository,
} from '@/lib/server/session-repository';

const CASE_ASSETS_BUCKET = 'case-assets';

export function createSupabaseSessionRepository(): SessionRepository {
  const admin = createSupabaseAdminClient();

  /**
   * Vincula compras feitas por e-mail usando exclusivamente filtro parametrizado `.eq()`,
   * eliminando qualquer interpolação de string em filtros `.or()` do PostgREST.
   */
  async function claimPendingEmailEntitlements(user: AuthenticatedUser): Promise<void> {
    const normalizedEmail = user.email.trim().toLowerCase();
    const { error } = await admin
      .from('entitlements')
      .update({ user_id: user.id })
      .eq('buyer_email', normalizedEmail)
      .is('user_id', null);

    if (error) {
      throw error;
    }
  }

  return {
    async getOrCreateProfile(user: AuthenticatedUser): Promise<ProfileRecord> {
      const normalizedEmail = user.email.trim().toLowerCase();
      const { data: existing, error: fetchError } = await admin
        .from('profiles')
        .select('id, email, display_name, rank, cases_solved_count, total_score, badges')
        .eq('id', user.id)
        .maybeSingle();

      if (fetchError) {
        throw fetchError;
      }

      if (existing) {
        return {
          id: existing.id as string,
          email: existing.email as string,
          display_name: (existing.display_name as string | null) ?? null,
          rank: existing.rank as DetectiveRank,
          cases_solved_count: Number(existing.cases_solved_count ?? 0),
          total_score: Number(existing.total_score ?? 0),
          badges: (existing.badges as BadgeCode[] | null) ?? [],
        };
      }

      const { data: inserted, error: insertError } = await admin
        .from('profiles')
        .upsert({ id: user.id, email: normalizedEmail }, { onConflict: 'id' })
        .select('id, email, display_name, rank, cases_solved_count, total_score, badges')
        .single();

      if (insertError) {
        throw insertError;
      }

      return {
        id: inserted.id as string,
        email: inserted.email as string,
        display_name: (inserted.display_name as string | null) ?? null,
        rank: inserted.rank as DetectiveRank,
        cases_solved_count: Number(inserted.cases_solved_count ?? 0),
        total_score: Number(inserted.total_score ?? 0),
        badges: (inserted.badges as BadgeCode[] | null) ?? [],
      };
    },

    async listVisibleCases(): Promise<CaseCatalogRecord[]> {
      const { data, error } = await admin
        .from('cases')
        .select(
          'id, slug, code, title, subtitle, synopsis, difficulty, estimated_minutes, cover_image_url, status, season_number, order_index',
        )
        .in('status', ['published', 'coming_soon'])
        .order('season_number', { ascending: true })
        .order('order_index', { ascending: true });

      if (error) {
        throw error;
      }

      return (data ?? []).map((row) => ({
        id: row.id as string,
        slug: row.slug as string,
        code: row.code as string,
        title: row.title as string,
        subtitle: row.subtitle as string,
        synopsis: row.synopsis as string,
        difficulty: row.difficulty as CaseDifficulty,
        estimated_minutes: Number(row.estimated_minutes),
        cover_image_url: (row.cover_image_url as string | null) ?? null,
        status: row.status as CaseCatalogRecord['status'],
        season_number: Number(row.season_number),
        order_index: Number(row.order_index),
      }));
    },

    async listActiveEntitledCaseIds(user: AuthenticatedUser): Promise<string[]> {
      await claimPendingEmailEntitlements(user);

      const { data, error } = await admin
        .from('entitlements')
        .select('case_id')
        .eq('status', 'active')
        .eq('user_id', user.id);

      if (error) {
        throw error;
      }

      return Array.from(new Set((data ?? []).map((row) => row.case_id as string)));
    },

    async listUserSessions(userId: string): Promise<InvestigationSessionRecord[]> {
      const { data, error } = await admin
        .from('investigation_sessions')
        .select('*')
        .eq('owner_user_id', userId);

      if (error) {
        throw error;
      }

      return (data ?? []).map(mapSessionRow);
    },

    async getCaseBySlug(slug: string): Promise<CaseCatalogRecord | null> {
      const { data, error } = await admin
        .from('cases')
        .select(
          'id, slug, code, title, subtitle, synopsis, difficulty, estimated_minutes, cover_image_url, status, season_number, order_index',
        )
        .eq('slug', slug)
        .maybeSingle();

      if (error) {
        throw error;
      }
      if (!data) {
        return null;
      }

      return {
        id: data.id as string,
        slug: data.slug as string,
        code: data.code as string,
        title: data.title as string,
        subtitle: data.subtitle as string,
        synopsis: data.synopsis as string,
        difficulty: data.difficulty as CaseDifficulty,
        estimated_minutes: Number(data.estimated_minutes),
        cover_image_url: (data.cover_image_url as string | null) ?? null,
        status: data.status as CaseCatalogRecord['status'],
        season_number: Number(data.season_number),
        order_index: Number(data.order_index),
      };
    },

    async getCaseById(caseId: string): Promise<CaseCatalogRecord | null> {
      const { data, error } = await admin
        .from('cases')
        .select(
          'id, slug, code, title, subtitle, synopsis, difficulty, estimated_minutes, cover_image_url, status, season_number, order_index',
        )
        .eq('id', caseId)
        .maybeSingle();

      if (error) {
        throw error;
      }
      if (!data) {
        return null;
      }

      return {
        id: data.id as string,
        slug: data.slug as string,
        code: data.code as string,
        title: data.title as string,
        subtitle: data.subtitle as string,
        synopsis: data.synopsis as string,
        difficulty: data.difficulty as CaseDifficulty,
        estimated_minutes: Number(data.estimated_minutes),
        cover_image_url: (data.cover_image_url as string | null) ?? null,
        status: data.status as CaseCatalogRecord['status'],
        season_number: Number(data.season_number),
        order_index: Number(data.order_index),
      };
    },

    async getCaseBlueprint(caseId: string): Promise<CaseBlueprint | null> {
      const { data, error } = await admin
        .from('case_blueprints')
        .select('blueprint')
        .eq('case_id', caseId)
        .maybeSingle();

      if (error) {
        throw error;
      }
      if (!data) {
        return null;
      }

      return CaseBlueprintSchema.parse(data.blueprint);
    },

    async hasActiveEntitlement(user: AuthenticatedUser, caseId: string): Promise<boolean> {
      await claimPendingEmailEntitlements(user);

      const { data, error } = await admin
        .from('entitlements')
        .select('id')
        .eq('case_id', caseId)
        .eq('status', 'active')
        .eq('user_id', user.id)
        .limit(1);

      if (error) {
        throw error;
      }

      return (data ?? []).length > 0;
    },

    async getSessionByUserAndCase(
      userId: string,
      caseId: string,
      mode: 'investigator' | 'gm',
    ): Promise<InvestigationSessionRecord | null> {
      const { data, error } = await admin
        .from('investigation_sessions')
        .select('*')
        .eq('owner_user_id', userId)
        .eq('case_id', caseId)
        .eq('mode', mode)
        .maybeSingle();

      if (error) {
        throw error;
      }

      return data ? mapSessionRow(data) : null;
    },

    async getSessionById(sessionId: string): Promise<InvestigationSessionRecord | null> {
      const { data, error } = await admin
        .from('investigation_sessions')
        .select('*')
        .eq('id', sessionId)
        .maybeSingle();

      if (error) {
        throw error;
      }

      return data ? mapSessionRow(data) : null;
    },

    async createSession(input): Promise<InvestigationSessionRecord> {
      const { data, error } = await admin
        .from('investigation_sessions')
        .insert({
          case_id: input.case_id,
          owner_user_id: input.owner_user_id,
          mode: input.mode,
          unlocked_folder_ids: input.unlocked_folder_ids,
        })
        .select('*')
        .single();

      if (error) {
        // Recuperação idempotente se duas abas criarem a sessão no mesmo milissegundo
        if ((error as { code?: string }).code === '23505') {
          const existing = await this.getSessionByUserAndCase(
            input.owner_user_id,
            input.case_id,
            input.mode,
          );
          if (existing) {
            return existing;
          }
        }
        throw error;
      }

      return mapSessionRow(data);
    },

    async updateSession(
      sessionId,
      patch,
      expected,
    ): Promise<InvestigationSessionRecord | null> {
      let query = admin
        .from('investigation_sessions')
        .update(patch)
        .eq('id', sessionId);

      if (expected?.status !== undefined) {
        query = query.eq('status', expected.status);
      }
      if (expected?.verdict_attempts !== undefined) {
        query = query.eq('verdict_attempts', expected.verdict_attempts);
      }

      const { data, error } = await query.select('*').maybeSingle();

      if (error) {
        throw error;
      }

      return data ? mapSessionRow(data) : null;
    },

    async countRecentFailedUnlocks(sessionId: string, sinceIso: string): Promise<number> {
      const { count, error } = await admin
        .from('session_events')
        .select('id', { count: 'exact', head: true })
        .eq('session_id', sessionId)
        .eq('event_type', 'folder_unlock_attempt')
        .eq('is_success', false)
        .gte('created_at', sinceIso);

      if (error) {
        throw error;
      }

      return count ?? 0;
    },

    async insertSessionEvent(input: {
      session_id: string;
      user_id: string;
      event_type: SessionEventType;
      is_success: boolean;
      payload: Record<string, unknown>;
    }): Promise<void> {
      const { error } = await admin.from('session_events').insert(input);
      if (error) {
        throw error;
      }
    },

    async updateProfileProgress(userId, patch): Promise<void> {
      const { error } = await admin
        .from('profiles')
        .update({
          cases_solved_count: patch.cases_solved_count,
          total_score: patch.total_score,
          rank: patch.rank,
          badges: patch.badges,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId);

      if (error) {
        throw error;
      }
    },

    async getCommunityStats(caseId: string): Promise<RawCommunityStatsRow | null> {
      const { data, error } = await admin
        .from('case_community_stats')
        .select(
          'total_finished, total_solved, first_try_solves, no_hint_solves, total_solve_duration_seconds, first_attempt_suspect_counts',
        )
        .eq('case_id', caseId)
        .maybeSingle();

      if (error) {
        throw error;
      }
      if (!data) {
        return null;
      }

      return {
        total_finished: Number(data.total_finished ?? 0),
        total_solved: Number(data.total_solved ?? 0),
        first_try_solves: Number(data.first_try_solves ?? 0),
        no_hint_solves: Number(data.no_hint_solves ?? 0),
        total_solve_duration_seconds: Number(data.total_solve_duration_seconds ?? 0),
        first_attempt_suspect_counts:
          (data.first_attempt_suspect_counts as Record<string, number> | null) ?? {},
      };
    },

    async recordFirstVerdictStat(caseId: string, accusedSuspectId: string): Promise<void> {
      const { error } = await admin.rpc('record_first_verdict_stat', {
        p_case_id: caseId,
        p_accused_suspect_id: accusedSuspectId,
      });
      if (error) {
        throw error;
      }
    },

    async recordCaseCompletionStat(input): Promise<void> {
      const { error } = await admin.rpc('record_case_completion_stat', {
        p_case_id: input.case_id,
        p_is_solved: input.is_solved,
        p_is_first_try: input.is_first_try,
        p_is_no_hints: input.is_no_hints,
        p_duration_seconds: input.duration_seconds,
      });
      if (error) {
        throw error;
      }
    },

    async createSignedAssetUrls(
      storagePaths: readonly string[],
      expiresInSeconds: number,
      options?: { download?: boolean },
    ): Promise<Record<string, string>> {
      const uniquePaths = Array.from(new Set(storagePaths));
      const result: Record<string, string> = {};

      if (uniquePaths.length === 0) {
        return result;
      }

      if (options?.download) {
        for (const p of uniquePaths) {
          const { data, error } = await admin.storage
            .from(CASE_ASSETS_BUCKET)
            .createSignedUrl(p, expiresInSeconds, { download: true });

          if (error || !data?.signedUrl) {
            throw error ?? new Error(`Falha ao assinar download privado: ${p}`);
          }
          result[p] = data.signedUrl;
        }
        return result;
      }

      const { data, error } = await admin.storage
        .from(CASE_ASSETS_BUCKET)
        .createSignedUrls(uniquePaths, expiresInSeconds);

      if (error || !data) {
        throw error ?? new Error('Falha ao gerar Signed URLs em lote.');
      }

      for (const item of data) {
        if (item.error || !item.signedUrl || !item.path) {
          throw new Error(`Falha ao assinar ativo '${item.path}': ${item.error ?? 'URL vazia'}`);
        }
        result[item.path] = item.signedUrl;
      }

      return result;
    },
  };
}

function mapSessionRow(row: Record<string, unknown>): InvestigationSessionRecord {
  return {
    id: row.id as string,
    case_id: row.case_id as string,
    owner_user_id: row.owner_user_id as string,
    mode: row.mode as 'investigator' | 'gm',
    status: row.status as SessionStatus,
    unlocked_folder_ids: (row.unlocked_folder_ids as string[] | null) ?? [],
    revealed_hint_ids: (row.revealed_hint_ids as string[] | null) ?? [],
    wrong_unlock_attempts: Number(row.wrong_unlock_attempts ?? 0),
    verdict_attempts: Number(row.verdict_attempts ?? 0),
    final_score: row.final_score === null || row.final_score === undefined ? null : Number(row.final_score),
    earned_badges: (row.earned_badges as BadgeCode[] | null) ?? [],
    final_verdict: (row.final_verdict as Record<string, unknown> | null) ?? null,
    started_at: row.started_at as string,
    completed_at: (row.completed_at as string | null) ?? null,
  };
}
