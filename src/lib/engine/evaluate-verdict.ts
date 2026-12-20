import type { CaseBlueprint } from '@/lib/contracts/case-blueprint.schema';
import type { BadgeCode, SessionStatus } from '@/lib/contracts/terminal-dto.schema';
import { calculateFinalScore, computeEarnedBadges } from '@/lib/engine/scoring';

export interface VerdictSessionState {
  status: SessionStatus;
  unlocked_folder_ids: readonly string[];
  revealed_hint_ids: readonly string[];
  wrong_unlock_attempts: number;
  verdict_attempts: number;
}

export interface VerdictSubmissionInput {
  suspect_id: string;
  motive_id: string;
  evidence_id: string;
}

export type EvaluateVerdictResult =
  | {
      ok: false;
      code:
        | 'SESSION_NOT_ACTIVE'
        | 'INVALID_SUSPECT'
        | 'INVALID_MOTIVE'
        | 'EVIDENCE_NOT_ELIGIBLE_OR_LOCKED';
      message: string;
    }
  | {
      ok: true;
      resolved: false;
      correct: false;
      next_status: 'active';
      matched_count: 0 | 1 | 2;
      attempts_used: number;
      attempts_remaining: number;
      is_first_attempt: boolean;
    }
  | {
      ok: true;
      resolved: true;
      correct: boolean;
      next_status: 'solved' | 'closed';
      matched_count: 0 | 1 | 2 | 3;
      attempts_used: number;
      attempts_remaining: number;
      is_first_attempt: boolean;
      final_score: number;
      earned_badges: BadgeCode[];
    };

/**
 * Avalia o veredito final exclusivamente no servidor.
 * Regra anti-oráculo: quando incorreto e ainda houver tentativas, expõe apenas
 * `matched_count` agregado (0..2), nunca qual campo individual acertou ou errou.
 */
export function evaluateVerdict(params: {
  blueprint: CaseBlueprint;
  session: VerdictSessionState;
  submission: VerdictSubmissionInput;
}): EvaluateVerdictResult {
  const { blueprint, session, submission } = params;

  if (session.status !== 'active') {
    return {
      ok: false,
      code: 'SESSION_NOT_ACTIVE',
      message: 'Esta investigação já foi encerrada.',
    };
  }

  const suspectExists = blueprint.suspects.some((s) => s.id === submission.suspect_id);
  if (!suspectExists) {
    return {
      ok: false,
      code: 'INVALID_SUSPECT',
      message: 'Suspeito selecionado inválido para este caso.',
    };
  }

  const motiveExists = blueprint.motives.some((m) => m.id === submission.motive_id);
  if (!motiveExists) {
    return {
      ok: false,
      code: 'INVALID_MOTIVE',
      message: 'Motivo selecionado inválido para este caso.',
    };
  }

  const unlockedSet = new Set(session.unlocked_folder_ids);
  const evidenceEligible = blueprint.folders.some(
    (folder) =>
      unlockedSet.has(folder.id) &&
      folder.evidences.some(
        (ev) => ev.id === submission.evidence_id && ev.is_alibi_breaker_candidate,
      ),
  );

  if (!evidenceEligible) {
    return {
      ok: false,
      code: 'EVIDENCE_NOT_ELIGIBLE_OR_LOCKED',
      message: 'A prova informada não está desbloqueada ou não é elegível como quebra de álibi.',
    };
  }

  let matched = 0;
  if (submission.suspect_id === blueprint.solution.culprit_suspect_id) {
    matched += 1;
  }
  if (submission.motive_id === blueprint.solution.motive_id) {
    matched += 1;
  }
  if (submission.evidence_id === blueprint.solution.key_evidence_id) {
    matched += 1;
  }

  const attemptsUsed = session.verdict_attempts + 1;
  const maxAttempts = blueprint.scoring.max_verdict_attempts;
  const attemptsRemaining = Math.max(0, maxAttempts - attemptsUsed);
  const isFirstAttempt = attemptsUsed === 1;
  const isCorrect = matched === 3;

  if (isCorrect) {
    const finalScore = calculateFinalScore({
      blueprint,
      status: 'solved',
      revealedHintIds: session.revealed_hint_ids,
      verdictAttempts: attemptsUsed,
    });
    const earnedBadges = computeEarnedBadges({
      status: 'solved',
      verdictAttempts: attemptsUsed,
      revealedHintIds: session.revealed_hint_ids,
      wrongUnlockAttempts: session.wrong_unlock_attempts,
    });

    return {
      ok: true,
      resolved: true,
      correct: true,
      next_status: 'solved',
      matched_count: 3,
      attempts_used: attemptsUsed,
      attempts_remaining: attemptsRemaining,
      is_first_attempt: isFirstAttempt,
      final_score: finalScore,
      earned_badges: earnedBadges,
    };
  }

  if (attemptsRemaining === 0) {
    return {
      ok: true,
      resolved: true,
      correct: false,
      next_status: 'closed',
      matched_count: matched as 0 | 1 | 2,
      attempts_used: attemptsUsed,
      attempts_remaining: 0,
      is_first_attempt: isFirstAttempt,
      final_score: 0,
      earned_badges: [],
    };
  }

  return {
    ok: true,
    resolved: false,
    correct: false,
    next_status: 'active',
    matched_count: matched as 0 | 1 | 2,
    attempts_used: attemptsUsed,
    attempts_remaining: attemptsRemaining,
    is_first_attempt: isFirstAttempt,
  };
}
