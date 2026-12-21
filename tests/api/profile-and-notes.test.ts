import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { CaseBlueprintSchema, type CaseBlueprint } from '@/lib/contracts/case-blueprint.schema';
import { DEFAULT_BASE_AVATAR } from '@/lib/presentation/detective-avatar';
import type {
  AuthenticatedUser,
  CaseCatalogRecord,
  InvestigationSessionRecord,
  ProfileRecord,
  SessionRepository,
} from '@/lib/server/session-repository';
import {
  getTerminalState,
  listCasesForUser,
  startOrResumeSession,
  updateSelectedEra,
  updateSessionNotes,
  upsertEraPersona,
} from '@/lib/server/session-service';

function createTrackAMemoryRepo() {
  const caseId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const blueprint: CaseBlueprint = CaseBlueprintSchema.parse({
    schema_version: 1,
    slug: 'fixture-dev',
    era: 'contemporary',
    printable_dossier_storage_path: 'fixture-dev/dossie-inicial-imprimivel.pdf',
    scoring: {
      base_points: 1000,
      wrong_verdict_penalty: 150,
      min_solved_points: 100,
      max_verdict_attempts: 3,
    },
    suspects: [
      {
        id: 'susp_1',
        name: 'Suspeito Um',
        role: 'Cargo',
        avatar_storage_path: 'fixture-dev/fotos/s1.webp',
        short_bio: 'Bio 1',
      },
      {
        id: 'susp_2',
        name: 'Suspeito Dois',
        role: 'Cargo 2',
        avatar_storage_path: 'fixture-dev/fotos/s2.webp',
        short_bio: 'Bio 2',
      },
    ],
    motives: [
      { id: 'mot_1', label: 'Motivo 1' },
      { id: 'mot_2', label: 'Motivo 2' },
    ],
    folders: [
      {
        id: 'folder_01',
        code: 'PASTA 01',
        title: 'Inicial',
        is_initial: true,
        hidden_until_unlocked: false,
        lock_prompt: null,
        unlock_answers: [],
        unlock_success_message: null,
        evidences: [
          {
            id: 'ev_1',
            code: 'DOC-01',
            title: 'Documento 1',
            type: 'document',
            mime_type: 'application/pdf',
            storage_path: 'fixture-dev/pasta-01/doc-01.pdf',
            summary: 'Resumo',
            transcript: null,
            is_alibi_breaker_candidate: true,
          },
        ],
      },
    ],
    hints: [],
    solution: {
      culprit_suspect_id: 'susp_1',
      motive_id: 'mot_1',
      key_evidence_id: 'ev_1',
      debriefing_title: 'Fechamento',
      debriefing_markdown: 'Texto.',
      timeline: [{ time: '21:00', event: 'Evento.' }],
    },
    gm_layer: null,
  });

  const caseRecord: CaseCatalogRecord = {
    id: caseId,
    slug: 'fixture-dev',
    code: 'FIXTURE #000',
    era: 'contemporary',
    title: 'Caso Técnico',
    subtitle: 'Subtítulo',
    synopsis: 'Sinopse',
    difficulty: 'facil',
    estimated_minutes: 15,
    cover_image_url: null,
    status: 'published',
    season_number: 1,
    order_index: 1,
  };

  const profiles = new Map<string, ProfileRecord>();
  const sessions = new Map<string, InvestigationSessionRecord>();
  const entitledUsers = new Set<string>();

  const repo: SessionRepository = {
    async getOrCreateProfile(user) {
      const existing = profiles.get(user.id);
      if (existing) return existing;
      const created: ProfileRecord = {
        id: user.id,
        email: user.email,
        display_name: null,
        rank: 'recruta',
        cases_solved_count: 0,
        total_score: 0,
        badges: [],
        selected_era: null,
        base_avatar: null,
        era_personas: {},
      };
      profiles.set(user.id, created);
      return created;
    },
    async updateProfileSelectedEra(userId, selectedEra) {
      const current = profiles.get(userId)!;
      const updated: ProfileRecord = { ...current, selected_era: selectedEra };
      profiles.set(userId, updated);
      return updated;
    },
    async upsertProfileEraPersona(userId, input) {
      const current = profiles.get(userId)!;
      const updated: ProfileRecord = {
        ...current,
        selected_era: input.era,
        display_name: input.persona.codename,
        base_avatar: input.base_avatar,
        era_personas: input.era_personas,
      };
      profiles.set(userId, updated);
      return updated;
    },
    async listVisibleCases() {
      return [caseRecord];
    },
    async listActiveEntitledCaseIds(user) {
      return entitledUsers.has(user.id) ? [caseId] : [];
    },
    async listUserSessions(userId) {
      return Array.from(sessions.values()).filter((s) => s.owner_user_id === userId);
    },
    async getCaseBySlug(slug) {
      return slug === caseRecord.slug ? caseRecord : null;
    },
    async getCaseById(id) {
      return id === caseId ? caseRecord : null;
    },
    async getCaseBlueprint(id) {
      return id === caseId ? blueprint : null;
    },
    async hasActiveEntitlement(user, cId) {
      return cId === caseId && entitledUsers.has(user.id);
    },
    async getSessionByUserAndCase(userId, cId, mode) {
      return (
        Array.from(sessions.values()).find(
          (s) => s.owner_user_id === userId && s.case_id === cId && s.mode === mode,
        ) ?? null
      );
    },
    async getSessionById(sessionId) {
      return sessions.get(sessionId) ?? null;
    },
    async createSession(input) {
      const rec: InvestigationSessionRecord = {
        id: crypto.randomUUID(),
        case_id: input.case_id,
        owner_user_id: input.owner_user_id,
        mode: input.mode,
        status: 'active',
        is_replay: false,
        replay_count: 0,
        unlocked_folder_ids: [...input.unlocked_folder_ids],
        revealed_hint_ids: [],
        investigator_notes: '',
        evidence_marks: {},
        wrong_unlock_attempts: 0,
        verdict_attempts: 0,
        final_score: null,
        earned_badges: [],
        final_verdict: null,
        started_at: '2026-12-21T10:00:00.000Z',
        completed_at: null,
      };
      sessions.set(rec.id, rec);
      return rec;
    },
    async updateSession(sessionId, patch) {
      const current = sessions.get(sessionId);
      if (!current) return null;
      const updated = { ...current, ...patch };
      sessions.set(sessionId, updated);
      return updated;
    },
    async countRecentFailedUnlocks() {
      return 0;
    },
    async listSessionEvents() {
      return [];
    },
    async insertSessionEvent() {},
    async updateProfileProgress() {},
    async insertOfficialCaseResultIfFirst() {
      return true;
    },
    async getOfficialCaseResult() {
      return null;
    },
    async getCaseLeaderboard() {
      return { total_ranked_solvers: 0, current_user_position: null, entries: [] };
    },
    async getGlobalHonorRoll() {
      return { total_ranked_agents: 0, current_user_position: null, entries: [] };
    },
    async getCommunityStats() {
      return null;
    },
    async recordFirstVerdictStat() {},
    async recordFolderUnlockFailStat() {},
    async recordCaseCompletionStat() {},
    async createSignedAssetUrls(paths) {
      const out: Record<string, string> = {};
      for (const p of paths) {
        out[p] = `https://signed.local/${encodeURIComponent(p)}`;
      }
      return out;
    },
  };

  return { repo, entitledUsers };
}

describe('Trilha A — Preferências de Era, Personas por Era e Caderno de Anotações', () => {
  const player: AuthenticatedUser = {
    id: '44444444-4444-4444-8444-444444444444',
    email: 'investigador@agencia.test',
  };
  const stranger: AuthenticatedUser = {
    id: '55555555-5555-4555-8555-555555555555',
    email: 'estranho@agencia.test',
  };

  it('persiste selected_era, grava persona por era reaproveitando base_avatar e preserva eras anteriores', async () => {
    const { repo, entitledUsers } = createTrackAMemoryRepo();
    entitledUsers.add(player.id);

    const initial = await listCasesForUser(repo, player);
    expect(initial.profile.selected_era).toBeNull();
    expect(initial.cases[0]?.era).toBe('contemporary');

    const afterEra = await updateSelectedEra(repo, player, { selected_era: 'medieval' });
    expect(afterEra.profile.selected_era).toBe('medieval');

    const afterMedieval = await upsertEraPersona(
      repo,
      player,
      {
        era: 'medieval',
        codename: 'Inquiridor Roland',
        avatar: {
          ...DEFAULT_BASE_AVATAR,
          skin_tone: 'sand',
          hair_color: 'silver',
          outfit: 'inquisitor_cloak',
          accessory: 'brass_monocle',
        },
      },
      Date.parse('2026-12-21T11:00:00.000Z'),
    );

    expect(afterMedieval.profile.era_personas.medieval?.codename).toBe('Inquiridor Roland');
    expect(afterMedieval.profile.base_avatar?.hair_color).toBe('silver');

    // Cria 2ª persona em Anos 90–2000 sem apagar a persona medieval
    const after90s = await upsertEraPersona(
      repo,
      player,
      {
        era: 'contemporary',
        codename: 'Det. Seabra',
        avatar: {
          ...afterMedieval.profile.base_avatar!,
          outfit: 'trenchcoat_90s',
          accessory: 'aviator_glasses_90s',
        },
      },
      Date.parse('2026-12-21T11:05:00.000Z'),
    );

    expect(after90s.profile.selected_era).toBe('contemporary');
    expect(after90s.profile.era_personas.medieval?.codename).toBe('Inquiridor Roland');
    expect(after90s.profile.era_personas.contemporary?.codename).toBe('Det. Seabra');
  });

  it('salva e projeta investigator_notes apenas para o dono autenticado da sessão', async () => {
    const { repo, entitledUsers } = createTrackAMemoryRepo();
    entitledUsers.add(player.id);
    entitledUsers.add(stranger.id);

    const started = await startOrResumeSession(repo, player, { case_slug: 'fixture-dev' });

    // Outro usuário não pode sobrescrever as notas da sessão alheia
    await expect(
      updateSessionNotes(repo, stranger, started.session_id, { notes: 'Invasão' }),
    ).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });

    const noteText = '[SUSPEITOS]\nSuspeito Um mentiu sobre o horário das 22h.';
    const saved = await updateSessionNotes(repo, player, started.session_id, { notes: noteText });
    expect(saved).toEqual({ saved: true, length: noteText.length });

    const state = await getTerminalState(repo, player, started.session_id);
    expect(state.investigator_notes).toBe(noteText);
  });
});
