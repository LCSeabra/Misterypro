import type { CaseBlueprint, CaseHint } from '@/lib/contracts/case-blueprint.schema';
import type { SessionStatus } from '@/lib/contracts/terminal-dto.schema';
import { calculateProjectedMaxScore } from '@/lib/engine/scoring';

export interface HintRevealSessionState {
  status: SessionStatus;
  unlocked_folder_ids: readonly string[];
  revealed_hint_ids: readonly string[];
  verdict_attempts: number;
}

export type HintRevealResult =
  | {
      ok: true;
      already_revealed: boolean;
      hint: CaseHint;
      next_revealed_hint_ids: string[];
      projected_max_score: number;
    }
  | {
      ok: false;
      code:
        | 'SESSION_NOT_ACTIVE'
        | 'HINT_NOT_FOUND'
        | 'HINT_FOLDER_LOCKED'
        | 'HINT_PREREQUISITE_NOT_MET';
      message: string;
    };

/**
 * Verifica se uma dica pode ser revelada respeitando:
 * 1. Pasta da dica já desbloqueada na sessão.
 * 2. Ordem sequencial dentro da mesma pasta (ex.: order 2 exige order 1 revelada).
 */
export function canRevealHint(params: {
  blueprint: CaseBlueprint;
  hint: CaseHint;
  unlockedFolderIds: ReadonlySet<string>;
  revealedHintIds: ReadonlySet<string>;
}): boolean {
  const { blueprint, hint, unlockedFolderIds, revealedHintIds } = params;

  if (!unlockedFolderIds.has(hint.folder_id)) {
    return false;
  }

  if (revealedHintIds.has(hint.id)) {
    return false;
  }

  const priorHints = blueprint.hints.filter(
    (other) => other.folder_id === hint.folder_id && other.order < hint.order,
  );

  return priorHints.every((other) => revealedHintIds.has(other.id));
}

/**
 * Avalia pedido de revelação de dica no servidor de forma pura e idempotente.
 */
export function evaluateHintReveal(params: {
  blueprint: CaseBlueprint;
  session: HintRevealSessionState;
  hintId: string;
}): HintRevealResult {
  const { blueprint, session, hintId } = params;

  if (session.status !== 'active') {
    return {
      ok: false,
      code: 'SESSION_NOT_ACTIVE',
      message: 'Esta investigação já foi encerrada e não permite revelar novas dicas.',
    };
  }

  const hint = blueprint.hints.find((item) => item.id === hintId);
  if (!hint) {
    return {
      ok: false,
      code: 'HINT_NOT_FOUND',
      message: 'Dica não encontrada para este caso.',
    };
  }

  const unlockedSet = new Set(session.unlocked_folder_ids);
  if (!unlockedSet.has(hint.folder_id)) {
    return {
      ok: false,
      code: 'HINT_FOLDER_LOCKED',
      message: 'Esta dica pertence a uma pasta ainda trancada.',
    };
  }

  const revealedSet = new Set(session.revealed_hint_ids);
  if (revealedSet.has(hint.id)) {
    return {
      ok: true,
      already_revealed: true,
      hint,
      next_revealed_hint_ids: [...session.revealed_hint_ids],
      projected_max_score: calculateProjectedMaxScore({
        blueprint,
        revealedHintIds: session.revealed_hint_ids,
        wrongVerdictAttemptsSoFar: session.verdict_attempts,
      }),
    };
  }

  const allowed = canRevealHint({
    blueprint,
    hint,
    unlockedFolderIds: unlockedSet,
    revealedHintIds: revealedSet,
  });

  if (!allowed) {
    return {
      ok: false,
      code: 'HINT_PREREQUISITE_NOT_MET',
      message: 'Revele a dica anterior desta pasta antes de avançar para este nível.',
    };
  }

  const nextRevealedHintIds = [...session.revealed_hint_ids, hint.id];

  return {
    ok: true,
    already_revealed: false,
    hint,
    next_revealed_hint_ids: nextRevealedHintIds,
    projected_max_score: calculateProjectedMaxScore({
      blueprint,
      revealedHintIds: nextRevealedHintIds,
      wrongVerdictAttemptsSoFar: session.verdict_attempts,
    }),
  };
}
