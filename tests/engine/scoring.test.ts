import { describe, expect, it } from 'vitest';
import type { CaseBlueprint } from '@/lib/contracts/case-blueprint.schema';
import {
  calculateFinalScore,
  calculateHintPenaltyTotal,
  calculateProjectedMaxScore,
  computeDetectiveRank,
  computeEarnedBadges,
  mergeUniqueBadges,
} from '@/lib/engine/scoring';

const SAMPLE_BLUEPRINT = {
  scoring: {
    base_points: 1000,
    wrong_verdict_penalty: 150,
    min_solved_points: 100,
    max_verdict_attempts: 3,
  },
  hints: [
    { id: 'h1', folder_id: 'f1', order: 1, title: 'D1', penalty_points: 50, text: 't1' },
    { id: 'h2', folder_id: 'f1', order: 2, title: 'D2', penalty_points: 100, text: 't2' },
    { id: 'h3', folder_id: 'f2', order: 1, title: 'D3', penalty_points: 900, text: 't3' },
  ],
} as unknown as CaseBlueprint;

describe('scoring — Pontuação, Medalhas e Patentes', () => {
  it('deduplica IDs de dicas ao somar penalidades', () => {
    expect(calculateHintPenaltyTotal(SAMPLE_BLUEPRINT, ['h1', 'h1', 'h2'])).toBe(150);
    expect(calculateHintPenaltyTotal(SAMPLE_BLUEPRINT, [])).toBe(0);
  });

  it('calcula pontuação projetada e pontuação final determinística com piso mínimo', () => {
    // Perfeito: sem dicas, acertou de primeira
    expect(
      calculateFinalScore({
        blueprint: SAMPLE_BLUEPRINT,
        status: 'solved',
        revealedHintIds: [],
        verdictAttempts: 1,
      }),
    ).toBe(1000);

    // 1 dica (-50) + 1 erro prévio (-150) => 800
    expect(
      calculateProjectedMaxScore({
        blueprint: SAMPLE_BLUEPRINT,
        revealedHintIds: ['h1'],
        wrongVerdictAttemptsSoFar: 1,
      }),
    ).toBe(800);
    expect(
      calculateFinalScore({
        blueprint: SAMPLE_BLUEPRINT,
        status: 'solved',
        revealedHintIds: ['h1'],
        verdictAttempts: 2,
      }),
    ).toBe(800);

    // Piso mínimo garantido (100 pts) quando resolvido mesmo com muitas penalidades
    expect(
      calculateFinalScore({
        blueprint: SAMPLE_BLUEPRINT,
        status: 'solved',
        revealedHintIds: ['h1', 'h2', 'h3'],
        verdictAttempts: 3,
      }),
    ).toBe(100);

    // Sessão encerrada sem acerto (closed) rende 0 pts
    expect(
      calculateFinalScore({
        blueprint: SAMPLE_BLUEPRINT,
        status: 'closed',
        revealedHintIds: [],
        verdictAttempts: 3,
      }),
    ).toBe(0);
  });

  it('concede medalhas corretas somente em casos resolvidos', () => {
    expect(
      computeEarnedBadges({
        status: 'solved',
        verdictAttempts: 1,
        revealedHintIds: [],
        wrongUnlockAttempts: 0,
      }),
    ).toEqual(['acerto_de_primeira', 'sem_dicas', 'olho_clinico']);

    expect(
      computeEarnedBadges({
        status: 'solved',
        verdictAttempts: 2,
        revealedHintIds: ['h1'],
        wrongUnlockAttempts: 0,
      }),
    ).toEqual(['olho_clinico']);

    expect(
      computeEarnedBadges({
        status: 'closed',
        verdictAttempts: 3,
        revealedHintIds: [],
        wrongUnlockAttempts: 0,
      }),
    ).toEqual([]);
  });

  it('promove patentes exatamente nos limiares definidos em docs/CONTRACTS.md', () => {
    expect(computeDetectiveRank(0)).toBe('recruta');
    expect(computeDetectiveRank(1)).toBe('investigador');
    expect(computeDetectiveRank(2)).toBe('investigador');
    expect(computeDetectiveRank(3)).toBe('detetive_senior');
    expect(computeDetectiveRank(5)).toBe('detetive_senior');
    expect(computeDetectiveRank(6)).toBe('inspetor');
    expect(computeDetectiveRank(20)).toBe('inspetor');
  });

  it('faz merge único de selos no perfil', () => {
    expect(mergeUniqueBadges(['sem_dicas'], ['sem_dicas', 'acerto_de_primeira'])).toEqual([
      'sem_dicas',
      'acerto_de_primeira',
    ]);
  });
});
