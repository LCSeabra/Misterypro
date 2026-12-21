import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { CaseBlueprintSchema, type CaseBlueprint } from '@/lib/contracts/case-blueprint.schema';
import { computeScoreBucket, resolvePublicLeaderboardCodename } from '@/lib/engine/analytics';
import type { RawCommunityStatsRow } from '@/lib/engine/terminal-projector';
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
  getAgencyHonorRoll,
  getTerminalState,
  revealHint,
  startOrResumeSession,
  startReplaySession,
  submitVerdict,
  unlockFolder,
  updateEvidenceMark,
} from '@/lib/server/session-service';

function createCompetitiveMemoryRepo() {
  const caseId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  const blueprint: CaseBlueprint = CaseBlueprintSchema.parse({
    schema_version: 1,
    slug: 'fixture-dev',
    era: 'contemporary',
    printable_dossier_storage_path: 'fixture-dev/dossie.pdf',
    scoring: {
      base_points: 1000,
      wrong_verdict_penalty: 150,
      min_solved_points: 100,
      max_verdict_attempts: 3,
    },
    suspects: [
      { id: 'susp_a', name: 'Suspeito Alfa', role: 'A', avatar_storage_path: 'fixture-dev/a.webp', short_bio: 'A' },
      { id: 'susp_b', name: 'Suspeito Beta', role: 'B', avatar_storage_path: 'fixture-dev/b.webp', short_bio: 'B' },
    ],
    motives: [
      { id: 'mot_1', label: 'Motivo 1' },
      { id: 'mot_2', label: 'Motivo 2' },
    ],
    folders: [
      {
        id: 'f1',
        code: 'PASTA 01',
        title: 'Inicial',
        is_initial: true,
        hidden_until_unlocked: false,
        lock_prompt: null,
        unlock_answers: [],
        unlock_success_message: null,
        evidences: [
          {
            id: 'ev_open',
            code: 'DOC-01',
            title: 'Aberto',
            type: 'document',
            mime_type: 'application/pdf',
            storage_path: 'fixture-dev/doc1.pdf',
            summary: 'S1',
            transcript: null,
            is_alibi_breaker_candidate: false,
          },
        ],
      },
      {
        id: 'f2',
        code: 'PASTA 02',
        title: 'Trancada',
        is_initial: false,
        hidden_until_unlocked: false,
        lock_prompt: 'Código:',
        unlock_answers: ['PLK-4E21'],
        unlock_success_message: 'Liberada',
        evidences: [
          {
            id: 'ev_secret',
            code: 'AUD-01',
            title: 'Áudio Decisivo',
            type: 'audio',
            mime_type: 'audio/mpeg',
            storage_path: 'fixture-dev/aud.mp3',
            summary: 'S2',
            transcript: '[00:00] Confissão.',
            is_alibi_breaker_candidate: true,
          },
        ],
      },
    ],
    hints: [
      { id: 'h1', folder_id: 'f1', order: 1, title: 'Dica 1', penalty_points: 100, text: 'PLK-4E21' },
    ],
    solution: {
      culprit_suspect_id: 'susp_a',
      motive_id: 'mot_1',
      key_evidence_id: 'ev_secret',
      debriefing_title: 'Fechamento',
      debriefing_markdown: 'Texto.',
      timeline: [{ time: '23:00', event: 'Ato.' }],
    },
    gm_layer: null,
  });

  const caseRecord: CaseCatalogRecord = {
    id: caseId,
    slug: 'fixture-dev',
    code: 'FIXTURE #000',
    era: 'contemporary',
    title: 'Caso Técnico',
    subtitle: 'Sub',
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
    fastest_solve_seconds: null,
    total_hints_used: 0,
    total_wrong_unlocks: 0,
    perfect_score_solves: 0,
    score_bucket_counts: {},
    first_attempt_suspect_counts: {},
    first_attempt_motive_counts: {},
    folder_wrong_attempt_counts: {},
  };

  let clockMs = Date.parse('2026-12-21T16:00:00.000Z');

  const repo: SessionRepository = {
    async getOrCreateProfile(user) {
      const existing = profiles.get(user.id);
      if (existing) return existing;
      const created: ProfileRecord = {
        id: user.id,
        email: user.email,
        display_name: user.email, // Simula display_name legado com e-mail para testar sanitização!
        rank: 'recruta',
        cases_solved_count: 0,
        total_score: 0,
        badges: [],
        selected_era: 'contemporary',
        base_avatar: null,
        era_personas: {},
      };
      profiles.set(user.id, created);
      return created;
    },
    async updateProfileSelectedEra(userId, era) {
      const p = profiles.get(userId)!;
      const next = { ...p, selected_era: era };
      profiles.set(userId, next);
      return next;
    },
    async upsertProfileEraPersona(userId, input) {
      const p = profiles.get(userId)!;
      const next: ProfileRecord = {
        ...p,
        selected_era: input.era,
        display_name: input.persona.codename,
        base_avatar: input.base_avatar,
        era_personas: input.era_personas,
      };
      profiles.set(userId, next);
      return next;
    },
    async listVisibleCases() {
      return [caseRecord];
    },
    async listActiveEntitledCaseIds() {
      return [caseId];
    },
    async listUserSessions(userId) {
      return Array.from(sessions.values()).filter((s) => s.owner_user_id === userId);
    },
    async getCaseBySlug(slug) {
      return slug === 'fixture-dev' ? caseRecord : null;
    },
    async getCaseById(id) {
      return id === caseId ? caseRecord : null;
    },
    async getCaseBlueprint(id) {
      return id === caseId ? blueprint : null;
    },
    async hasActiveEntitlement() {
      return true;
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
        started_at: new Date(clockMs).toISOString(),
        completed_at: null,
      };
      sessions.set(rec.id, rec);
      return rec;
    },
    async updateSession(sessionId, patch, expected) {
      const cur = sessions.get(sessionId);
      if (!cur) return null;
      if (expected?.status && cur.status !== expected.status) return null;
      if (expected?.verdict_attempts !== undefined && cur.verdict_attempts !== expected.verdict_attempts) {
        return null;
      }
      const next = { ...cur, ...patch };
      sessions.set(sessionId, next);
      return next;
    },
    async countRecentFailedUnlocks() {
      return 0;
    },
    async listSessionEvents(sessionId) {
      return events.filter((e) => e.session_id === sessionId);
    },
    async insertSessionEvent(input) {
      events.push({ ...input, created_at: new Date(clockMs).toISOString() });
    },
    async updateProfileProgress(userId, patch) {
      const cur = profiles.get(userId)!;
      profiles.set(userId, { ...cur, ...patch });
    },
    async insertOfficialCaseResultIfFirst(input) {
      const key = `${input.case_id}:${input.user_id}`;
      if (officialResults.has(key)) return false;
      officialResults.set(key, input);
      return true;
    },
    async getOfficialCaseResult(cId, uId) {
      return officialResults.get(`${cId}:${uId}`) ?? null;
    },
    async getCaseLeaderboard(cId, era, currentUserId) {
      const solved = Array.from(officialResults.values())
        .filter((r) => r.case_id === cId && r.status === 'solved')
        .sort((a, b) => b.final_score - a.final_score || a.duration_seconds - b.duration_seconds);

      const entries = solved.map((r, idx) => {
        const p = profiles.get(r.user_id);
        return {
          position: idx + 1,
          is_current_user: r.user_id === currentUserId,
          codename: resolvePublicLeaderboardCodename({
            userId: r.user_id,
            eraCodename: p?.era_personas[era]?.codename ?? null,
            displayName: p?.display_name ?? null,
          }),
          rank: p?.rank ?? 'recruta',
          avatar: p?.era_personas[era]?.avatar ?? null,
          final_score: r.final_score,
          duration_seconds: r.duration_seconds,
          earned_badges: r.earned_badges,
        };
      });

      const myIdx = solved.findIndex((r) => r.user_id === currentUserId);
      return {
        total_ranked_solvers: solved.length,
        current_user_position: myIdx >= 0 ? myIdx + 1 : null,
        entries,
      };
    },
    async getGlobalHonorRoll(currentUserId) {
      const ranked = Array.from(profiles.values())
        .filter((p) => p.cases_solved_count > 0)
        .sort((a, b) => b.total_score - a.total_score);

      const entries = ranked.map((p, idx) => {
        const era = p.selected_era ?? 'contemporary';
        return {
          position: idx + 1,
          is_current_user: p.id === currentUserId,
          codename: resolvePublicLeaderboardCodename({
            userId: p.id,
            eraCodename: p.era_personas[era]?.codename ?? null,
            displayName: p.display_name,
          }),
          rank: p.rank,
          era,
          avatar: p.era_personas[era]?.avatar ?? null,
          cases_solved_count: p.cases_solved_count,
          total_score: p.total_score,
          badges_count: p.badges.length,
        };
      });

      const myIdx = ranked.findIndex((p) => p.id === currentUserId);
      return {
        total_ranked_agents: ranked.length,
        current_user_position: myIdx >= 0 ? myIdx + 1 : null,
        entries,
      };
    },
    async getCommunityStats() {
      return stats;
    },
    async recordFirstVerdictStat(_cId, suspectId, motiveId) {
      stats.first_attempt_suspect_counts = {
        ...stats.first_attempt_suspect_counts,
        [suspectId]: (stats.first_attempt_suspect_counts?.[suspectId] ?? 0) + 1,
      };
      if (motiveId) {
        stats.first_attempt_motive_counts = {
          ...stats.first_attempt_motive_counts,
          [motiveId]: (stats.first_attempt_motive_counts?.[motiveId] ?? 0) + 1,
        };
      }
    },
    async recordFolderUnlockFailStat(_cId, folderId) {
      stats.folder_wrong_attempt_counts = {
        ...stats.folder_wrong_attempt_counts,
        [folderId]: (stats.folder_wrong_attempt_counts?.[folderId] ?? 0) + 1,
      };
    },
    async recordCaseCompletionStat(input) {
      stats.total_finished += 1;
      if (input.is_solved) {
        stats.total_solved += 1;
        stats.total_solve_duration_seconds += input.duration_seconds;
        stats.fastest_solve_seconds =
          stats.fastest_solve_seconds === null || stats.fastest_solve_seconds === undefined
            ? input.duration_seconds
            : Math.min(stats.fastest_solve_seconds, input.duration_seconds);
      }
      const bucket = computeScoreBucket(
        input.is_solved ? 'solved' : 'closed',
        input.final_score ?? 0,
      );
      stats.score_bucket_counts = {
        ...stats.score_bucket_counts,
        [bucket]: (stats.score_bucket_counts?.[bucket] ?? 0) + 1,
      };
    },
    async createSignedAssetUrls(paths) {
      return Object.fromEntries(paths.map((p) => [p, `https://signed.local/${encodeURIComponent(p)}`]));
    },
  };

  return {
    repo,
    profiles,
    officialResults,
    stats,
    advanceSeconds: (sec: number) => {
      clockMs += sec * 1000;
    },
    nowMs: () => clockMs,
  };
}

describe('Trilha A.2 — Triagem Forense, Ranking Duplo sem E-mails e Regra Justa de Replay', () => {
  const detectiveA: AuthenticatedUser = {
    id: 'a1b20000-0000-4000-8000-000000000001',
    email: 'detetive.secreto@exemplo.com',
  };

  it('bloqueia marcação de evidência em pasta trancada (400) e permite triar após desbloqueio', async () => {
    const ctx = createCompetitiveMemoryRepo();
    const started = await startOrResumeSession(ctx.repo, detectiveA, { case_slug: 'fixture-dev' });

    // Tentar marcar evidência da Pasta 02 ainda trancada -> 400 EVIDENCE_NOT_UNLOCKED
    await expect(
      updateEvidenceMark(ctx.repo, detectiveA, started.session_id, {
        evidence_id: 'ev_secret',
        mark: 'starred',
      }),
    ).rejects.toMatchObject({ status: 400, code: 'EVIDENCE_NOT_UNLOCKED' });

    // Evidência da Pasta 01 aberta -> sucesso
    const m1 = await updateEvidenceMark(ctx.repo, detectiveA, started.session_id, {
      evidence_id: 'ev_open',
      mark: 'reviewed',
    });
    expect(m1.evidence_marks).toEqual({ ev_open: 'reviewed' });

    // Limpar marcação com null -> remove chave
    const m2 = await updateEvidenceMark(ctx.repo, detectiveA, started.session_id, {
      evidence_id: 'ev_open',
      mark: null,
    });
    expect(m2.evidence_marks).toEqual({});
  });

  it('grava 1ª resolução oficial no Ranking, anonimiza e-mails e NÃO duplica pontos nem altera recorde no Replay em Modo Sala', async () => {
    const ctx = createCompetitiveMemoryRepo();
    const started = await startOrResumeSession(ctx.repo, detectiveA, { case_slug: 'fixture-dev' });

    // Pede 1 dica (-100 pts) na 1ª partida oficial -> terminará com 900 pts em 8 minutos
    await revealHint(ctx.repo, detectiveA, started.session_id, { hint_id: 'h1' });
    await unlockFolder(
      ctx.repo,
      detectiveA,
      started.session_id,
      { folder_id: 'f2', answer: 'PLK-4E21' },
      ctx.nowMs(),
    );
    await updateEvidenceMark(ctx.repo, detectiveA, started.session_id, {
      evidence_id: 'ev_secret',
      mark: 'starred',
    });

    ctx.advanceSeconds(8 * 60);
    await submitVerdict(
      ctx.repo,
      detectiveA,
      started.session_id,
      { suspect_id: 'susp_a', motive_id: 'mot_1', evidence_id: 'ev_secret' },
      ctx.nowMs(),
    );

    // Verifica resultado oficial (900 pts) e privacidade estrita nos dois rankings
    const firstReport = await getTerminalState(ctx.repo, detectiveA, started.session_id);
    expect(firstReport.is_replay).toBe(false);
    expect(firstReport.resolution?.final_score).toBe(900);
    expect(firstReport.resolution?.autopsy?.key_evidence_was_starred).toBe(true);
    expect(firstReport.resolution?.case_leaderboard?.current_user_position).toBe(1);
    expect(JSON.stringify(firstReport.resolution?.case_leaderboard)).not.toContain(
      detectiveA.email,
    );
    expect(firstReport.resolution?.case_leaderboard?.entries[0]?.codename).toBe(
      'Investigador #A1B2',
    );

    const honorRoll = await getAgencyHonorRoll(ctx.repo, detectiveA);
    expect(honorRoll.total_ranked_agents).toBe(1);
    expect(honorRoll.current_user_position).toBe(1);
    expect(JSON.stringify(honorRoll)).not.toContain(detectiveA.email);

    // Aciona Replay em Modo Sala / Revisão
    ctx.advanceSeconds(60);
    const replayRes = await startReplaySession(
      ctx.repo,
      detectiveA,
      started.session_id,
      { clear_notes: true },
      ctx.nowMs(),
    );
    expect(replayRes).toEqual({
      session_id: started.session_id,
      is_replay: true,
      replay_count: 1,
      redirect_to: '/terminal/fixture-dev',
    });

    const activeReplayState = await getTerminalState(ctx.repo, detectiveA, started.session_id);
    expect(activeReplayState.status).toBe('active');
    expect(activeReplayState.is_replay).toBe(true);
    expect(activeReplayState.replay_count).toBe(1);
    expect(activeReplayState.folders[1]?.is_unlocked).toBe(false);
    expect(activeReplayState.resolution).toBeNull();

    // Na 2ª partida (Modo Sala), resolve SEM dicas (1000 pts da partida de revisão em 2 minutos)
    await unlockFolder(
      ctx.repo,
      detectiveA,
      started.session_id,
      { folder_id: 'f2', answer: 'PLK-4E21' },
      ctx.nowMs(),
    );
    ctx.advanceSeconds(2 * 60);
    await submitVerdict(
      ctx.repo,
      detectiveA,
      started.session_id,
      { suspect_id: 'susp_a', motive_id: 'mot_1', evidence_id: 'ev_secret' },
      ctx.nowMs(),
    );

    // Carteira, Community Stats e Recorde Oficial no Ranking DEVEM permanecer intactos em 900 pts!
    const profileAfterReplay = ctx.profiles.get(detectiveA.id)!;
    expect(profileAfterReplay.cases_solved_count).toBe(1);
    expect(profileAfterReplay.total_score).toBe(900);
    expect(ctx.stats.total_finished).toBe(1);

    const replayReport = await getTerminalState(ctx.repo, detectiveA, started.session_id);
    expect(replayReport.is_replay).toBe(true);
    expect(replayReport.resolution?.final_score).toBe(1000); // Nota desta rodada em Modo Sala
    expect(replayReport.resolution?.official_record?.final_score).toBe(900); // Recorde Oficial preservado!
    expect(replayReport.resolution?.case_leaderboard?.entries[0]?.final_score).toBe(900);
  });
});
