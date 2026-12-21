import type {
  CaseSummaryDTO,
  DossierPdfResponse,
  GlobalLeaderboardResponseDTO,
  OfficialRecordSummaryDTO,
  ProfileSummaryDTO,
  ReplaySessionRequest,
  ReplaySessionResponse,
  RevealHintRequest,
  RevealHintResponse,
  StartSessionRequest,
  SubmitVerdictRequest,
  SubmitVerdictResponse,
  TerminalStateDTO,
  UnlockFolderRequest,
  UnlockFolderResponse,
  UpdateEvidenceMarkRequest,
  UpdateEvidenceMarkResponse,
  UpdateSelectedEraRequest,
  UpdateSessionNotesRequest,
  UpdateSessionNotesResponse,
} from '@/lib/contracts/terminal-dto.schema';
import { buildSessionAutopsy } from '@/lib/engine/analytics';
import { evaluateVerdict } from '@/lib/engine/evaluate-verdict';
import { evaluateHintReveal } from '@/lib/engine/hints';
import { matchesFolderUnlockAnswer } from '@/lib/engine/normalize-answer';
import { computeDetectiveRank, mergeUniqueBadges } from '@/lib/engine/scoring';
import {
  collectRequiredStoragePaths,
  projectCommunityStats,
  projectTerminalState,
} from '@/lib/engine/terminal-projector';
import {
  extractBaseAvatarTraits,
  type UpsertEraPersonaRequest,
} from '@/lib/presentation/detective-avatar';
import { ApiServiceError } from '@/lib/server/api-response';
import type {
  AuthenticatedUser,
  CaseCatalogRecord,
  InvestigationSessionRecord,
  SessionRepository,
} from '@/lib/server/session-repository';

const UNLOCK_RATE_LIMIT_MAX_FAILS = 5;
const UNLOCK_RATE_LIMIT_WINDOW_MS = 60_000;
const ASSET_SIGNED_URL_TTL_SECONDS = 3600;
const DOSSIER_PDF_TTL_SECONDS = 900;

async function loadAuthorizedSessionContext(
  repo: SessionRepository,
  user: AuthenticatedUser,
  sessionId: string,
) {
  const session = await repo.getSessionById(sessionId);
  if (!session) {
    throw new ApiServiceError(404, 'SESSION_NOT_FOUND', 'Sessão de investigação não encontrada.');
  }

  if (session.owner_user_id !== user.id) {
    throw new ApiServiceError(
      403,
      'FORBIDDEN',
      'Você não tem permissão para acessar esta sessão de investigação.',
    );
  }

  const hasAccess = await repo.hasActiveEntitlement(user, session.case_id);
  if (!hasAccess) {
    throw new ApiServiceError(
      403,
      'NO_ENTITLEMENT',
      'Seu acesso a este caso não está ativo no momento.',
    );
  }

  const [caseMeta, blueprint] = await Promise.all([
    repo.getCaseById(session.case_id),
    repo.getCaseBlueprint(session.case_id),
  ]);

  if (!caseMeta || !blueprint) {
    throw new ApiServiceError(404, 'CASE_NOT_FOUND', 'Dados do caso não encontrados no servidor.');
  }

  return { session, caseMeta, blueprint };
}

async function buildTerminalStateDto(
  repo: SessionRepository,
  caseMeta: CaseCatalogRecord,
  blueprint: Awaited<ReturnType<SessionRepository['getCaseBlueprint']>> & object,
  session: InvestigationSessionRecord,
): Promise<TerminalStateDTO> {
  const requiredPaths = collectRequiredStoragePaths(blueprint, session.unlocked_folder_ids);

  if (session.status === 'active') {
    const signedUrlMap = await repo.createSignedAssetUrls(
      requiredPaths,
      ASSET_SIGNED_URL_TTL_SECONDS,
    );

    return projectTerminalState({
      caseMeta: {
        slug: caseMeta.slug,
        code: caseMeta.code,
        title: caseMeta.title,
      },
      blueprint,
      session: {
        id: session.id,
        status: session.status,
        is_replay: session.is_replay,
        replay_count: session.replay_count,
        unlocked_folder_ids: session.unlocked_folder_ids,
        revealed_hint_ids: session.revealed_hint_ids,
        verdict_attempts: session.verdict_attempts,
        final_score: session.final_score,
        earned_badges: session.earned_badges,
        investigator_notes: session.investigator_notes,
        evidence_marks: session.evidence_marks,
      },
      signedUrlMap,
      communityStats: null,
    });
  }

  const [signedUrlMap, communityStats, sessionEvents, officialRow, caseLeaderboard] =
    await Promise.all([
      repo.createSignedAssetUrls(requiredPaths, ASSET_SIGNED_URL_TTL_SECONDS),
      repo.getCommunityStats(caseMeta.id),
      repo.listSessionEvents(session.id),
      repo.getOfficialCaseResult(caseMeta.id, session.owner_user_id),
      repo.getCaseLeaderboard(caseMeta.id, blueprint.era, session.owner_user_id, 15),
    ]);

  const projectedCommunity = projectCommunityStats(blueprint, communityStats);
  const autopsy = buildSessionAutopsy({
    blueprint,
    session: {
      status: session.status,
      started_at: session.started_at,
      completed_at: session.completed_at,
      unlocked_folder_ids: session.unlocked_folder_ids,
      revealed_hint_ids: session.revealed_hint_ids,
      evidence_marks: session.evidence_marks,
      wrong_unlock_attempts: session.wrong_unlock_attempts,
      verdict_attempts: session.verdict_attempts,
      final_score: session.final_score,
    },
    events: sessionEvents,
    avgCommunityMinutes: projectedCommunity.avg_solve_minutes,
    bucketCounts: communityStats?.score_bucket_counts,
  });

  const officialRecord: OfficialRecordSummaryDTO | null = officialRow
    ? {
        status: officialRow.status,
        final_score: officialRow.final_score,
        duration_seconds: officialRow.duration_seconds,
        verdict_attempts: officialRow.verdict_attempts,
        hints_used_count: officialRow.hints_used_count,
        earned_badges: officialRow.earned_badges,
        completed_at: officialRow.completed_at,
        rank_position: caseLeaderboard.current_user_position,
      }
    : null;

  return projectTerminalState({
    caseMeta: {
      slug: caseMeta.slug,
      code: caseMeta.code,
      title: caseMeta.title,
    },
    blueprint,
    session: {
      id: session.id,
      status: session.status,
      is_replay: session.is_replay,
      replay_count: session.replay_count,
      unlocked_folder_ids: session.unlocked_folder_ids,
      revealed_hint_ids: session.revealed_hint_ids,
      verdict_attempts: session.verdict_attempts,
      final_score: session.final_score,
      earned_badges: session.earned_badges,
      investigator_notes: session.investigator_notes,
      evidence_marks: session.evidence_marks,
    },
    signedUrlMap,
    communityStats,
    autopsy,
    officialRecord,
    caseLeaderboard,
  });
}

export async function listCasesForUser(
  repo: SessionRepository,
  user: AuthenticatedUser,
): Promise<{ profile: ProfileSummaryDTO; cases: CaseSummaryDTO[] }> {
  const [profile, visibleCases, entitledIds, sessions] = await Promise.all([
    repo.getOrCreateProfile(user),
    repo.listVisibleCases(),
    repo.listActiveEntitledCaseIds(user),
    repo.listUserSessions(user.id),
  ]);

  const entitledSet = new Set(entitledIds);
  const sessionByCaseId = new Map<string, InvestigationSessionRecord>();
  for (const s of sessions) {
    if (s.mode === 'investigator') {
      sessionByCaseId.set(s.case_id, s);
    }
  }

  const cases: CaseSummaryDTO[] = visibleCases.map((c) => {
    const existingSession = sessionByCaseId.get(c.id);
    return {
      id: c.id,
      slug: c.slug,
      code: c.code,
      era: c.era,
      title: c.title,
      subtitle: c.subtitle,
      synopsis: c.synopsis,
      difficulty: c.difficulty,
      estimated_minutes: c.estimated_minutes,
      cover_image_url: c.cover_image_url,
      status: c.status,
      season_number: c.season_number,
      has_access: entitledSet.has(c.id),
      session_id: existingSession?.id ?? null,
      session_status: existingSession?.status ?? null,
    };
  });

  return { profile, cases };
}

export async function startOrResumeSession(
  repo: SessionRepository,
  user: AuthenticatedUser,
  input: StartSessionRequest,
): Promise<{ session_id: string; status: 'active' | 'solved' | 'closed' }> {
  const caseMeta = await repo.getCaseBySlug(input.case_slug);
  if (!caseMeta || caseMeta.status !== 'published') {
    throw new ApiServiceError(404, 'CASE_NOT_FOUND', 'Caso não encontrado ou indisponível.');
  }

  const hasAccess = await repo.hasActiveEntitlement(user, caseMeta.id);
  if (!hasAccess) {
    throw new ApiServiceError(
      403,
      'NO_ENTITLEMENT',
      'Você ainda não possui acesso ativo a este caso.',
    );
  }

  const existing = await repo.getSessionByUserAndCase(user.id, caseMeta.id, 'investigator');
  if (existing) {
    return { session_id: existing.id, status: existing.status };
  }

  const blueprint = await repo.getCaseBlueprint(caseMeta.id);
  if (!blueprint) {
    throw new ApiServiceError(404, 'CASE_NOT_FOUND', 'Blueprint do caso indisponível.');
  }

  const initialFolderIds = blueprint.folders.filter((f) => f.is_initial).map((f) => f.id);
  const created = await repo.createSession({
    case_id: caseMeta.id,
    owner_user_id: user.id,
    mode: 'investigator',
    unlocked_folder_ids: initialFolderIds,
  });

  await repo.insertSessionEvent({
    session_id: created.id,
    user_id: user.id,
    event_type: 'session_started',
    is_success: true,
    payload: { initial_folder_count: initialFolderIds.length },
  });

  return { session_id: created.id, status: created.status };
}

export async function getTerminalState(
  repo: SessionRepository,
  user: AuthenticatedUser,
  sessionId: string,
): Promise<TerminalStateDTO> {
  const { session, caseMeta, blueprint } = await loadAuthorizedSessionContext(repo, user, sessionId);
  return buildTerminalStateDto(repo, caseMeta, blueprint, session);
}

export async function unlockFolder(
  repo: SessionRepository,
  user: AuthenticatedUser,
  sessionId: string,
  input: UnlockFolderRequest,
  nowMs: number = Date.now(),
): Promise<UnlockFolderResponse> {
  const { session, caseMeta, blueprint } = await loadAuthorizedSessionContext(repo, user, sessionId);

  if (session.status !== 'active') {
    throw new ApiServiceError(
      409,
      'SESSION_NOT_ACTIVE',
      'Esta investigação já foi encerrada e não aceita novos desbloqueios.',
    );
  }

  const folder = blueprint.folders.find((f) => f.id === input.folder_id);
  if (!folder) {
    throw new ApiServiceError(404, 'FOLDER_NOT_FOUND', 'Pasta não encontrada neste caso.');
  }

  if (session.unlocked_folder_ids.includes(folder.id)) {
    const state = await buildTerminalStateDto(repo, caseMeta, blueprint, session);
    return {
      unlocked: true,
      message: folder.unlock_success_message ?? 'Pasta já desbloqueada.',
      state,
    };
  }

  const windowStartIso = new Date(nowMs - UNLOCK_RATE_LIMIT_WINDOW_MS).toISOString();
  const recentFails = await repo.countRecentFailedUnlocks(session.id, windowStartIso);
  if (recentFails >= UNLOCK_RATE_LIMIT_MAX_FAILS) {
    throw new ApiServiceError(
      429,
      'RATE_LIMITED',
      'Muitas tentativas incorretas em sequência. Aguarde 1 minuto antes de tentar novamente.',
    );
  }

  const isMatch = matchesFolderUnlockAnswer(input.answer, folder.unlock_answers);

  await repo.insertSessionEvent({
    session_id: session.id,
    user_id: user.id,
    event_type: 'folder_unlock_attempt',
    is_success: isMatch,
    payload: { folder_id: folder.id },
  });

  if (!isMatch) {
    await repo.updateSession(session.id, {
      wrong_unlock_attempts: session.wrong_unlock_attempts + 1,
    });
    if (!session.is_replay) {
      await repo.recordFolderUnlockFailStat(caseMeta.id, folder.id);
    }
    const attemptsLeft = Math.max(0, UNLOCK_RATE_LIMIT_MAX_FAILS - (recentFails + 1));
    return {
      unlocked: false,
      attempts_left_in_window: attemptsLeft,
    };
  }

  const nextUnlocked = Array.from(new Set([...session.unlocked_folder_ids, folder.id]));
  const updatedSession = await repo.updateSession(session.id, {
    unlocked_folder_ids: nextUnlocked,
  });
  if (!updatedSession) {
    throw new ApiServiceError(404, 'SESSION_NOT_FOUND', 'Sessão não encontrada ao atualizar pasta.');
  }

  const state = await buildTerminalStateDto(repo, caseMeta, blueprint, updatedSession);
  return {
    unlocked: true,
    message: folder.unlock_success_message ?? 'Acesso autorizado. Pasta desbloqueada.',
    state,
  };
}

export async function revealHint(
  repo: SessionRepository,
  user: AuthenticatedUser,
  sessionId: string,
  input: RevealHintRequest,
): Promise<RevealHintResponse> {
  const { session, blueprint } = await loadAuthorizedSessionContext(repo, user, sessionId);

  const evaluation = evaluateHintReveal({
    blueprint,
    session: {
      status: session.status,
      unlocked_folder_ids: session.unlocked_folder_ids,
      revealed_hint_ids: session.revealed_hint_ids,
      verdict_attempts: session.verdict_attempts,
    },
    hintId: input.hint_id,
  });

  if (!evaluation.ok) {
    const statusMap: Record<typeof evaluation.code, number> = {
      SESSION_NOT_ACTIVE: 409,
      HINT_NOT_FOUND: 404,
      HINT_FOLDER_LOCKED: 403,
      HINT_PREREQUISITE_NOT_MET: 409,
    };
    throw new ApiServiceError(statusMap[evaluation.code], evaluation.code, evaluation.message);
  }

  if (!evaluation.already_revealed) {
    await repo.updateSession(session.id, {
      revealed_hint_ids: evaluation.next_revealed_hint_ids,
    });
    await repo.insertSessionEvent({
      session_id: session.id,
      user_id: user.id,
      event_type: 'hint_revealed',
      is_success: true,
      payload: {
        hint_id: evaluation.hint.id,
        penalty_points: evaluation.hint.penalty_points,
      },
    });
  }

  return {
    hint_id: evaluation.hint.id,
    text: evaluation.hint.text,
    penalty_points: evaluation.hint.penalty_points,
    projected_max_score: evaluation.projected_max_score,
  };
}

export async function submitVerdict(
  repo: SessionRepository,
  user: AuthenticatedUser,
  sessionId: string,
  input: SubmitVerdictRequest,
  nowMs: number = Date.now(),
): Promise<SubmitVerdictResponse> {
  const { session, caseMeta, blueprint } = await loadAuthorizedSessionContext(repo, user, sessionId);

  const evaluation = evaluateVerdict({
    blueprint,
    session: {
      status: session.status,
      unlocked_folder_ids: session.unlocked_folder_ids,
      revealed_hint_ids: session.revealed_hint_ids,
      wrong_unlock_attempts: session.wrong_unlock_attempts,
      verdict_attempts: session.verdict_attempts,
    },
    submission: input,
  });

  if (!evaluation.ok) {
    const statusMap: Record<typeof evaluation.code, number> = {
      SESSION_NOT_ACTIVE: 409,
      INVALID_SUSPECT: 400,
      INVALID_MOTIVE: 400,
      EVIDENCE_NOT_ELIGIBLE_OR_LOCKED: 400,
    };
    throw new ApiServiceError(statusMap[evaluation.code], evaluation.code, evaluation.message);
  }

  const expectedGuard = {
    status: 'active' as const,
    verdict_attempts: session.verdict_attempts,
  };

  if (!evaluation.resolved) {
    const updated = await repo.updateSession(
      session.id,
      { verdict_attempts: evaluation.attempts_used },
      expectedGuard,
    );
    if (!updated) {
      throw new ApiServiceError(
        409,
        'CONCURRENT_MODIFICATION',
        'Outro envio de veredito já foi processado simultaneamente. Recarregue o estado.',
      );
    }

    if (evaluation.is_first_attempt && !session.is_replay) {
      await repo.recordFirstVerdictStat(caseMeta.id, input.suspect_id, input.motive_id);
    }

    await repo.insertSessionEvent({
      session_id: session.id,
      user_id: user.id,
      event_type: 'verdict_submitted',
      is_success: false,
      payload: {
        attempt: evaluation.attempts_used,
        matched_count: evaluation.matched_count,
        resolved: false,
      },
    });

    return {
      resolved: false,
      correct: false,
      matched_count: evaluation.matched_count,
      attempts_used: evaluation.attempts_used,
      attempts_remaining: evaluation.attempts_remaining,
    };
  }

  const completedAtIso = new Date(nowMs).toISOString();
  const startedMs = Date.parse(session.started_at);
  const durationSeconds = Number.isFinite(startedMs)
    ? Math.max(60, Math.round((nowMs - startedMs) / 1000))
    : 60;

  const updatedResolved = await repo.updateSession(
    session.id,
    {
      status: evaluation.next_status,
      verdict_attempts: evaluation.attempts_used,
      final_score: evaluation.final_score,
      earned_badges: evaluation.earned_badges,
      final_verdict: {
        suspect_id: input.suspect_id,
        motive_id: input.motive_id,
        evidence_id: input.evidence_id,
        correct: evaluation.correct,
      },
      completed_at: completedAtIso,
    },
    expectedGuard,
  );

  if (!updatedResolved) {
    throw new ApiServiceError(
      409,
      'CONCURRENT_MODIFICATION',
      'Esta investigação já recebeu um veredito concorrente.',
    );
  }

  if (evaluation.is_first_attempt && !session.is_replay) {
    await repo.recordFirstVerdictStat(caseMeta.id, input.suspect_id, input.motive_id);
  }

  await repo.insertSessionEvent({
    session_id: session.id,
    user_id: user.id,
    event_type: 'verdict_submitted',
    is_success: evaluation.correct,
    payload: {
      attempt: evaluation.attempts_used,
      matched_count: evaluation.matched_count,
      resolved: true,
    },
  });

  // Regra Justa de Ranking: apenas a 1ª partida oficial (is_replay === false e sem registro prévio)
  // pontua na Carteira, grava em case_official_results e alimenta case_community_stats.
  if (!session.is_replay) {
    const insertedOfficial = await repo.insertOfficialCaseResultIfFirst({
      case_id: caseMeta.id,
      user_id: user.id,
      status: evaluation.next_status,
      final_score: evaluation.final_score,
      duration_seconds: durationSeconds,
      verdict_attempts: evaluation.attempts_used,
      hints_used_count: session.revealed_hint_ids.length,
      wrong_unlock_attempts: session.wrong_unlock_attempts,
      unlocked_folders_count: Math.max(1, session.unlocked_folder_ids.length),
      earned_badges: evaluation.earned_badges,
      completed_at: completedAtIso,
    });

    if (insertedOfficial) {
      await repo.recordCaseCompletionStat({
        case_id: caseMeta.id,
        is_solved: evaluation.next_status === 'solved',
        is_first_try: evaluation.is_first_attempt,
        is_no_hints: session.revealed_hint_ids.length === 0,
        duration_seconds: durationSeconds,
        final_score: evaluation.final_score,
        hints_used_count: session.revealed_hint_ids.length,
        wrong_unlocks_count: session.wrong_unlock_attempts,
        is_perfect_score: evaluation.final_score >= blueprint.scoring.base_points,
      });

      if (evaluation.next_status === 'solved') {
        const profile = await repo.getOrCreateProfile(user);
        const nextSolvedCount = profile.cases_solved_count + 1;
        const nextRank = computeDetectiveRank(nextSolvedCount);
        const nextBadges = mergeUniqueBadges(profile.badges, evaluation.earned_badges);

        await repo.updateProfileProgress(user.id, {
          cases_solved_count: nextSolvedCount,
          total_score: profile.total_score + evaluation.final_score,
          rank: nextRank,
          badges: nextBadges,
        });
      }
    }
  }

  return {
    resolved: true,
    correct: evaluation.correct,
    redirect_to: `/terminal/${caseMeta.slug}/relatorio`,
  };
}

export async function getPrintableDossierPdf(
  repo: SessionRepository,
  user: AuthenticatedUser,
  sessionId: string,
): Promise<DossierPdfResponse> {
  const { blueprint } = await loadAuthorizedSessionContext(repo, user, sessionId);
  const pdfPath = blueprint.printable_dossier_storage_path;
  if (!pdfPath) {
    throw new ApiServiceError(
      404,
      'DOSSIER_PDF_NOT_FOUND',
      'Este caso não possui dossiê imprimível disponível.',
    );
  }

  const signed = await repo.createSignedAssetUrls([pdfPath], DOSSIER_PDF_TTL_SECONDS, {
    download: true,
  });
  const downloadUrl = signed[pdfPath];
  if (!downloadUrl) {
    throw new ApiServiceError(
      500,
      'STORAGE_SIGN_FAILED',
      'Não foi possível gerar o link seguro de download do dossiê.',
    );
  }

  return {
    download_url: downloadUrl,
    expires_in_seconds: DOSSIER_PDF_TTL_SECONDS,
  };
}

export async function updateSelectedEra(
  repo: SessionRepository,
  user: AuthenticatedUser,
  input: UpdateSelectedEraRequest,
): Promise<{ profile: ProfileSummaryDTO }> {
  await repo.getOrCreateProfile(user);
  const updated = await repo.updateProfileSelectedEra(user.id, input.selected_era);
  return { profile: updated };
}

export async function upsertEraPersona(
  repo: SessionRepository,
  user: AuthenticatedUser,
  input: UpsertEraPersonaRequest,
  nowMs: number = Date.now(),
): Promise<{ profile: ProfileSummaryDTO }> {
  const existing = await repo.getOrCreateProfile(user);
  const nextPersona = {
    codename: input.codename.trim(),
    avatar: input.avatar,
    updated_at: new Date(nowMs).toISOString(),
  };

  const nextBaseAvatar = extractBaseAvatarTraits(input.avatar);
  const nextEraPersonas = {
    ...existing.era_personas,
    [input.era]: nextPersona,
  };

  const updated = await repo.upsertProfileEraPersona(user.id, {
    era: input.era,
    persona: nextPersona,
    base_avatar: nextBaseAvatar,
    era_personas: nextEraPersonas,
  });

  return { profile: updated };
}

export async function updateSessionNotes(
  repo: SessionRepository,
  user: AuthenticatedUser,
  sessionId: string,
  input: UpdateSessionNotesRequest,
): Promise<UpdateSessionNotesResponse> {
  const { session } = await loadAuthorizedSessionContext(repo, user, sessionId);
  const updated = await repo.updateSession(session.id, {
    investigator_notes: input.notes,
  });
  if (!updated) {
    throw new ApiServiceError(404, 'SESSION_NOT_FOUND', 'Sessão não encontrada ao salvar anotações.');
  }

  return {
    saved: true,
    length: input.notes.length,
  };
}

export async function updateEvidenceMark(
  repo: SessionRepository,
  user: AuthenticatedUser,
  sessionId: string,
  input: UpdateEvidenceMarkRequest,
): Promise<UpdateEvidenceMarkResponse> {
  const { session, blueprint } = await loadAuthorizedSessionContext(repo, user, sessionId);

  const unlockedSet = new Set(session.unlocked_folder_ids);
  const isEvidenceUnlocked = blueprint.folders.some(
    (folder) =>
      unlockedSet.has(folder.id) &&
      folder.evidences.some((ev) => ev.id === input.evidence_id),
  );

  if (!isEvidenceUnlocked) {
    throw new ApiServiceError(
      400,
      'EVIDENCE_NOT_UNLOCKED',
      'Evidência não encontrada ou pertencente a uma pasta ainda trancada.',
    );
  }

  const nextMarks = { ...session.evidence_marks };
  if (input.mark === null) {
    delete nextMarks[input.evidence_id];
  } else {
    nextMarks[input.evidence_id] = input.mark;
  }

  const updated = await repo.updateSession(session.id, {
    evidence_marks: nextMarks,
  });
  if (!updated) {
    throw new ApiServiceError(404, 'SESSION_NOT_FOUND', 'Sessão não encontrada ao salvar marcação.');
  }

  return {
    saved: true,
    evidence_marks: updated.evidence_marks,
  };
}

export async function startReplaySession(
  repo: SessionRepository,
  user: AuthenticatedUser,
  sessionId: string,
  input: ReplaySessionRequest,
  nowMs: number = Date.now(),
): Promise<ReplaySessionResponse> {
  const { session, caseMeta, blueprint } = await loadAuthorizedSessionContext(
    repo,
    user,
    sessionId,
  );

  if (session.status === 'active') {
    throw new ApiServiceError(
      409,
      'SESSION_STILL_ACTIVE',
      'Esta investigação ainda está em andamento. Conclua o caso antes de iniciar uma revisão em Modo Sala.',
    );
  }

  // Garante que o resultado da 1ª partida já esteja preservado caso seja sessão legada pré-migração
  if (!session.is_replay) {
    const startedMs = Date.parse(session.started_at);
    const completedMs = session.completed_at ? Date.parse(session.completed_at) : nowMs;
    const durationSec =
      Number.isFinite(startedMs) && Number.isFinite(completedMs)
        ? Math.max(60, Math.round((completedMs - startedMs) / 1000))
        : 60;

    await repo.insertOfficialCaseResultIfFirst({
      case_id: caseMeta.id,
      user_id: user.id,
      status: session.status,
      final_score: session.final_score ?? 0,
      duration_seconds: durationSec,
      verdict_attempts: Math.max(1, session.verdict_attempts),
      hints_used_count: session.revealed_hint_ids.length,
      wrong_unlock_attempts: session.wrong_unlock_attempts,
      unlocked_folders_count: Math.max(1, session.unlocked_folder_ids.length),
      earned_badges: session.earned_badges,
      completed_at: session.completed_at ?? new Date(nowMs).toISOString(),
    });
  }

  const initialFolderIds = blueprint.folders.filter((f) => f.is_initial).map((f) => f.id);
  const nextReplayCount = session.replay_count + 1;
  const nowIso = new Date(nowMs).toISOString();

  const updated = await repo.updateSession(session.id, {
    status: 'active',
    is_replay: true,
    replay_count: nextReplayCount,
    unlocked_folder_ids: initialFolderIds,
    revealed_hint_ids: [],
    evidence_marks: {},
    ...(input.clear_notes ? { investigator_notes: '' } : {}),
    wrong_unlock_attempts: 0,
    verdict_attempts: 0,
    final_score: null,
    earned_badges: [],
    final_verdict: null,
    started_at: nowIso,
    completed_at: null,
  });

  if (!updated) {
    throw new ApiServiceError(404, 'SESSION_NOT_FOUND', 'Sessão não encontrada ao reiniciar.');
  }

  await repo.insertSessionEvent({
    session_id: session.id,
    user_id: user.id,
    event_type: 'session_started',
    is_success: true,
    payload: {
      initial_folder_count: initialFolderIds.length,
      replay_count: nextReplayCount,
    },
  });

  return {
    session_id: session.id,
    is_replay: true,
    replay_count: nextReplayCount,
    redirect_to: `/terminal/${caseMeta.slug}`,
  };
}

export async function getAgencyHonorRoll(
  repo: SessionRepository,
  user: AuthenticatedUser,
): Promise<GlobalLeaderboardResponseDTO> {
  return repo.getGlobalHonorRoll(user.id, 25);
}
