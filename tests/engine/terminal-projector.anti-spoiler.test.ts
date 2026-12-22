import { describe, expect, it } from 'vitest';
import { CaseBlueprintSchema, type CaseBlueprint } from '@/lib/contracts/case-blueprint.schema';
import {
  collectRequiredStoragePaths,
  projectTerminalState,
} from '@/lib/engine/terminal-projector';

/**
 * TESTE CANÁRIO ANTI-SPOILER OBRIGATÓRIO (ver .agents/rules/anti-spoiler-security.md)
 * Qualquer regressão que deixe escapar senhas, evidências de pastas trancadas,
 * pastas ocultas, textos de dicas fechadas, storage_paths privados ou dados da solução
 * derruba imediatamente a suíte de testes.
 */

const CANARY_SECRETS = {
  LOCKED_PASSWORD_F2: 'SENHA_CANARIO_PASTA2_X99',
  LOCKED_PASSWORD_F3: 'SENHA_CANARIO_PASTA3_K11',
  LOCKED_EVIDENCE_TITLE: 'EVIDENCIA_TRANCADA_SECRETA_M44',
  LOCKED_EVIDENCE_SUMMARY: 'RESUMO_TRANCADO_CONFIDENCIAL_B33',
  LOCKED_EVIDENCE_TRANSCRIPT: 'TRANSCRICAO_TRANCADA_Q55',
  LOCKED_STORAGE_PATH: 'canary/pasta-02/confissao-secreta-R66.mp3',
  LOCKED_HOTSPOT_IMAGE: 'canary/pasta-02/cena-secreta-H44.webp',
  LOCKED_HOTSPOT_DETAIL: 'DETALHE_HOTSPOT_TRANCADO_V19',
  HIDDEN_FOLDER_TITLE: 'PASTA_OCULTA_INVISIVEL_H77',
  HIDDEN_FOLDER_PROMPT: 'PROMPT_OCULTO_SECRETO_P88',
  UNREVEALED_HINT_1: 'DICA_NAO_REVELADA_NIVEL1_Y88',
  UNREVEALED_HINT_2: 'DICA_NAO_REVELADA_NIVEL2_Y89',
  LOCKED_FOLDER_HINT: 'DICA_PASTA_TRANCADA_W22',
  SOLUTION_DEBRIEFING_TITLE: 'TITULO_SOLUCAO_CONFIDENCIAL_Z76',
  SOLUTION_DEBRIEFING_BODY: 'DEBRIEFING_CONFIDENCIAL_Z77',
  SOLUTION_TIMELINE_EVENT: 'TIMELINE_SECRETA_T33',
  GM_GUIDE_PATH: 'canary/gm-guide-secreto-G00.pdf',
} as const;

function buildCanaryBlueprint(): CaseBlueprint {
  return CaseBlueprintSchema.parse({
    schema_version: 1,
    slug: 'fixture-canary-01',
    printable_dossier_storage_path: 'canary/dossie-inicial.pdf',
    scoring: {
      base_points: 1000,
      wrong_verdict_penalty: 150,
      min_solved_points: 100,
      max_verdict_attempts: 3,
    },
    suspects: [
      {
        id: 'susp_01',
        name: 'Suspeito Um',
        role: 'Gestor',
        avatar_storage_path: 'canary/fotos/s1.webp',
        short_bio: 'Bio pública 1',
      },
      {
        id: 'susp_02',
        name: 'Suspeito Dois',
        role: 'Advogado',
        avatar_storage_path: 'canary/fotos/s2.webp',
        short_bio: 'Bio pública 2',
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
        title: 'Boletim Inicial',
        is_initial: true,
        hidden_until_unlocked: false,
        lock_prompt: null,
        unlock_answers: [],
        unlock_success_message: null,
        evidences: [
          {
            id: 'ev_open_01',
            code: 'DOC-01',
            title: 'Boletim Público',
            type: 'document',
            mime_type: 'application/pdf',
            storage_path: 'canary/pasta-01/bo.pdf',
            interactive_view: {
              kind: 'scene_hotspots',
              image_storage_path: 'canary/pasta-01/cena-publica.webp',
              instruction: 'Clique nos pontos da cena inicial.',
              hotspots: [
                { id: 'p1', x_percent: 25, y_percent: 40, label: 'Ponto A', detail: 'Detalhe público A' },
                { id: 'p2', x_percent: 70, y_percent: 60, label: 'Ponto B', detail: 'Detalhe público B' },
              ],
            },
            summary: 'Documento inicial liberado.',
            transcript: null,
            is_alibi_breaker_candidate: true,
          },
        ],
      },
      {
        id: 'folder_02',
        code: 'PASTA 02',
        title: 'Arquivo Financeiro',
        is_initial: false,
        hidden_until_unlocked: false,
        lock_prompt: 'Informe a senha da Pasta 02:',
        unlock_answers: [CANARY_SECRETS.LOCKED_PASSWORD_F2],
        unlock_success_message: 'Pasta 02 aberta.',
        evidences: [
          {
            id: 'ev_locked_02',
            code: 'AUD-02',
            title: CANARY_SECRETS.LOCKED_EVIDENCE_TITLE,
            type: 'audio',
            mime_type: 'audio/mpeg',
            storage_path: CANARY_SECRETS.LOCKED_STORAGE_PATH,
            duration_seconds: 50,
            interactive_view: {
              kind: 'scene_hotspots',
              image_storage_path: CANARY_SECRETS.LOCKED_HOTSPOT_IMAGE,
              instruction: 'Cena trancada',
              hotspots: [
                { id: 'lp1', x_percent: 30, y_percent: 30, label: 'Segredo 1', detail: CANARY_SECRETS.LOCKED_HOTSPOT_DETAIL },
                { id: 'lp2', x_percent: 60, y_percent: 60, label: 'Segredo 2', detail: 'Outro detalhe fechado' },
              ],
            },
            summary: CANARY_SECRETS.LOCKED_EVIDENCE_SUMMARY,
            transcript: CANARY_SECRETS.LOCKED_EVIDENCE_TRANSCRIPT,
            is_alibi_breaker_candidate: true,
          },
        ],
      },
      {
        id: 'folder_03_hidden',
        code: 'PASTA 03',
        title: CANARY_SECRETS.HIDDEN_FOLDER_TITLE,
        is_initial: false,
        hidden_until_unlocked: true,
        lock_prompt: CANARY_SECRETS.HIDDEN_FOLDER_PROMPT,
        unlock_answers: [CANARY_SECRETS.LOCKED_PASSWORD_F3],
        unlock_success_message: 'Pasta secreta revelada.',
        evidences: [
          {
            id: 'ev_hidden_03',
            code: 'DOC-03',
            title: 'Documento Secreto 3',
            type: 'document',
            mime_type: 'application/pdf',
            storage_path: 'canary/pasta-03/secreto.pdf',
            summary: 'Resumo 3',
            transcript: null,
            is_alibi_breaker_candidate: false,
          },
        ],
      },
    ],
    hints: [
      {
        id: 'hint_f1_1',
        folder_id: 'folder_01',
        order: 1,
        title: 'Dica Sutil',
        penalty_points: 50,
        text: CANARY_SECRETS.UNREVEALED_HINT_1,
      },
      {
        id: 'hint_f1_2',
        folder_id: 'folder_01',
        order: 2,
        title: 'Dica Direta',
        penalty_points: 100,
        text: CANARY_SECRETS.UNREVEALED_HINT_2,
      },
      {
        id: 'hint_f2_1',
        folder_id: 'folder_02',
        order: 1,
        title: 'Dica da Pasta 02',
        penalty_points: 50,
        text: CANARY_SECRETS.LOCKED_FOLDER_HINT,
      },
    ],
    solution: {
      culprit_suspect_id: 'susp_02',
      motive_id: 'mot_01',
      key_evidence_id: 'ev_locked_02',
      debriefing_title: CANARY_SECRETS.SOLUTION_DEBRIEFING_TITLE,
      debriefing_markdown: CANARY_SECRETS.SOLUTION_DEBRIEFING_BODY,
      timeline: [{ time: '23:15', event: CANARY_SECRETS.SOLUTION_TIMELINE_EVENT }],
    },
    gm_layer: {
      guide_pdf_storage_path: CANARY_SECRETS.GM_GUIDE_PATH,
    },
  });
}

function mockSignPaths(paths: string[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const p of paths) {
    map[p] = `https://signed.supabase.local/object/sign/case-assets/${encodeURIComponent(p)}?token=sig`;
  }
  return map;
}

describe('TerminalProjector — Suíte Canário Anti-Spoiler', () => {
  const blueprint = buildCanaryBlueprint();
  const caseMeta = { slug: blueprint.slug, code: 'CASO #001', title: 'Fixture Canário' };

  it('NÃO vaza nenhum segredo canário em sessão recém-iniciada e só solicita assinatura de arquivos liberados', () => {
    const requiredPaths = collectRequiredStoragePaths(blueprint, ['folder_01']);

    // Jamais solicita assinatura para mídias trancadas, ocultas, GM guide ou PDF imprimível
    expect(requiredPaths).toEqual([
      'canary/fotos/s1.webp',
      'canary/fotos/s2.webp',
      'canary/pasta-01/bo.pdf',
      'canary/pasta-01/cena-publica.webp',
    ]);
    expect(requiredPaths).not.toContain(CANARY_SECRETS.LOCKED_STORAGE_PATH);
    expect(requiredPaths).not.toContain(CANARY_SECRETS.LOCKED_HOTSPOT_IMAGE);
    expect(requiredPaths).not.toContain(CANARY_SECRETS.GM_GUIDE_PATH);
    expect(requiredPaths).not.toContain('canary/pasta-03/secreto.pdf');
    expect(requiredPaths).not.toContain('canary/dossie-inicial.pdf');

    const dto = projectTerminalState({
      caseMeta,
      blueprint,
      session: {
        id: '11111111-1111-4111-8111-111111111111',
        status: 'active',
        unlocked_folder_ids: ['folder_01'],
        revealed_hint_ids: [],
        verdict_attempts: 0,
        final_score: null,
        earned_badges: [],
      },
      signedUrlMap: mockSignPaths(requiredPaths),
    });

    const serialized = JSON.stringify(dto);

    for (const [label, secret] of Object.entries(CANARY_SECRETS)) {
      expect(serialized, `SPOILER DETECTADO (${label}) no payload inicial!`).not.toContain(secret);
    }

    // Pasta 01 aberta, Pasta 02 visível porém trancada/vazia, Pasta 03 oculta omitida
    expect(dto.folders.map((f) => ({ id: f.id, unlocked: f.is_unlocked, count: f.evidences.length }))).toEqual([
      { id: 'folder_01', unlocked: true, count: 1 },
      { id: 'folder_02', unlocked: false, count: 0 },
    ]);

    // interactive_view da Pasta 01 recebe image_signed_url e nunca expõe image_storage_path
    const openInteractive = dto.folders[0]?.evidences[0]?.interactive_view;
    expect(openInteractive?.kind).toBe('scene_hotspots');
    if (openInteractive?.kind === 'scene_hotspots') {
      expect(openInteractive.image_signed_url).toContain(encodeURIComponent('canary/pasta-01/cena-publica.webp'));
      expect('image_storage_path' in openInteractive).toBe(false);
    }

    // Apenas evidências desbloqueadas aparecem como elegíveis para o veredito
    expect(dto.verdict_options.eligible_evidences).toEqual([
      { id: 'ev_open_01', code: 'DOC-01', title: 'Boletim Público' },
    ]);

    // Apenas dicas da pasta 01 listadas; order 1 pode revelar, order 2 bloqueada; ambas com text = null
    expect(dto.hints).toEqual([
      {
        id: 'hint_f1_1',
        folder_id: 'folder_01',
        order: 1,
        title: 'Dica Sutil',
        penalty_points: 50,
        is_revealed: false,
        can_reveal: true,
        text: null,
      },
      {
        id: 'hint_f1_2',
        folder_id: 'folder_01',
        order: 2,
        title: 'Dica Direta',
        penalty_points: 100,
        is_revealed: false,
        can_reveal: false,
        text: null,
      },
    ]);

    expect(dto.resolution).toBeNull();
  });

  it('revela exatamente a dica paga e libera a pasta 02 mantendo pasta 03 e solução protegidas', () => {
    const requiredPaths = collectRequiredStoragePaths(blueprint, ['folder_01', 'folder_02']);
    expect(requiredPaths).toContain(CANARY_SECRETS.LOCKED_STORAGE_PATH);
    expect(requiredPaths).toContain(CANARY_SECRETS.LOCKED_HOTSPOT_IMAGE);
    expect(requiredPaths).not.toContain('canary/pasta-03/secreto.pdf');

    const dto = projectTerminalState({
      caseMeta,
      blueprint,
      session: {
        id: '11111111-1111-4111-8111-111111111111',
        status: 'active',
        unlocked_folder_ids: ['folder_01', 'folder_02'],
        revealed_hint_ids: ['hint_f1_1'],
        verdict_attempts: 1,
        final_score: null,
        earned_badges: [],
      },
      signedUrlMap: mockSignPaths(requiredPaths),
    });

    const serialized = JSON.stringify(dto);
    expect(serialized).toContain(CANARY_SECRETS.LOCKED_EVIDENCE_TITLE);
    expect(serialized).toContain(CANARY_SECRETS.UNREVEALED_HINT_1);

    // Continua protegendo o que não foi liberado
    expect(serialized).not.toContain(CANARY_SECRETS.UNREVEALED_HINT_2);
    expect(serialized).not.toContain(CANARY_SECRETS.LOCKED_FOLDER_HINT);
    expect(serialized).not.toContain(CANARY_SECRETS.LOCKED_PASSWORD_F2);
    expect(serialized).not.toContain(CANARY_SECRETS.HIDDEN_FOLDER_TITLE);
    expect(serialized).not.toContain(CANARY_SECRETS.SOLUTION_DEBRIEFING_BODY);
    expect(serialized).not.toContain(CANARY_SECRETS.GM_GUIDE_PATH);

    // Pontuação máxima projetada: 1000 - 50 (hint 1) - 150 (1 tentativa de veredito errada) = 800
    expect(dto.projected_max_score).toBe(800);

    // Dica 2 agora pode ser revelada
    const hint2 = dto.hints.find((h) => h.id === 'hint_f1_2');
    expect(hint2?.can_reveal).toBe(true);
    expect(hint2?.text).toBeNull();
  });

  it('inclui resolution e community_stats somente após status solved ou closed', () => {
    const requiredPaths = collectRequiredStoragePaths(blueprint, ['folder_01', 'folder_02']);
    const dto = projectTerminalState({
      caseMeta,
      blueprint,
      session: {
        id: '11111111-1111-4111-8111-111111111111',
        status: 'solved',
        unlocked_folder_ids: ['folder_01', 'folder_02'],
        revealed_hint_ids: [],
        verdict_attempts: 1,
        final_score: 1000,
        earned_badges: ['acerto_de_primeira', 'sem_dicas', 'olho_clinico'],
      },
      signedUrlMap: mockSignPaths(requiredPaths),
      communityStats: {
        total_finished: 10,
        total_solved: 8,
        first_try_solves: 5,
        no_hint_solves: 3,
        total_solve_duration_seconds: 8 * 45 * 60, // 45 min média
        fastest_solve_seconds: 25 * 60,
        total_hints_used: 6,
        total_wrong_unlocks: 12,
        perfect_score_solves: 2,
        score_bucket_counts: { '0': 2, '800_999': 6, '1000': 2 },
        first_attempt_suspect_counts: { susp_01: 4, susp_02: 6 },
        first_attempt_motive_counts: { mot_01: 7, mot_02: 3 },
        folder_wrong_attempt_counts: { folder_02: 9 },
      },
    });

    expect(dto.resolution).not.toBeNull();
    expect(dto.resolution?.final_score).toBe(1000);
    expect(dto.resolution?.solution.debriefing_markdown).toBe(CANARY_SECRETS.SOLUTION_DEBRIEFING_BODY);
    expect(dto.resolution?.community_stats).toEqual({
      total_finished: 10,
      solve_rate_percent: 80,
      first_try_rate_percent: 50,
      no_hint_rate_percent: 30,
      perfect_score_rate_percent: 20,
      avg_solve_minutes: 45,
      fastest_solve_minutes: 25,
      avg_hints_used: 0.6,
      avg_wrong_unlocks: 1.2,
      score_distribution: [
        { bucket: '0', label: 'Arquivados (0 pts)', count: 2, percent: 20 },
        { bucket: '100_599', label: '100 a 599 pts', count: 0, percent: 0 },
        { bucket: '600_799', label: '600 a 799 pts', count: 0, percent: 0 },
        { bucket: '800_999', label: '800 a 999 pts', count: 6, percent: 60 },
        { bucket: '1000', label: 'Perfeito (1000 pts)', count: 2, percent: 20 },
      ],
      first_attempt_suspect_breakdown: [
        { suspect_id: 'susp_01', suspect_name: 'Suspeito Um', percent: 40 },
        { suspect_id: 'susp_02', suspect_name: 'Suspeito Dois', percent: 60 },
      ],
      first_attempt_motive_breakdown: [
        { motive_id: 'mot_01', motive_label: 'Motivo 1', percent: 70 },
        { motive_id: 'mot_02', motive_label: 'Motivo 2', percent: 30 },
      ],
      hardest_folder: {
        folder_id: 'folder_02',
        folder_code: 'PASTA 02',
        folder_title: 'Arquivo Financeiro',
        wrong_attempts_total: 9,
      },
    });
  });
});
