import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { CaseBlueprintSchema, type CaseBlueprint } from '@/lib/contracts/case-blueprint.schema';
import type { RawCommunityStatsRow } from '@/lib/engine/terminal-projector';
import { ApiServiceError } from '@/lib/server/api-response';
import type {
  AuthenticatedUser,
  CaseCatalogRecord,
  InvestigationSessionRecord,
  OfficialResultRecord,
  ProfileRecord,
  SessionEventType,
  SessionRepository,
} from '@/lib/server/session-repository';
import {
  getPrintableDossierPdf,
  getTerminalState,
  listCasesForUser,
  revealHint,
  startOrResumeSession,
  submitVerdict,
  unlockFolder,
} from '@/lib/server/session-service';

function createInMemoryRepository() {
  const caseId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const blueprint: CaseBlueprint = CaseBlueprintSchema.parse({
    schema_version: 1,
    slug: 'fixture-dev',
    printable_dossier_storage_path: 'fixture-dev/dossie-inicial-imprimivel.pdf',
    scoring: {
      base_points: 1000,
      wrong_verdict_penalty: 150,
      min_solved_points: 100,
      max_verdict_attempts: 3,
    },
    suspects: [
      {
        id: 'susp_alpha',
        name: 'Suspeito Alfa',
        role: 'Perfil A',
        avatar_storage_path: 'fixture-dev/fotos/alfa.webp',
        short_bio: 'Bio A',
      },
      {
        id: 'susp_beta',
        name: 'Suspeito Beta',
        role: 'Perfil B',
        avatar_storage_path: 'fixture-dev/fotos/beta.webp',
        short_bio: 'Bio B',
      },
    ],
    motives: [
      { id: 'mot_01', label: 'Motivo 1' },
      { id: 'mot_02', label: 'Motivo 2' },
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
            id: 'ev_doc_01',
            code: 'DOC-01',
            title: 'Boletim Inicial',
            type: 'document',
            mime_type: 'application/pdf',
            storage_path: 'fixture-dev/pasta-01/doc-01.pdf',
            summary: 'Resumo 1',
            transcript: null,
            is_alibi_breaker_candidate: true,
          },
        ],
      },
      {
        id: 'folder_02',
        code: 'PASTA 02',
        title: 'Arquivo Restrito',
        is_initial: false,
        hidden_until_unlocked: false,
        lock_prompt: 'Código:',
        unlock_answers: ['PLK-4E21'],
        unlock_success_message: 'Pasta 02 desbloqueada.',
        evidences: [
          {
            id: 'ev_audio_02',
            code: 'AUD-01',
            title: 'Gravação Secreta',
            type: 'audio',
            mime_type: 'audio/mpeg',
            storage_path: 'fixture-dev/pasta-02/audio-01.mp3',
            duration_seconds: 12,
            summary: 'Áudio secreto',
            transcript: 'Transcrição secreta',
            is_alibi_breaker_candidate: true,
          },
        ],
      },
    ],
    hints: [
      { id: 'hint_1', folder_id: 'folder_01', order: 1, title: 'D1', penalty_points: 50, text: 'Texto D1' },
      { id: 'hint_2', folder_id: 'folder_01', order: 2, title: 'D2', penalty_points: 100, text: 'Texto D2' },
    ],
    solution: {
      culprit_suspect_id: 'susp_alpha',
      motive_id: 'mot_01',
      key_evidence_id: 'ev_audio_02',
      debriefing_title: 'Fechamento',
      debriefing_markdown: 'Resumo final.',
      timeline: [{ time: '22:00', event: 'Evento final.' }],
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
  const entitlements: Array<{ email: string; userId: string | null; caseId: string; status: 'active' | 'revoked' }> = [];
  const sessions = new Map<string, InvestigationSessionRecord>();
  const officialResults = new Map<string, OfficialResultRecord>();
  const events: Array<{
    session_id: string;
    user_id: string;
    event_type: SessionEventType;
    is_success: boolean;
    payload: Record<string, unknown>;
    created_at: string;
  }> = [];
  const stats: RawCommunityStatsRow = {
    total_finished: 0,
    total_solved: 0,
    first_try_solves: 0,
    no_hint_solves: 0,
    total_solve_duration_seconds: 0,
    first_attempt_suspect_counts: {},
  };

  let clockMs = Date.parse('2026-12-20T12:00:00.000Z');

  const repo: SessionRepository = {
    async getOrCreateProfile(user: AuthenticatedUser) {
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
      const current = profiles.get(userId);
      if (!current) throw new Error('Profile missing');
      const updated = { ...current, selected_era: selectedEra };
      profiles.set(userId, updated);
      return updated;
    },
    async upsertProfileEraPersona(userId, input) {
      const current = profiles.get(userId);
      if (!current) throw new Error('Profile missing');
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
      return entitlements
        .filter((e) => e.status === 'active' && (e.userId === user.id || e.email === user.email))
        .map((e) => e.caseId);
    },
    async listUserSessions(userId) {
      return Array.from(sessions.values()).filter((s) => s.owner_user_id === userId);
    },
    async getCaseBySlug(slug) {
      return slug === caseRecord.slug ? caseRecord : null;
    },
    async getCaseById(id) {
      return id === caseRecord.id ? caseRecord : null;
    },
    async getCaseBlueprint(id) {
      return id === caseRecord.id ? blueprint : null;
    },
    async hasActiveEntitlement(user, cId) {
      return entitlements.some(
        (e) =>
          e.caseId === cId &&
          e.status === 'active' &&
          (e.userId === user.id || e.email === user.email),
      );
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
      const record: InvestigationSessionRecord = {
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
        started_at: new Date(clockMs).toISOString(),
        completed_at: null,
      };
      sessions.set(record.id, record);
      return record;
    },
    async updateSession(sessionId, patch, expected) {
      const current = sessions.get(sessionId);
      if (!current) return null;
      if (expected?.status !== undefined && current.status !== expected.status) {
        return null;
      }
      if (
        expected?.verdict_attempts !== undefined &&
        current.verdict_attempts !== expected.verdict_attempts
      ) {
        return null;
      }
      const updated = { ...current, ...patch };
      sessions.set(sessionId, updated);
      return updated;
    },
    async countRecentFailedUnlocks(sessionId, sinceIso) {
      const sinceMs = Date.parse(sinceIso);
      return events.filter(
        (e) =>
          e.session_id === sessionId &&
          e.event_type === 'folder_unlock_attempt' &&
          !e.is_success &&
          Date.parse(e.created_at) >= sinceMs,
      ).length;
    },
    async listSessionEvents(sessionId) {
      return events
        .filter((e) => e.session_id === sessionId)
        .map((e) => ({
          event_type: e.event_type,
          is_success: e.is_success,
          payload: e.payload,
          created_at: e.created_at,
        }));
    },
    async insertSessionEvent(input) {
      events.push({ ...input, created_at: new Date(clockMs).toISOString() });
    },
    async updateProfileProgress(userId, patch) {
      const p = profiles.get(userId);
      if (p) {
        profiles.set(userId, { ...p, ...patch });
      }
    },
    async insertOfficialCaseResultIfFirst(input) {
      const key = `${input.case_id}:${input.user_id}`;
      if (officialResults.has(key)) return false;
      officialResults.set(key, input);
      return true;
    },
    async getOfficialCaseResult(cId, userId) {
      return officialResults.get(`${cId}:${userId}`) ?? null;
    },
    async getCaseLeaderboard() {
      return { total_ranked_solvers: 0, current_user_position: null, entries: [] };
    },
    async getGlobalHonorRoll() {
      return { total_ranked_agents: 0, current_user_position: null, entries: [] };
    },
    async getCommunityStats() {
      return stats;
    },
    async recordFirstVerdictStat(_cId, suspectId, motiveId) {
      const counts = stats.first_attempt_suspect_counts ?? {};
      counts[suspectId] = (counts[suspectId] ?? 0) + 1;
      stats.first_attempt_suspect_counts = counts;
      if (motiveId) {
        const mCounts = stats.first_attempt_motive_counts ?? {};
        mCounts[motiveId] = (mCounts[motiveId] ?? 0) + 1;
        stats.first_attempt_motive_counts = mCounts;
      }
    },
    async recordFolderUnlockFailStat(_cId, folderId) {
      const fCounts = stats.folder_wrong_attempt_counts ?? {};
      fCounts[folderId] = (fCounts[folderId] ?? 0) + 1;
      stats.folder_wrong_attempt_counts = fCounts;
    },
    async recordCaseCompletionStat(input) {
      stats.total_finished += 1;
      if (input.is_solved) {
        stats.total_solved += 1;
        stats.total_solve_duration_seconds += Math.max(60, input.duration_seconds);
        if (input.is_first_try) stats.first_try_solves += 1;
        if (input.is_no_hints) stats.no_hint_solves += 1;
      }
    },
    async createSignedAssetUrls(paths, ttl, options) {
      const map: Record<string, string> = {};
      for (const p of paths) {
        map[p] = `https://signed.local/case-assets/${encodeURIComponent(p)}?ttl=${ttl}${options?.download ? '&download=1' : ''}`;
      }
      return map;
    },
  };

  return {
    repo,
    caseId,
    entitlements,
    profiles,
    events,
    advanceClockMs: (ms: number) => {
      clockMs += ms;
    },
    nowMs: () => clockMs,
  };
}

describe('Marco 3 — Fluxo Completo da API de Sessões & Anti-Spoiler', () => {
  const buyer: AuthenticatedUser = {
    id: '22222222-2222-4222-8222-222222222222',
    email: 'detetive@agencia.test',
  };
  const intruder: AuthenticatedUser = {
    id: '33333333-3333-4333-8333-333333333333',
    email: 'intruso@agencia.test',
  };

  it('bloqueia usuário sem entitlement com 403 NO_ENTITLEMENT', async () => {
    const ctx = createInMemoryRepository();

    await expect(
      startOrResumeSession(ctx.repo, buyer, { case_slug: 'fixture-dev' }),
    ).rejects.toMatchObject({ status: 403, code: 'NO_ENTITLEMENT' });

    const list = await listCasesForUser(ctx.repo, buyer);
    expect(list.cases[0]?.has_access).toBe(false);
    expect(list.profile.rank).toBe('recruta');
  });

  it('executa fluxo ponta a ponta: start -> state -> rate-limit 429 -> unlock -> hint -> veredito -> promoção', async () => {
    const ctx = createInMemoryRepository();
    // Compra registrada previamente por e-mail (user_id ainda null)
    ctx.entitlements.push({
      email: buyer.email,
      userId: null,
      caseId: ctx.caseId,
      status: 'active',
    });

    // 1. Iniciar sessão (retoma idempotentemente na 2ª chamada)
    const started = await startOrResumeSession(ctx.repo, buyer, { case_slug: 'fixture-dev' });
    const resumed = await startOrResumeSession(ctx.repo, buyer, { case_slug: 'fixture-dev' });
    expect(resumed.session_id).toBe(started.session_id);

    // Intruso tentando ler sessão alheia recebe 403
    await expect(
      getTerminalState(ctx.repo, intruder, started.session_id),
    ).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });

    // 2. Estado inicial: só Pasta 01 com Signed URL; Pasta 02 vazia e sem segredos
    const initialState = await getTerminalState(ctx.repo, buyer, started.session_id);
    expect(initialState.folders[0]?.is_unlocked).toBe(true);
    expect(initialState.folders[1]?.is_unlocked).toBe(false);
    expect(initialState.folders[1]?.evidences).toEqual([]);
    expect(JSON.stringify(initialState)).not.toContain('PLK-4E21');
    expect(JSON.stringify(initialState)).not.toContain('Gravação Secreta');

    // 3. Download seguro do Dossiê PDF inicial (TTL 900s)
    const pdf = await getPrintableDossierPdf(ctx.repo, buyer, started.session_id);
    expect(pdf.expires_in_seconds).toBe(900);
    expect(pdf.download_url).toContain('download=1');

    // 4. Rate limit anti-força-bruta: 5 falhas em 60s -> 6ª retorna 429 RATE_LIMITED
    for (let i = 1; i <= 5; i++) {
      const attempt = await unlockFolder(
        ctx.repo,
        buyer,
        started.session_id,
        { folder_id: 'folder_02', answer: `ERRADA-${i}` },
        ctx.nowMs(),
      );
      expect(attempt.unlocked).toBe(false);
      if (!attempt.unlocked) {
        expect(attempt.attempts_left_in_window).toBe(5 - i);
      }
    }

    await expect(
      unlockFolder(
        ctx.repo,
        buyer,
        started.session_id,
        { folder_id: 'folder_02', answer: 'PLK4E21' },
        ctx.nowMs(),
      ),
    ).rejects.toMatchObject({ status: 429, code: 'RATE_LIMITED' });

    // Avança 61 segundos -> janela limpa -> senha normalizada destrava Pasta 02
    ctx.advanceClockMs(61_000);
    const unlocked = await unlockFolder(
      ctx.repo,
      buyer,
      started.session_id,
      { folder_id: 'folder_02', answer: '  plk 4e21 ' },
      ctx.nowMs(),
    );
    expect(unlocked.unlocked).toBe(true);
    if (unlocked.unlocked) {
      expect(unlocked.state.folders[1]?.is_unlocked).toBe(true);
      expect(unlocked.state.folders[1]?.evidences[0]?.signed_url).toContain('audio-01.mp3');
    }

    // 5. Dicas sequenciais: pular nível 1 retorna 409; pedir nível 1 retorna texto e atualiza score projetado
    await expect(
      revealHint(ctx.repo, buyer, started.session_id, { hint_id: 'hint_2' }),
    ).rejects.toMatchObject({ status: 409, code: 'HINT_PREREQUISITE_NOT_MET' });

    const hint1 = await revealHint(ctx.repo, buyer, started.session_id, { hint_id: 'hint_1' });
    expect(hint1.text).toBe('Texto D1');
    expect(hint1.projected_max_score).toBe(950);

    // 6. Veredito: 1ª tentativa errada retorna apenas matched_count agregado (sem oráculo)
    const wrongVerdict = await submitVerdict(
      ctx.repo,
      buyer,
      started.session_id,
      { suspect_id: 'susp_beta', motive_id: 'mot_01', evidence_id: 'ev_audio_02' },
      ctx.nowMs(),
    );
    expect(wrongVerdict).toEqual({
      resolved: false,
      correct: false,
      matched_count: 2,
      attempts_used: 1,
      attempts_remaining: 2,
    });

    // 7. 2ª tentativa correta -> resolve caso, promove recruta -> investigador, grava stats
    ctx.advanceClockMs(10 * 60_000); // 10 min depois
    const rightVerdict = await submitVerdict(
      ctx.repo,
      buyer,
      started.session_id,
      { suspect_id: 'susp_alpha', motive_id: 'mot_01', evidence_id: 'ev_audio_02' },
      ctx.nowMs(),
    );
    expect(rightVerdict).toEqual({
      resolved: true,
      correct: true,
      redirect_to: '/terminal/fixture-dev/relatorio',
    });

    const finalState = await getTerminalState(ctx.repo, buyer, started.session_id);
    expect(finalState.status).toBe('solved');
    expect(finalState.resolution?.final_score).toBe(800); // 1000 - 50 (hint) - 150 (1 erro)
    expect(finalState.resolution?.community_stats.total_finished).toBe(1);
    expect(finalState.resolution?.community_stats.first_attempt_suspect_breakdown).toEqual([
      { suspect_id: 'susp_alpha', suspect_name: 'Suspeito Alfa', percent: 0 },
      { suspect_id: 'susp_beta', suspect_name: 'Suspeito Beta', percent: 100 },
    ]);

    const updatedProfile = ctx.profiles.get(buyer.id);
    expect(updatedProfile?.rank).toBe('investigador');
    expect(updatedProfile?.cases_solved_count).toBe(1);
    expect(updatedProfile?.total_score).toBe(800);

    // 8. Revogação de acesso (reembolso) bloqueia acesso imediatamente
    ctx.entitlements[0]!.status = 'revoked';
    await expect(
      getTerminalState(ctx.repo, buyer, started.session_id),
    ).rejects.toBeInstanceOf(ApiServiceError);
  });

  it('CONCORRÊNCIA: bloqueia duplo envio simultâneo de veredito (CAS) impedindo pontuação ou promoção duplicada', async () => {
    const ctx = createInMemoryRepository();
    ctx.entitlements.push({
      email: buyer.email,
      userId: buyer.id,
      caseId: ctx.caseId,
      status: 'active',
    });

    const started = await startOrResumeSession(ctx.repo, buyer, { case_slug: 'fixture-dev' });
    await unlockFolder(
      ctx.repo,
      buyer,
      started.session_id,
      { folder_id: 'folder_02', answer: 'PLK-4E21' },
      ctx.nowMs(),
    );

    // Simula duas requisições concorrentes lendo o mesmo estado antes do CAS
    const results = await Promise.allSettled([
      submitVerdict(
        ctx.repo,
        buyer,
        started.session_id,
        { suspect_id: 'susp_alpha', motive_id: 'mot_01', evidence_id: 'ev_audio_02' },
        ctx.nowMs(),
      ),
      submitVerdict(
        ctx.repo,
        buyer,
        started.session_id,
        { suspect_id: 'susp_alpha', motive_id: 'mot_01', evidence_id: 'ev_audio_02' },
        ctx.nowMs(),
      ),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toMatchObject({
      status: 409,
      code: 'CONCURRENT_MODIFICATION',
    });

    const profile = ctx.profiles.get(buyer.id);
    expect(profile?.cases_solved_count).toBe(1);
    expect(profile?.total_score).toBe(1000);

    const state = await getTerminalState(ctx.repo, buyer, started.session_id);
    expect(state.resolution?.community_stats.total_finished).toBe(1);
  });
});
