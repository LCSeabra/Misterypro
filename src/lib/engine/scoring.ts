import type { CaseBlueprint } from '@/lib/contracts/case-blueprint.schema';
import type { BadgeCode, DetectiveRank } from '@/lib/contracts/terminal-dto.schema';

/**
 * Soma determinística de penalidades das dicas reveladas (deduplicadas).
 */
export function calculateHintPenaltyTotal(
  blueprint: CaseBlueprint,
  revealedHintIds: readonly string[],
): number {
  const revealedSet = new Set(revealedHintIds);
  let totalPenalty = 0;

  for (const hint of blueprint.hints) {
    if (revealedSet.has(hint.id)) {
      totalPenalty += hint.penalty_points;
    }
  }

  return totalPenalty;
}

/**
 * Pontuação máxima que o jogador ainda pode atingir caso acerte o veredito
 * na próxima tentativa (exibida no Terminal e atualizada ao revelar dicas).
 */
export function calculateProjectedMaxScore(params: {
  blueprint: CaseBlueprint;
  revealedHintIds: readonly string[];
  wrongVerdictAttemptsSoFar: number;
}): number {
  const { blueprint, revealedHintIds, wrongVerdictAttemptsSoFar } = params;
  const { base_points, wrong_verdict_penalty, min_solved_points } = blueprint.scoring;
  const hintPenalty = calculateHintPenaltyTotal(blueprint, revealedHintIds);
  const verdictPenalty = Math.max(0, wrongVerdictAttemptsSoFar) * wrong_verdict_penalty;

  return Math.max(min_solved_points, base_points - hintPenalty - verdictPenalty);
}

/**
 * Pontuação final oficial ao encerrar a sessão (`solved` ou `closed`).
 */
export function calculateFinalScore(params: {
  blueprint: CaseBlueprint;
  status: 'solved' | 'closed';
  revealedHintIds: readonly string[];
  verdictAttempts: number;
}): number {
  const { blueprint, status, revealedHintIds, verdictAttempts } = params;

  if (status === 'closed') {
    return 0;
  }

  const wrongAttemptsBeforeSolve = Math.max(0, verdictAttempts - 1);
  return calculateProjectedMaxScore({
    blueprint,
    revealedHintIds,
    wrongVerdictAttemptsSoFar: wrongAttemptsBeforeSolve,
  });
}

/**
 * Medalhas concedidas ao finalizar um caso conforme docs/CONTRACTS.md.
 */
export function computeEarnedBadges(params: {
  status: 'solved' | 'closed';
  verdictAttempts: number;
  revealedHintIds: readonly string[];
  wrongUnlockAttempts: number;
}): BadgeCode[] {
  const { status, verdictAttempts, revealedHintIds, wrongUnlockAttempts } = params;

  if (status !== 'solved') {
    return [];
  }

  const badges: BadgeCode[] = [];

  if (verdictAttempts === 1) {
    badges.push('acerto_de_primeira');
  }
  if (revealedHintIds.length === 0) {
    badges.push('sem_dicas');
  }
  if (wrongUnlockAttempts === 0) {
    badges.push('olho_clinico');
  }

  return badges;
}

/**
 * Progressão de patente da Carteira de Detetive conforme docs/CONTRACTS.md:
 * 0 -> recruta | 1..2 -> investigador | 3..5 -> detetive_senior | 6+ -> inspetor
 */
export function computeDetectiveRank(casesSolvedCount: number): DetectiveRank {
  if (casesSolvedCount >= 6) {
    return 'inspetor';
  }
  if (casesSolvedCount >= 3) {
    return 'detetive_senior';
  }
  if (casesSolvedCount >= 1) {
    return 'investigador';
  }
  return 'recruta';
}

export function mergeUniqueBadges(
  existing: readonly BadgeCode[],
  earned: readonly BadgeCode[],
): BadgeCode[] {
  return Array.from(new Set([...existing, ...earned]));
}
