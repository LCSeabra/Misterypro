import type { CaseBlueprint } from '@/lib/contracts/case-blueprint.schema';
import type {
  AutopsyTimelineStepDTO,
  EvidenceMarksMap,
  InvestigatorArchetypeCode,
  ScoreBucketKey,
  ScoreDistributionItemDTO,
  SessionAutopsyDTO,
  SessionStatus,
} from '@/lib/contracts/terminal-dto.schema';
import { calculateHintPenaltyTotal } from '@/lib/engine/scoring';
import { formatDurationClock } from '@/lib/presentation/transcript-timestamps';

export interface SessionEventAuditRow {
  event_type:
    | 'session_started'
    | 'folder_unlock_attempt'
    | 'hint_revealed'
    | 'verdict_submitted';
  is_success: boolean;
  payload: Record<string, unknown>;
  created_at: string;
}

export const SCORE_BUCKET_META: readonly { key: ScoreBucketKey; label: string }[] = [
  { key: '0', label: 'Arquivados (0 pts)' },
  { key: '100_599', label: '100 a 599 pts' },
  { key: '600_799', label: '600 a 799 pts' },
  { key: '800_999', label: '800 a 999 pts' },
  { key: '1000', label: 'Perfeito (1000 pts)' },
];

export function computeScoreBucket(status: SessionStatus, finalScore: number): ScoreBucketKey {
  if (status !== 'solved' || finalScore <= 0) return '0';
  if (finalScore >= 1000) return '1000';
  if (finalScore >= 800) return '800_999';
  if (finalScore >= 600) return '600_799';
  return '100_599';
}

export function buildScoreDistribution(
  bucketCounts: Record<string, number> | null | undefined,
  totalFinished: number,
): ScoreDistributionItemDTO[] {
  const counts = bucketCounts ?? {};
  return SCORE_BUCKET_META.map((b) => {
    const count = Math.max(0, Number(counts[b.key] ?? 0));
    const percent =
      totalFinished > 0 ? Math.round((count / totalFinished) * 1000) / 10 : 0;
    return {
      bucket: b.key,
      label: b.label,
      count,
      percent,
    };
  });
}

/**
 * Calcula o percentil estimado do jogador (`0..100`) a partir da distribuição
 * comunitária de notas (quantos % tiveram pontuação inferior + metade do próprio bucket).
 */
export function computeScorePercentile(params: {
  status: 'solved' | 'closed';
  finalScore: number;
  bucketCounts: Record<string, number> | null | undefined;
}): number {
  const { status, finalScore, bucketCounts } = params;
  if (status !== 'solved' || finalScore <= 0) {
    return 0;
  }

  const counts = bucketCounts ?? {};
  const playerBucket = computeScoreBucket(status, finalScore);

  let total = 0;
  let strictlyLower = 0;
  let sameBucket = 0;
  let passedPlayerBucket = false;

  for (const b of SCORE_BUCKET_META) {
    const c = Math.max(0, Number(counts[b.key] ?? 0));
    total += c;
    if (b.key === playerBucket) {
      sameBucket = c;
      passedPlayerBucket = true;
    } else if (!passedPlayerBucket) {
      strictlyLower += c;
    }
  }

  if (total <= 1) {
    return finalScore >= 1000 ? 99 : 85;
  }

  // Jogadores estritamente abaixo + metade dos empatados na mesma faixa (excluindo o próprio)
  const beaten = strictlyLower + Math.max(0, sameBucket - 1) * 0.5;
  const raw = Math.round((beaten / Math.max(1, total - 1)) * 100);
  return Math.min(99, Math.max(5, raw));
}

/**
 * Anonimiza o codinome público nos Rankings — NUNCA expõe e-mail nem UUID completo.
 */
export function resolvePublicLeaderboardCodename(params: {
  userId: string;
  eraCodename?: string | null;
  displayName?: string | null;
}): string {
  const candidate = (params.eraCodename ?? params.displayName ?? '').trim();
  if (candidate && !candidate.includes('@')) {
    return candidate.slice(0, 36);
  }
  const shortTag = params.userId.replace(/[^a-fA-F0-9]/g, '').slice(0, 4).toUpperCase() || '0001';
  return `Investigador #${shortTag}`;
}

export function computeInvestigatorArchetype(params: {
  status: 'solved' | 'closed';
  verdictAttempts: number;
  maxVerdictAttempts: number;
  hintsUsedCount: number;
  wrongUnlockAttempts: number;
  evidencesReviewedRatio: number;
  starredCount: number;
  unlockedAllFolders: boolean;
}): {
  code: InvestigatorArchetypeCode;
  title: string;
  description: string;
} {
  if (params.status !== 'solved') {
    return {
      code: 'inquerito_arquivado',
      title: 'Inquérito Arquivado',
      description:
        'As pistas confundiram a acusação final antes do limite de tentativas. Revise a linha do tempo para identificar a armadilha.',
    };
  }

  if (
    params.verdictAttempts === 1 &&
    params.hintsUsedCount === 0 &&
    params.wrongUnlockAttempts === 0
  ) {
    return {
      code: 'mente_cirurgica',
      title: 'Mente Cirúrgica',
      description:
        'Zero erros de senha, zero dicas solicitadas e veredito cravado de primeira. Execução forense impecável.',
    };
  }

  if (!params.unlockedAllFolders && params.verdictAttempts === 1) {
    return {
      code: 'intuicao_implacavel',
      title: 'Intuição Implacável',
      description:
        'Ligou os pontos centrais e fechou o caso de primeira mesmo sem precisar destrancar todos os arquivos secundários.',
    };
  }

  if (params.evidencesReviewedRatio >= 0.75 || params.starredCount >= 2) {
    return {
      code: 'perito_metodico',
      title: 'Perito Forense Metódico',
      description:
        'Catalogou sistematicamente as evidências no quadro antes de formalizar a acusação.',
    };
  }

  if (params.verdictAttempts >= params.maxVerdictAttempts || params.wrongUnlockAttempts >= 3) {
    return {
      code: 'detetive_resiliente',
      title: 'Detetive Resiliente',
      description:
        'Superou pistas falsas e bloqueios sob pressão máxima até isolar a contradição decisiva.',
    };
  }

  return {
    code: 'perito_metodico',
    title: 'Investigador Analítico',
    description:
      'Cruzou depoimentos, documentos e horários com consistência até quebrar o álibi do culpado.',
  };
}

export function buildSessionAutopsy(params: {
  blueprint: CaseBlueprint;
  session: {
    status: 'solved' | 'closed';
    started_at: string;
    completed_at: string | null;
    unlocked_folder_ids: readonly string[];
    revealed_hint_ids: readonly string[];
    evidence_marks: EvidenceMarksMap;
    wrong_unlock_attempts: number;
    verdict_attempts: number;
    final_score: number | null;
  };
  events: readonly SessionEventAuditRow[];
  avgCommunityMinutes: number;
  bucketCounts: Record<string, number> | null | undefined;
}): SessionAutopsyDTO {
  const { blueprint, session, events, avgCommunityMinutes, bucketCounts } = params;

  const startedMs = Date.parse(session.started_at);
  const completedMs = session.completed_at ? Date.parse(session.completed_at) : Date.now();
  const durationSeconds =
    Number.isFinite(startedMs) && Number.isFinite(completedMs)
      ? Math.max(60, Math.round((completedMs - startedMs) / 1000))
      : 60;

  const basePoints = blueprint.scoring.base_points;
  const hintPenaltyPoints = calculateHintPenaltyTotal(blueprint, session.revealed_hint_ids);
  const wrongVerdictsBeforeEnd =
    session.status === 'solved'
      ? Math.max(0, session.verdict_attempts - 1)
      : session.verdict_attempts;
  const verdictPenaltyPoints = wrongVerdictsBeforeEnd * blueprint.scoring.wrong_verdict_penalty;
  const finalScore = session.final_score ?? 0;

  const unlockedSet = new Set(session.unlocked_folder_ids);
  const foldersTotalCount = blueprint.folders.length;
  const foldersUnlockedCount = blueprint.folders.filter((f) => unlockedSet.has(f.id)).length;
  const hiddenFolders = blueprint.folders.filter((f) => f.hidden_until_unlocked);
  const hiddenFoldersDiscoveredCount = hiddenFolders.filter((f) => unlockedSet.has(f.id)).length;

  let evidencesUnlockedCount = 0;
  let evidencesReviewedCount = 0;
  let evidencesStarredCount = 0;

  for (const folder of blueprint.folders) {
    if (!unlockedSet.has(folder.id)) continue;
    for (const ev of folder.evidences) {
      evidencesUnlockedCount += 1;
      const mark = session.evidence_marks[ev.id];
      if (mark === 'reviewed' || mark === 'starred' || mark === 'ruled_out') {
        evidencesReviewedCount += 1;
      }
      if (mark === 'starred') {
        evidencesStarredCount += 1;
      }
    }
  }

  const keyEvidenceId = blueprint.solution.key_evidence_id;
  const keyEvidenceWasStarred = session.evidence_marks[keyEvidenceId] === 'starred';

  // Reconstrói passos cronológicos e métricas de cadeados
  const folderById = new Map(blueprint.folders.map((f) => [f.id, f]));
  const hintById = new Map(blueprint.hints.map((h) => [h.id, h]));

  // Filtra apenas eventos pertencentes à rodada atual (importante em sessões rejogadas em Modo Sala)
  const currentRunEvents = Number.isFinite(startedMs)
    ? events.filter((e) => {
        const ms = Date.parse(e.created_at);
        return !Number.isFinite(ms) || ms >= startedMs - 1000;
      })
    : events;

  const sortedEvents = [...currentRunEvents].sort(
    (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at),
  );

  let unlockSuccessCount = 0;
  let unlockFailCount = 0;
  const failsBeforeUnlockByFolder = new Map<string, number>();
  let unlockFirstTryCount = 0;

  const journeySteps: AutopsyTimelineStepDTO[] = [];

  for (const ev of sortedEvents) {
    const evMs = Date.parse(ev.created_at);
    const offsetSec =
      Number.isFinite(startedMs) && Number.isFinite(evMs)
        ? Math.max(0, Math.round((evMs - startedMs) / 1000))
        : 0;
    const offsetLabel = `+${formatDurationClock(offsetSec)}`;

    if (ev.event_type === 'session_started') {
      journeySteps.push({
        offset_seconds: offsetSec,
        offset_label: offsetLabel,
        kind: 'session_started',
        label: 'Dossiê aberto para investigação',
        detail: null,
      });
    } else if (ev.event_type === 'folder_unlock_attempt') {
      const folderId = String(ev.payload.folder_id ?? '');
      const folderMeta = folderById.get(folderId);
      const folderName = folderMeta ? `${folderMeta.code} (${folderMeta.title})` : 'Arquivo restrito';

      if (ev.is_success) {
        unlockSuccessCount += 1;
        const priorFails = failsBeforeUnlockByFolder.get(folderId) ?? 0;
        if (priorFails === 0) {
          unlockFirstTryCount += 1;
        }
        journeySteps.push({
          offset_seconds: offsetSec,
          offset_label: offsetLabel,
          kind: 'folder_unlocked',
          label: `${folderName} desbloqueado`,
          detail:
            priorFails === 0
              ? 'Aberto na 1ª tentativa de senha'
              : `Aberto após ${priorFails} tentativa(s) anterior(es)`,
        });
      } else {
        unlockFailCount += 1;
        failsBeforeUnlockByFolder.set(
          folderId,
          (failsBeforeUnlockByFolder.get(folderId) ?? 0) + 1,
        );
        journeySteps.push({
          offset_seconds: offsetSec,
          offset_label: offsetLabel,
          kind: 'unlock_failed',
          label: `Tentativa recusada em ${folderName}`,
          detail: null,
        });
      }
    } else if (ev.event_type === 'hint_revealed') {
      const hintId = String(ev.payload.hint_id ?? '');
      const hintMeta = hintById.get(hintId);
      const penalty = Number(ev.payload.penalty_points ?? hintMeta?.penalty_points ?? 0);
      journeySteps.push({
        offset_seconds: offsetSec,
        offset_label: offsetLabel,
        kind: 'hint_revealed',
        label: hintMeta ? `Consulta: ${hintMeta.title}` : 'Dica consultada',
        detail: penalty > 0 ? `-${penalty} pts` : null,
      });
    } else if (ev.event_type === 'verdict_submitted') {
      const attemptNum = Number(ev.payload.attempt ?? 1);
      const matchedCount = Number(ev.payload.matched_count ?? 0);
      const resolved = Boolean(ev.payload.resolved);

      if (resolved && ev.is_success) {
        journeySteps.push({
          offset_seconds: offsetSec,
          offset_label: offsetLabel,
          kind: 'verdict_resolved',
          label: `Veredito confirmado na ${attemptNum}ª tentativa`,
          detail: `3/3 elementos provados • ${finalScore} pts`,
        });
      } else if (resolved && !ev.is_success) {
        journeySteps.push({
          offset_seconds: offsetSec,
          offset_label: offsetLabel,
          kind: 'verdict_resolved',
          label: `Inquérito encerrado na ${attemptNum}ª tentativa`,
          detail: `${matchedCount}/3 elementos procediam`,
        });
      } else {
        journeySteps.push({
          offset_seconds: offsetSec,
          offset_label: offsetLabel,
          kind: 'verdict_failed',
          label: `Acusação parcial (${attemptNum}ª tentativa)`,
          detail: `${matchedCount}/3 elementos procediam`,
        });
      }
    }
  }

  if (journeySteps.length === 0) {
    journeySteps.push({
      offset_seconds: 0,
      offset_label: '+00:00',
      kind: 'session_started',
      label: 'Investigação iniciada',
      detail: null,
    });
  }

  const totalLockedFolders = blueprint.folders.filter((f) => !f.is_initial).length;
  const effectiveUnlockSuccesses =
    unlockSuccessCount > 0
      ? unlockSuccessCount
      : Math.max(0, foldersUnlockedCount - (foldersTotalCount - totalLockedFolders));
  const unlockAttemptsTotal = effectiveUnlockSuccesses + Math.max(unlockFailCount, session.wrong_unlock_attempts);
  const unlockAccuracyPercent =
    unlockAttemptsTotal > 0
      ? Math.round((effectiveUnlockSuccesses / unlockAttemptsTotal) * 1000) / 10
      : 100;

  const reviewedRatio =
    evidencesUnlockedCount > 0 ? evidencesReviewedCount / evidencesUnlockedCount : 0;

  const archetype = computeInvestigatorArchetype({
    status: session.status,
    verdictAttempts: Math.max(1, session.verdict_attempts),
    maxVerdictAttempts: blueprint.scoring.max_verdict_attempts,
    hintsUsedCount: session.revealed_hint_ids.length,
    wrongUnlockAttempts: session.wrong_unlock_attempts,
    evidencesReviewedRatio: reviewedRatio,
    starredCount: evidencesStarredCount,
    unlockedAllFolders: foldersUnlockedCount >= foldersTotalCount,
  });

  // Gera curiosidades ricas e específicas sobre a partida do jogador
  const curiosities: Array<{ title: string; detail: string }> = [];

  const keyEvObj = blueprint.folders
    .flatMap((f) => f.evidences)
    .find((e) => e.id === keyEvidenceId);
  const keyEvLabel = keyEvObj ? `${keyEvObj.code} (${keyEvObj.title})` : keyEvidenceId;

  if (keyEvidenceWasStarred) {
    curiosities.push({
      title: 'Faro para a Prova Decisiva',
      detail: `Você marcou ${keyEvLabel} como Pista-Chave ★ durante a investigação — exatamente a prova que derrubava o álibi do culpado.`,
    });
  } else if (evidencesStarredCount > 0) {
    curiosities.push({
      title: 'Pista Decisiva Discreta',
      detail: `Você destacou ${evidencesStarredCount} pista(s) com ★ no seu quadro, mas a prova fatal ${keyEvLabel} passou sem estrela até o veredito.`,
    });
  }

  const playerMinutes = Math.round((durationSeconds / 60) * 10) / 10;
  if (session.status === 'solved' && avgCommunityMinutes > 0) {
    const diffPercent = Math.round(
      ((avgCommunityMinutes - playerMinutes) / avgCommunityMinutes) * 100,
    );
    if (diffPercent >= 12) {
      curiosities.push({
        title: 'Ritmo Acima da Média',
        detail: `Sua conclusão em ${playerMinutes} min foi ${diffPercent}% mais rápida que o tempo médio da Agência (${avgCommunityMinutes} min).`,
      });
    } else if (diffPercent <= -15) {
      curiosities.push({
        title: 'Investigação Minuciosa',
        detail: `Você dedicou ${playerMinutes} min ao caso (média da Agência: ${avgCommunityMinutes} min), priorizando análise detalhada sobre pressa.`,
      });
    }
  }

  if (session.revealed_hint_ids.length === 0 && session.status === 'solved') {
    const maxHintSavings = blueprint.hints.reduce((acc, h) => acc + h.penalty_points, 0);
    if (maxHintSavings > 0) {
      curiosities.push({
        title: 'Dedução 100% Autônoma',
        detail: `Ao recusar todas as dicas disponíveis, você preservou ${maxHintSavings} pontos intactos no seu escore.`,
      });
    }
  }

  if (foldersUnlockedCount < foldersTotalCount) {
    const unopenedCount = foldersTotalCount - foldersUnlockedCount;
    curiosities.push({
      title: 'Arquivos Não Abertos',
      detail: `Ainda restou ${unopenedCount} arquivo(s) trancado(s) no dossiê que não precisou(aram) ser aberto(s) antes do encerramento.`,
    });
  } else if (totalLockedFolders > 0 && session.wrong_unlock_attempts === 0) {
    curiosities.push({
      title: 'Mestre das Senhas',
      detail: `Todos os ${totalLockedFolders} cadeado(s) do caso foram abertos sem nenhum erro de digitação ou dedução.`,
    });
  }

  if (
    session.status === 'solved' &&
    session.verdict_attempts === blueprint.scoring.max_verdict_attempts &&
    blueprint.scoring.max_verdict_attempts > 1
  ) {
    curiosities.push({
      title: 'Virada no Último Lance',
      detail: `Você solucionou o caso na última tentativa oficial permitida (${session.verdict_attempts}/${blueprint.scoring.max_verdict_attempts}).`,
    });
  }

  if (curiosities.length === 0) {
    curiosities.push({
      title: 'Cobertura Completa do Dossiê',
      detail: `Você abriu ${foldersUnlockedCount} de ${foldersTotalCount} arquivos do caso antes de registrar o desfecho oficial.`,
    });
  }

  const scorePercentile = computeScorePercentile({
    status: session.status,
    finalScore,
    bucketCounts,
  });

  return {
    duration_seconds: durationSeconds,
    base_points: basePoints,
    hint_penalty_points: hintPenaltyPoints,
    verdict_penalty_points: verdictPenaltyPoints,
    final_score: finalScore,
    score_percentile: scorePercentile,
    unlock_attempts_total: unlockAttemptsTotal,
    unlock_first_try_count: unlockFirstTryCount,
    unlock_accuracy_percent: unlockAccuracyPercent,
    folders_unlocked_count: foldersUnlockedCount,
    folders_total_count: foldersTotalCount,
    hidden_folders_discovered_count: hiddenFoldersDiscoveredCount,
    hidden_folders_total_count: hiddenFolders.length,
    evidences_unlocked_count: evidencesUnlockedCount,
    evidences_reviewed_count: evidencesReviewedCount,
    evidences_starred_count: evidencesStarredCount,
    key_evidence_was_starred: keyEvidenceWasStarred,
    archetype,
    curiosities,
    journey_steps: journeySteps,
  };
}
