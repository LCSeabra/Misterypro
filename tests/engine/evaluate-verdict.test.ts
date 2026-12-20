import { describe, expect, it } from 'vitest';
import { CaseBlueprintSchema, type CaseBlueprint } from '@/lib/contracts/case-blueprint.schema';
import { evaluateVerdict } from '@/lib/engine/evaluate-verdict';
import { evaluateHintReveal } from '@/lib/engine/hints';

function buildFixtureBlueprint(): CaseBlueprint {
  return CaseBlueprintSchema.parse({
    schema_version: 1,
    slug: 'fixture-verdict-test',
    printable_dossier_storage_path: 'fixture/dossie.pdf',
    scoring: {
      base_points: 1000,
      wrong_verdict_penalty: 150,
      min_solved_points: 100,
      max_verdict_attempts: 3,
    },
    suspects: [
      {
        id: 'susp_culpado',
        name: 'Culpado Teste',
        role: 'Diretor',
        avatar_storage_path: 'fixture/culpado.webp',
        short_bio: 'Bio A',
      },
      {
        id: 'susp_inocente',
        name: 'Inocente Teste',
        role: 'Assistente',
        avatar_storage_path: 'fixture/inocente.webp',
        short_bio: 'Bio B',
      },
    ],
    motives: [
      { id: 'mot_real', label: 'Motivo Real' },
      { id: 'mot_falso', label: 'Motivo Falso' },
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
            id: 'ev_inicial_candidata',
            code: 'DOC-01',
            title: 'Recibo',
            type: 'document',
            mime_type: 'application/pdf',
            storage_path: 'fixture/doc1.pdf',
            summary: 'Resumo',
            transcript: null,
            is_alibi_breaker_candidate: true,
          },
          {
            id: 'ev_inicial_nao_candidata',
            code: 'DOC-02',
            title: 'Mapa',
            type: 'document',
            mime_type: 'application/pdf',
            storage_path: 'fixture/doc2.pdf',
            summary: 'Mapa do local',
            transcript: null,
            is_alibi_breaker_candidate: false,
          },
        ],
      },
      {
        id: 'f2',
        code: 'PASTA 02',
        title: 'Secreta',
        is_initial: false,
        hidden_until_unlocked: false,
        lock_prompt: 'Código:',
        unlock_answers: ['9999'],
        unlock_success_message: 'Aberta',
        evidences: [
          {
            id: 'ev_chave_f2',
            code: 'AUD-01',
            title: 'Gravação',
            type: 'audio',
            mime_type: 'audio/mpeg',
            storage_path: 'fixture/aud1.mp3',
            duration_seconds: 30,
            summary: 'Áudio',
            transcript: 'Transcrição',
            is_alibi_breaker_candidate: true,
          },
        ],
      },
    ],
    hints: [
      { id: 'h1', folder_id: 'f1', order: 1, title: 'Nível 1', penalty_points: 50, text: 'Dica 1' },
      { id: 'h2', folder_id: 'f1', order: 2, title: 'Nível 2', penalty_points: 100, text: 'Dica 2' },
      { id: 'h3', folder_id: 'f2', order: 1, title: 'Pasta 2 D1', penalty_points: 50, text: 'Dica F2' },
    ],
    solution: {
      culprit_suspect_id: 'susp_culpado',
      motive_id: 'mot_real',
      key_evidence_id: 'ev_chave_f2',
      debriefing_title: 'Fechamento',
      debriefing_markdown: 'Texto completo.',
      timeline: [{ time: '21:00', event: 'Evento 1' }],
    },
    gm_layer: null,
  });
}

describe('evaluateVerdict — Regras de Veredito & Anti-Oráculo', () => {
  const blueprint = buildFixtureBlueprint();

  it('rejeita evidência de pasta trancada ou não-candidata como quebra de álibi', () => {
    const lockedRes = evaluateVerdict({
      blueprint,
      session: {
        status: 'active',
        unlocked_folder_ids: ['f1'],
        revealed_hint_ids: [],
        wrong_unlock_attempts: 0,
        verdict_attempts: 0,
      },
      submission: {
        suspect_id: 'susp_culpado',
        motive_id: 'mot_real',
        evidence_id: 'ev_chave_f2', // f2 ainda não foi aberta
      },
    });
    expect(lockedRes.ok).toBe(false);
    if (!lockedRes.ok) {
      expect(lockedRes.code).toBe('EVIDENCE_NOT_ELIGIBLE_OR_LOCKED');
    }

    const nonCandidateRes = evaluateVerdict({
      blueprint,
      session: {
        status: 'active',
        unlocked_folder_ids: ['f1'],
        revealed_hint_ids: [],
        wrong_unlock_attempts: 0,
        verdict_attempts: 0,
      },
      submission: {
        suspect_id: 'susp_culpado',
        motive_id: 'mot_real',
        evidence_id: 'ev_inicial_nao_candidata',
      },
    });
    expect(nonCandidateRes.ok).toBe(false);
  });

  it('retorna apenas matched_count agregado (0..2) em tentativas erradas 1 e 2', () => {
    const attempt1 = evaluateVerdict({
      blueprint,
      session: {
        status: 'active',
        unlocked_folder_ids: ['f1', 'f2'],
        revealed_hint_ids: [],
        wrong_unlock_attempts: 0,
        verdict_attempts: 0,
      },
      submission: {
        suspect_id: 'susp_culpado', // certo
        motive_id: 'mot_falso',     // errado
        evidence_id: 'ev_chave_f2', // certo
      },
    });

    expect(attempt1.ok).toBe(true);
    if (attempt1.ok) {
      expect(attempt1.resolved).toBe(false);
      expect(attempt1.correct).toBe(false);
      expect(attempt1.matched_count).toBe(2);
      expect(attempt1.attempts_used).toBe(1);
      expect(attempt1.attempts_remaining).toBe(2);
      expect(attempt1.is_first_attempt).toBe(true);
      // Garante ausência de flags individuais por campo
      expect(Object.keys(attempt1)).not.toContain('suspect_correct');
      expect(Object.keys(attempt1)).not.toContain('motive_correct');
      expect(Object.keys(attempt1)).not.toContain('evidence_correct');
    }
  });

  it('encerra como closed com 0 pontos na 3ª tentativa errada', () => {
    const attempt3 = evaluateVerdict({
      blueprint,
      session: {
        status: 'active',
        unlocked_folder_ids: ['f1', 'f2'],
        revealed_hint_ids: [],
        wrong_unlock_attempts: 0,
        verdict_attempts: 2,
      },
      submission: {
        suspect_id: 'susp_inocente',
        motive_id: 'mot_falso',
        evidence_id: 'ev_inicial_candidata',
      },
    });

    expect(attempt3.ok).toBe(true);
    if (attempt3.ok && attempt3.resolved) {
      expect(attempt3.next_status).toBe('closed');
      expect(attempt3.correct).toBe(false);
      expect(attempt3.final_score).toBe(0);
      expect(attempt3.earned_badges).toEqual([]);
      expect(attempt3.attempts_remaining).toBe(0);
    }
  });

  it('encerra como solved com pontuação exata e medalhas ao acertar 3/3', () => {
    const solvedFirstTry = evaluateVerdict({
      blueprint,
      session: {
        status: 'active',
        unlocked_folder_ids: ['f1', 'f2'],
        revealed_hint_ids: [],
        wrong_unlock_attempts: 0,
        verdict_attempts: 0,
      },
      submission: {
        suspect_id: 'susp_culpado',
        motive_id: 'mot_real',
        evidence_id: 'ev_chave_f2',
      },
    });

    expect(solvedFirstTry.ok).toBe(true);
    if (solvedFirstTry.ok && solvedFirstTry.resolved) {
      expect(solvedFirstTry.next_status).toBe('solved');
      expect(solvedFirstTry.correct).toBe(true);
      expect(solvedFirstTry.final_score).toBe(1000);
      expect(solvedFirstTry.earned_badges).toEqual([
        'acerto_de_primeira',
        'sem_dicas',
        'olho_clinico',
      ]);
    }
  });

  it('bloqueia novo veredito em sessão já encerrada', () => {
    const res = evaluateVerdict({
      blueprint,
      session: {
        status: 'solved',
        unlocked_folder_ids: ['f1', 'f2'],
        revealed_hint_ids: [],
        wrong_unlock_attempts: 0,
        verdict_attempts: 1,
      },
      submission: {
        suspect_id: 'susp_culpado',
        motive_id: 'mot_real',
        evidence_id: 'ev_chave_f2',
      },
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe('SESSION_NOT_ACTIVE');
    }
  });
});

describe('evaluateHintReveal — Ordem Sequencial, Idempotência e Bloqueio de Pasta', () => {
  const blueprint = buildFixtureBlueprint();

  it('impede pular dica Nível 1 para Nível 2 e bloqueia dica de pasta trancada', () => {
    const skipAttempt = evaluateHintReveal({
      blueprint,
      session: {
        status: 'active',
        unlocked_folder_ids: ['f1'],
        revealed_hint_ids: [],
        verdict_attempts: 0,
      },
      hintId: 'h2',
    });
    expect(skipAttempt.ok).toBe(false);
    if (!skipAttempt.ok) {
      expect(skipAttempt.code).toBe('HINT_PREREQUISITE_NOT_MET');
    }

    const lockedFolderHint = evaluateHintReveal({
      blueprint,
      session: {
        status: 'active',
        unlocked_folder_ids: ['f1'],
        revealed_hint_ids: [],
        verdict_attempts: 0,
      },
      hintId: 'h3',
    });
    expect(lockedFolderHint.ok).toBe(false);
    if (!lockedFolderHint.ok) {
      expect(lockedFolderHint.code).toBe('HINT_FOLDER_LOCKED');
    }
  });

  it('revela dicas na ordem correta e trata reenvio de forma idempotente', () => {
    const first = evaluateHintReveal({
      blueprint,
      session: {
        status: 'active',
        unlocked_folder_ids: ['f1'],
        revealed_hint_ids: [],
        verdict_attempts: 0,
      },
      hintId: 'h1',
    });
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.already_revealed).toBe(false);
      expect(first.hint.text).toBe('Dica 1');
      expect(first.next_revealed_hint_ids).toEqual(['h1']);
      expect(first.projected_max_score).toBe(950);
    }

    const duplicate = evaluateHintReveal({
      blueprint,
      session: {
        status: 'active',
        unlocked_folder_ids: ['f1'],
        revealed_hint_ids: ['h1'],
        verdict_attempts: 0,
      },
      hintId: 'h1',
    });
    expect(duplicate.ok).toBe(true);
    if (duplicate.ok) {
      expect(duplicate.already_revealed).toBe(true);
      expect(duplicate.next_revealed_hint_ids).toEqual(['h1']);
      expect(duplicate.projected_max_score).toBe(950);
    }

    const second = evaluateHintReveal({
      blueprint,
      session: {
        status: 'active',
        unlocked_folder_ids: ['f1'],
        revealed_hint_ids: ['h1'],
        verdict_attempts: 0,
      },
      hintId: 'h2',
    });
    expect(second.ok).toBe(true);
    if (second.ok) {
      expect(second.hint.text).toBe('Dica 2');
      expect(second.next_revealed_hint_ids).toEqual(['h1', 'h2']);
      expect(second.projected_max_score).toBe(850);
    }
  });
});
