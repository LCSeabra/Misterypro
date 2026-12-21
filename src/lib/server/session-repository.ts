import type { CaseBlueprint } from '@/lib/contracts/case-blueprint.schema';
import type {
  BadgeCode,
  CaseDifficulty,
  DetectiveRank,
  SessionStatus,
} from '@/lib/contracts/terminal-dto.schema';
import type { RawCommunityStatsRow } from '@/lib/engine/terminal-projector';
import type {
  BaseAvatarTraits,
  DetectivePersona,
  EraPersonasMap,
} from '@/lib/presentation/detective-avatar';
import type { CaseEra } from '@/lib/presentation/era-presets';

export interface AuthenticatedUser {
  id: string;
  email: string;
}

export interface ProfileRecord {
  id: string;
  email: string;
  display_name: string | null;
  rank: DetectiveRank;
  cases_solved_count: number;
  total_score: number;
  badges: BadgeCode[];
  selected_era: CaseEra | null;
  base_avatar: BaseAvatarTraits | null;
  era_personas: EraPersonasMap;
}

export interface CaseCatalogRecord {
  id: string;
  slug: string;
  code: string;
  era: CaseEra;
  title: string;
  subtitle: string;
  synopsis: string;
  difficulty: CaseDifficulty;
  estimated_minutes: number;
  cover_image_url: string | null;
  status: 'draft' | 'published' | 'coming_soon';
  season_number: number;
  order_index: number;
}

export interface InvestigationSessionRecord {
  id: string;
  case_id: string;
  owner_user_id: string;
  mode: 'investigator' | 'gm';
  status: SessionStatus;
  unlocked_folder_ids: string[];
  revealed_hint_ids: string[];
  investigator_notes: string;
  wrong_unlock_attempts: number;
  verdict_attempts: number;
  final_score: number | null;
  earned_badges: BadgeCode[];
  final_verdict: Record<string, unknown> | null;
  started_at: string;
  completed_at: string | null;
}

export type SessionEventType =
  | 'session_started'
  | 'folder_unlock_attempt'
  | 'hint_revealed'
  | 'verdict_submitted';

/**
 * Contrato de persistência/storage consumido pelo SessionService.
 * Permite execução em produção via Supabase Admin (`server-only`) e testes
 * determinísticos em memória via Vitest sem acoplamento de rede.
 */
export interface SessionRepository {
  getOrCreateProfile(user: AuthenticatedUser): Promise<ProfileRecord>;
  updateProfileSelectedEra(userId: string, selectedEra: CaseEra): Promise<ProfileRecord>;
  upsertProfileEraPersona(
    userId: string,
    input: {
      era: CaseEra;
      persona: DetectivePersona;
      base_avatar: BaseAvatarTraits;
      era_personas: EraPersonasMap;
    },
  ): Promise<ProfileRecord>;
  listVisibleCases(): Promise<CaseCatalogRecord[]>;
  listActiveEntitledCaseIds(user: AuthenticatedUser): Promise<string[]>;
  listUserSessions(userId: string): Promise<InvestigationSessionRecord[]>;

  getCaseBySlug(slug: string): Promise<CaseCatalogRecord | null>;
  getCaseById(caseId: string): Promise<CaseCatalogRecord | null>;
  getCaseBlueprint(caseId: string): Promise<CaseBlueprint | null>;

  hasActiveEntitlement(user: AuthenticatedUser, caseId: string): Promise<boolean>;

  getSessionByUserAndCase(
    userId: string,
    caseId: string,
    mode: 'investigator' | 'gm',
  ): Promise<InvestigationSessionRecord | null>;
  getSessionById(sessionId: string): Promise<InvestigationSessionRecord | null>;

  createSession(input: {
    case_id: string;
    owner_user_id: string;
    mode: 'investigator' | 'gm';
    unlocked_folder_ids: string[];
  }): Promise<InvestigationSessionRecord>;

  updateSession(
    sessionId: string,
    patch: Partial<{
      status: SessionStatus;
      unlocked_folder_ids: string[];
      revealed_hint_ids: string[];
      investigator_notes: string;
      wrong_unlock_attempts: number;
      verdict_attempts: number;
      final_score: number | null;
      earned_badges: BadgeCode[];
      final_verdict: Record<string, unknown> | null;
      completed_at: string | null;
    }>,
    expected?: {
      status?: SessionStatus;
      verdict_attempts?: number;
    },
  ): Promise<InvestigationSessionRecord | null>;

  countRecentFailedUnlocks(sessionId: string, sinceIso: string): Promise<number>;

  insertSessionEvent(input: {
    session_id: string;
    user_id: string;
    event_type: SessionEventType;
    is_success: boolean;
    payload: Record<string, unknown>;
  }): Promise<void>;

  updateProfileProgress(
    userId: string,
    patch: {
      cases_solved_count: number;
      total_score: number;
      rank: DetectiveRank;
      badges: BadgeCode[];
    },
  ): Promise<void>;

  getCommunityStats(caseId: string): Promise<RawCommunityStatsRow | null>;
  recordFirstVerdictStat(caseId: string, accusedSuspectId: string): Promise<void>;
  recordCaseCompletionStat(input: {
    case_id: string;
    is_solved: boolean;
    is_first_try: boolean;
    is_no_hints: boolean;
    duration_seconds: number;
  }): Promise<void>;

  createSignedAssetUrls(
    storagePaths: readonly string[],
    expiresInSeconds: number,
    options?: { download?: boolean },
  ): Promise<Record<string, string>>;
}
