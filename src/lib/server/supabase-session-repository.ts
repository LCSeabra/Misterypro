import 'server-only';
import { CaseBlueprintSchema, type CaseBlueprint } from '@/lib/contracts/case-blueprint.schema';
import {
  EvidenceMarksMapSchema,
  type BadgeCode,
  type CaseDifficulty,
  type CaseLeaderboardDTO,
  type DetectiveRank,
  type EvidenceMarksMap,
  type GlobalLeaderboardResponseDTO,
  type SessionStatus,
} from '@/lib/contracts/terminal-dto.schema';
import {
  resolvePublicLeaderboardCodename,
  type SessionEventAuditRow,
} from '@/lib/engine/analytics';
import type { RawCommunityStatsRow } from '@/lib/engine/terminal-projector';
import {
  parseSafeBaseAvatar,
  parseSafeEraPersonas,
} from '@/lib/presentation/detective-avatar';
import { CaseEraSchema, type CaseEra } from '@/lib/presentation/era-presets';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import type {
  AuthenticatedUser,
  CaseCatalogRecord,
  InvestigationSessionRecord,
  OfficialResultRecord,
  ProfileRecord,
  SessionEventType,
  SessionRepository,
} from '@/lib/server/session-repository';

const CASE_ASSETS_BUCKET = 'case-assets';
const PROFILE_SELECT_COLUMNS =
  'id, email, display_name, rank, cases_solved_count, total_score, badges, selected_era, base_avatar, era_personas';
const CASE_SELECT_COLUMNS =
  'id, slug, code, era, title, subtitle, synopsis, difficulty, estimated_minutes, cover_image_url, status, season_number, order_index';

function mapProfileRow(row: Record<string, unknown>): ProfileRecord {
  const eraParsed = CaseEraSchema.safeParse(row.selected_era);
  return {
    id: row.id as string,
    email: row.email as string,
    display_name: (row.display_name as string | null) ?? null,
    rank: row.rank as DetectiveRank,
    cases_solved_count: Number(row.cases_solved_count ?? 0),
    total_score: Number(row.total_score ?? 0),
    badges: (row.badges as BadgeCode[] | null) ?? [],
    selected_era: eraParsed.success ? eraParsed.data : null,
    base_avatar: parseSafeBaseAvatar(row.base_avatar),
    era_personas: parseSafeEraPersonas(row.era_personas),
  };
}

function mapCaseRow(row: Record<string, unknown>): CaseCatalogRecord {
  const eraParsed = CaseEraSchema.safeParse(row.era);
  return {
    id: row.id as string,
    slug: row.slug as string,
    code: row.code as string,
    era: eraParsed.success ? eraParsed.data : 'contemporary',
    title: row.title as string,
    subtitle: row.subtitle as string,
    synopsis: row.synopsis as string,
    difficulty: row.difficulty as CaseDifficulty,
    estimated_minutes: Number(row.estimated_minutes),
    cover_image_url: (row.cover_image_url as string | null) ?? null,
    status: row.status as CaseCatalogRecord['status'],
    season_number: Number(row.season_number),
    order_index: Number(row.order_index),
  };
}

function parseSafeEvidenceMarks(raw: unknown): EvidenceMarksMap {
  const parsed = EvidenceMarksMapSchema.safeParse(raw);
  return parsed.success ? parsed.data : {};
}

function mapOfficialResultRow(row: Record<string, unknown>): OfficialResultRecord {
  return {
    case_id: row.case_id as string,
    user_id: row.user_id as string,
    status: row.status as 'solved' | 'closed',
    final_score: Number(row.final_score ?? 0),
    duration_seconds: Number(row.duration_seconds ?? 60),
    verdict_attempts: Number(row.verdict_attempts ?? 1),
    hints_used_count: Number(row.hints_used_count ?? 0),
    wrong_unlock_attempts: Number(row.wrong_unlock_attempts ?? 0),
    unlocked_folders_count: Number(row.unlocked_folders_count ?? 1),
    earned_badges: (row.earned_badges as BadgeCode[] | null) ?? [],
    completed_at: row.completed_at as string,
  };
}

export function createSupabaseSessionRepository(): SessionRepository {
  const admin = createSupabaseAdminClient();

  /**
   * Vincula compras feitas por e-mail usando exclusivamente filtro parametrizado `.eq()`,
   * eliminando qualquer interpolação de string em filtros PostgREST.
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
        .select(PROFILE_SELECT_COLUMNS)
        .eq('id', user.id)
        .maybeSingle();

      if (fetchError) {
        throw fetchError;
      }

      if (existing) {
        return mapProfileRow(existing as Record<string, unknown>);
      }

      const { data: inserted, error: insertError } = await admin
        .from('profiles')
        .upsert({ id: user.id, email: normalizedEmail }, { onConflict: 'id' })
        .select(PROFILE_SELECT_COLUMNS)
        .single();

      if (insertError) {
        throw insertError;
      }

      return mapProfileRow(inserted as Record<string, unknown>);
    },

    async updateProfileSelectedEra(userId: string, selectedEra: CaseEra): Promise<ProfileRecord> {
      const { data, error } = await admin
        .from('profiles')
        .update({
          selected_era: selectedEra,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId)
        .select(PROFILE_SELECT_COLUMNS)
        .single();

      if (error || !data) {
        throw error ?? new Error('Falha ao atualizar era preferida do perfil.');
      }

      return mapProfileRow(data as Record<string, unknown>);
    },

    async upsertProfileEraPersona(userId, input): Promise<ProfileRecord> {
      const { data, error } = await admin
        .from('profiles')
        .update({
          selected_era: input.era,
          display_name: input.persona.codename,
          base_avatar: input.base_avatar,
          era_personas: input.era_personas,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId)
        .select(PROFILE_SELECT_COLUMNS)
        .single();

      if (error || !data) {
        throw error ?? new Error('Falha ao salvar identidade do detetive.');
      }

      return mapProfileRow(data as Record<string, unknown>);
    },

    async listVisibleCases(): Promise<CaseCatalogRecord[]> {
      const { data, error } = await admin
        .from('cases')
        .select(CASE_SELECT_COLUMNS)
        .in('status', ['published', 'coming_soon'])
        .order('season_number', { ascending: true })
        .order('order_index', { ascending: true });

      if (error) {
        throw error;
      }

      return (data ?? []).map((row) => mapCaseRow(row as Record<string, unknown>));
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
        .select(CASE_SELECT_COLUMNS)
        .eq('slug', slug)
        .maybeSingle();

      if (error) {
        throw error;
      }
      if (!data) {
        return null;
      }

      return mapCaseRow(data as Record<string, unknown>);
    },

    async getCaseById(caseId: string): Promise<CaseCatalogRecord | null> {
      const { data, error } = await admin
        .from('cases')
        .select(CASE_SELECT_COLUMNS)
        .eq('id', caseId)
        .maybeSingle();

      if (error) {
        throw error;
      }
      if (!data) {
        return null;
      }

      return mapCaseRow(data as Record<string, unknown>);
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

    async listSessionEvents(sessionId: string): Promise<SessionEventAuditRow[]> {
      const { data, error } = await admin
        .from('session_events')
        .select('event_type, is_success, payload, created_at')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true });

      if (error) {
        throw error;
      }

      return (data ?? []).map((row) => ({
        event_type: row.event_type as SessionEventAuditRow['event_type'],
        is_success: Boolean(row.is_success),
        payload: (row.payload as Record<string, unknown> | null) ?? {},
        created_at: row.created_at as string,
      }));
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

    async insertOfficialCaseResultIfFirst(input: OfficialResultRecord): Promise<boolean> {
      const existing = await this.getOfficialCaseResult(input.case_id, input.user_id);
      if (existing) {
        return false;
      }

      const { error } = await admin.from('case_official_results').insert({
        case_id: input.case_id,
        user_id: input.user_id,
        status: input.status,
        final_score: input.final_score,
        duration_seconds: Math.max(60, input.duration_seconds),
        verdict_attempts: Math.max(1, input.verdict_attempts),
        hints_used_count: Math.max(0, input.hints_used_count),
        wrong_unlock_attempts: Math.max(0, input.wrong_unlock_attempts),
        unlocked_folders_count: Math.max(1, input.unlocked_folders_count),
        earned_badges: input.earned_badges,
        completed_at: input.completed_at,
      });

      if (error) {
        if ((error as { code?: string }).code === '23505') {
          return false;
        }
        throw error;
      }

      return true;
    },

    async getOfficialCaseResult(
      caseId: string,
      userId: string,
    ): Promise<OfficialResultRecord | null> {
      const { data, error } = await admin
        .from('case_official_results')
        .select('*')
        .eq('case_id', caseId)
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        throw error;
      }

      return data ? mapOfficialResultRow(data as Record<string, unknown>) : null;
    },

    async getCaseLeaderboard(
      caseId: string,
      era: CaseEra,
      currentUserId: string,
      limit: number = 15,
    ): Promise<CaseLeaderboardDTO> {
      // Busca todos os solucionadores oficiais ordenados (sem expor email)
      const { data: rows, error } = await admin
        .from('case_official_results')
        .select('user_id, final_score, duration_seconds, earned_badges, completed_at')
        .eq('case_id', caseId)
        .eq('status', 'solved')
        .order('final_score', { ascending: false })
        .order('duration_seconds', { ascending: true })
        .order('completed_at', { ascending: true });

      if (error) {
        throw error;
      }

      const allSolved = rows ?? [];
      const totalRankedSolvers = allSolved.length;

      let currentUserPosition: number | null = null;
      allSolved.forEach((row, idx) => {
        if ((row.user_id as string) === currentUserId) {
          currentUserPosition = idx + 1;
        }
      });

      const topSlice = allSolved.slice(0, limit);
      const userIdsToFetch = Array.from(new Set(topSlice.map((r) => r.user_id as string)));

      const profileById = new Map<
        string,
        { display_name: string | null; rank: DetectiveRank; era_personas: ReturnType<typeof parseSafeEraPersonas> }
      >();

      if (userIdsToFetch.length > 0) {
        // IMPORTANTE: Não seleciona `email` aqui para garantir zero risco de vazamento
        const { data: profilesData, error: profError } = await admin
          .from('profiles')
          .select('id, display_name, rank, era_personas')
          .in('id', userIdsToFetch);

        if (profError) {
          throw profError;
        }

        for (const p of profilesData ?? []) {
          profileById.set(p.id as string, {
            display_name: (p.display_name as string | null) ?? null,
            rank: (p.rank as DetectiveRank) ?? 'recruta',
            era_personas: parseSafeEraPersonas(p.era_personas),
          });
        }
      }

      const entries = topSlice.map((row, idx) => {
        const uid = row.user_id as string;
        const prof = profileById.get(uid);
        const eraPersona = prof?.era_personas[era];

        return {
          position: idx + 1,
          is_current_user: uid === currentUserId,
          codename: resolvePublicLeaderboardCodename({
            userId: uid,
            eraCodename: eraPersona?.codename,
            displayName: prof?.display_name,
          }),
          rank: prof?.rank ?? 'recruta',
          avatar: eraPersona?.avatar ?? null,
          final_score: Number(row.final_score ?? 0),
          duration_seconds: Number(row.duration_seconds ?? 60),
          earned_badges: (row.earned_badges as BadgeCode[] | null) ?? [],
        };
      });

      return {
        total_ranked_solvers: totalRankedSolvers,
        current_user_position: currentUserPosition,
        entries,
      };
    },

    async getGlobalHonorRoll(
      currentUserId: string,
      limit: number = 25,
    ): Promise<GlobalLeaderboardResponseDTO> {
      // IMPORTANTE: Não seleciona `email`
      const { data: rows, error } = await admin
        .from('profiles')
        .select('id, display_name, rank, cases_solved_count, total_score, badges, selected_era, era_personas, created_at')
        .gt('cases_solved_count', 0)
        .order('total_score', { ascending: false })
        .order('cases_solved_count', { ascending: false })
        .order('created_at', { ascending: true });

      if (error) {
        throw error;
      }

      const allAgents = rows ?? [];
      let currentUserPosition: number | null = null;
      allAgents.forEach((row, idx) => {
        if ((row.id as string) === currentUserId) {
          currentUserPosition = idx + 1;
        }
      });

      const entries = allAgents.slice(0, limit).map((row, idx) => {
        const uid = row.id as string;
        const eraParsed = CaseEraSchema.safeParse(row.selected_era);
        const activeEra: CaseEra = eraParsed.success ? eraParsed.data : 'contemporary';
        const personas = parseSafeEraPersonas(row.era_personas);
        const activePersona =
          personas[activeEra] ??
          personas.contemporary ??
          personas.medieval ??
          personas.antiquity;
        const badges = (row.badges as BadgeCode[] | null) ?? [];

        return {
          position: idx + 1,
          is_current_user: uid === currentUserId,
          codename: resolvePublicLeaderboardCodename({
            userId: uid,
            eraCodename: activePersona?.codename,
            displayName: (row.display_name as string | null) ?? null,
          }),
          rank: (row.rank as DetectiveRank) ?? 'recruta',
          era: activeEra,
          avatar: activePersona?.avatar ?? null,
          cases_solved_count: Number(row.cases_solved_count ?? 0),
          total_score: Number(row.total_score ?? 0),
          badges_count: badges.length,
        };
      });

      return {
        total_ranked_agents: allAgents.length,
        current_user_position: currentUserPosition,
        entries,
      };
    },

    async getCommunityStats(caseId: string): Promise<RawCommunityStatsRow | null> {
      const { data, error } = await admin
        .from('case_community_stats')
        .select(
          'total_finished, total_solved, first_try_solves, no_hint_solves, total_solve_duration_seconds, fastest_solve_seconds, total_hints_used, total_wrong_unlocks, perfect_score_solves, score_bucket_counts, first_attempt_suspect_counts, first_attempt_motive_counts, folder_wrong_attempt_counts',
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
        fastest_solve_seconds:
          data.fastest_solve_seconds === null || data.fastest_solve_seconds === undefined
            ? null
            : Number(data.fastest_solve_seconds),
        total_hints_used: Number(data.total_hints_used ?? 0),
        total_wrong_unlocks: Number(data.total_wrong_unlocks ?? 0),
        perfect_score_solves: Number(data.perfect_score_solves ?? 0),
        score_bucket_counts:
          (data.score_bucket_counts as Record<string, number> | null) ?? {},
        first_attempt_suspect_counts:
          (data.first_attempt_suspect_counts as Record<string, number> | null) ?? {},
        first_attempt_motive_counts:
          (data.first_attempt_motive_counts as Record<string, number> | null) ?? {},
        folder_wrong_attempt_counts:
          (data.folder_wrong_attempt_counts as Record<string, number> | null) ?? {},
      };
    },

    async recordFirstVerdictStat(
      caseId: string,
      accusedSuspectId: string,
      accusedMotiveId?: string,
    ): Promise<void> {
      const { error } = await admin.rpc('record_first_verdict_stat', {
        p_case_id: caseId,
        p_accused_suspect_id: accusedSuspectId,
        p_accused_motive_id: accusedMotiveId ?? null,
      });
      if (error) {
        throw error;
      }
    },

    async recordFolderUnlockFailStat(caseId: string, folderId: string): Promise<void> {
      const { error } = await admin.rpc('record_folder_unlock_fail_stat', {
        p_case_id: caseId,
        p_folder_id: folderId,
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
        p_final_score: input.final_score ?? 0,
        p_hints_used_count: input.hints_used_count ?? 0,
        p_wrong_unlocks_count: input.wrong_unlocks_count ?? 0,
        p_is_perfect_score: input.is_perfect_score ?? false,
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
    is_replay: Boolean(row.is_replay),
    replay_count: Number(row.replay_count ?? 0),
    unlocked_folder_ids: (row.unlocked_folder_ids as string[] | null) ?? [],
    revealed_hint_ids: (row.revealed_hint_ids as string[] | null) ?? [],
    investigator_notes: typeof row.investigator_notes === 'string' ? row.investigator_notes : '',
    evidence_marks: parseSafeEvidenceMarks(row.evidence_marks),
    wrong_unlock_attempts: Number(row.wrong_unlock_attempts ?? 0),
    verdict_attempts: Number(row.verdict_attempts ?? 0),
    final_score:
      row.final_score === null || row.final_score === undefined ? null : Number(row.final_score),
    earned_badges: (row.earned_badges as BadgeCode[] | null) ?? [],
    final_verdict: (row.final_verdict as Record<string, unknown> | null) ?? null,
    started_at: row.started_at as string,
    completed_at: (row.completed_at as string | null) ?? null,
  };
}
