import { describe, expect, it } from 'vitest';
import { CaseBlueprintSchema } from '@/lib/contracts/case-blueprint.schema';
import {
  buildSessionAutopsy,
  computeInvestigatorArchetype,
  computeScorePercentile,
  resolvePublicLeaderboardCodename,
} from '@/lib/engine/analytics';
import {
  findActiveTestimonySceneIndex,
  findActiveTranscriptSegmentIndex,
  formatDurationClock,
  parseTimedTranscript,
} from '@/lib/presentation/transcript-timestamps';

describe('Trilha A.2 — Timestamps Forenses Interativos & Cenas de Depoimento', () => {
  it('segmenta transcrições [MM:SS] e [HH:MM:SS] e localiza o trecho ativo em reprodução', () => {
    const raw = [
      'Cabeçalho técnico sem timestamp',
      '[00:00] Central: Início da fita.',
      '[00:14] Suspeito: Eu saí às dez horas.',
      '[01:02:05] Perito: Ruído de trem da meia-noite.',
    ].join('\n');

    const segments = parseTimedTranscript(raw);
    expect(segments).toHaveLength(4);
    expect(segments[0]?.seconds).toBeNull();
    expect(segments[1]).toMatchObject({ seconds: 0, timestampLabel: '00:00' });
    expect(segments[2]).toMatchObject({ seconds: 14, timestampLabel: '00:14' });
    expect(segments[3]).toMatchObject({ seconds: 3725, timestampLabel: '01:02:05' });

    expect(findActiveTranscriptSegmentIndex(segments, 0)).toBe(1);
    expect(findActiveTranscriptSegmentIndex(segments, 13.5)).toBe(1);
    expect(findActiveTranscriptSegmentIndex(segments, 14)).toBe(2);
    expect(findActiveTranscriptSegmentIndex(segments, 4000)).toBe(3);
    expect(formatDurationClock(125)).toBe('02:05');
  });

  it('sincroniza o quadro ilustrado correto de testimony conforme o segundo da narração', () => {
    const scenes = [
      { start_seconds: 0, caption: 'Cena 1' },
      { start_seconds: 6, caption: 'Cena 2' },
      { start_seconds: 15, caption: 'Cena 3' },
    ];
    expect(findActiveTestimonySceneIndex(scenes, 0)).toBe(0);
    expect(findActiveTestimonySceneIndex(scenes, 5.5)).toBe(0);
    expect(findActiveTestimonySceneIndex(scenes, 6)).toBe(1);
    expect(findActiveTestimonySceneIndex(scenes, 22)).toBe(2);
  });
});

describe('Trilha A.2 — Motor de Autópsia da Investigação, Arquétipos, Percentil & Privacidade', () => {
  const blueprint = CaseBlueprintSchema.parse({
    schema_version: 1,
    slug: 'caso-autopsia',
    era: 'contemporary',
    printable_dossier_storage_path: 'caso-autopsia/dossie.pdf',
    scoring: {
      base_points: 1000,
      wrong_verdict_penalty: 150,
      min_solved_points: 100,
      max_verdict_attempts: 3,
    },
    suspects: [
      { id: 's1', name: 'Culpado', role: 'Diretor', avatar_storage_path: 'caso-autopsia/s1.webp', short_bio: 'A' },
      { id: 's2', name: 'Inocente', role: 'Vigia', avatar_storage_path: 'caso-autopsia/s2.webp', short_bio: 'B' },
    ],
    motives: [
      { id: 'm1', label: 'Sabotagem' },
      { id: 'm2', label: 'Vingança' },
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
            id: 'ev_1',
            code: 'DOC-01',
            title: 'Boletim',
            type: 'document',
            mime_type: 'application/pdf',
            storage_path: 'caso-autopsia/doc1.pdf',
            summary: 'S1',
            transcript: null,
            is_alibi_breaker_candidate: false,
          },
        ],
      },
      {
        id: 'f2',
        code: 'PASTA 02',
        title: 'Cofre',
        is_initial: false,
        hidden_until_unlocked: false,
        lock_prompt: 'Senha:',
        unlock_answers: ['9988'],
        unlock_success_message: 'Aberto',
        evidences: [
          {
            id: 'ev_fatal',
            code: 'AUD-02',
            title: 'Confissão no Ramal',
            type: 'audio',
            mime_type: 'audio/mpeg',
            storage_path: 'caso-autopsia/aud2.mp3',
            summary: 'Prova decisiva',
            transcript: '[00:00] Fui eu.',
            is_alibi_breaker_candidate: true,
          },
        ],
      },
    ],
    hints: [
      { id: 'h1', folder_id: 'f1', order: 1, title: 'Dica 1', penalty_points: 50, text: 'Olhe a data.' },
    ],
    solution: {
      culprit_suspect_id: 's1',
      motive_id: 'm1',
      key_evidence_id: 'ev_fatal',
      debriefing_title: 'Caso Encerrado',
      debriefing_markdown: 'Debriefing.',
      timeline: [{ time: '22:00', event: 'Crime.' }],
    },
    gm_layer: null,
  });

  it('classifica os 5 arquétipos cognitivos corretamente', () => {
    expect(
      computeInvestigatorArchetype({
        status: 'closed',
        verdictAttempts: 3,
        maxVerdictAttempts: 3,
        hintsUsedCount: 1,
        wrongUnlockAttempts: 2,
        evidencesReviewedRatio: 0.5,
        starredCount: 0,
        unlockedAllFolders: true,
      }).code,
    ).toBe('inquerito_arquivado');

    expect(
      computeInvestigatorArchetype({
        status: 'solved',
        verdictAttempts: 1,
        maxVerdictAttempts: 3,
        hintsUsedCount: 0,
        wrongUnlockAttempts: 0,
        evidencesReviewedRatio: 1,
        starredCount: 1,
        unlockedAllFolders: true,
      }).code,
    ).toBe('mente_cirurgica');

    expect(
      computeInvestigatorArchetype({
        status: 'solved',
        verdictAttempts: 1,
        maxVerdictAttempts: 3,
        hintsUsedCount: 1,
        wrongUnlockAttempts: 0,
        evidencesReviewedRatio: 0.5,
        starredCount: 0,
        unlockedAllFolders: false,
      }).code,
    ).toBe('intuicao_implacavel');

    expect(
      computeInvestigatorArchetype({
        status: 'solved',
        verdictAttempts: 3,
        maxVerdictAttempts: 3,
        hintsUsedCount: 1,
        wrongUnlockAttempts: 4,
        evidencesReviewedRatio: 0.2,
        starredCount: 0,
        unlockedAllFolders: true,
      }).code,
    ).toBe('detetive_resiliente');
  });

  it('gera autópsia completa, filtra eventos antigos em replay e detecta prova decisiva marcada com ★', () => {
    const autopsy = buildSessionAutopsy({
      blueprint,
      session: {
        status: 'solved',
        started_at: '2026-12-21T15:00:00.000Z',
        completed_at: '2026-12-21T15:12:00.000Z', // 12 min
        unlocked_folder_ids: ['f1', 'f2'],
        revealed_hint_ids: [],
        evidence_marks: {
          ev_1: 'reviewed',
          ev_fatal: 'starred',
        },
        wrong_unlock_attempts: 0,
        verdict_attempts: 1,
        final_score: 1000,
      },
      events: [
        // Evento antigo de uma partida anterior (antes do started_at atual) deve ser ignorado
        {
          event_type: 'folder_unlock_attempt',
          is_success: false,
          payload: { folder_id: 'f2' },
          created_at: '2026-12-20T10:00:00.000Z',
        },
        {
          event_type: 'session_started',
          is_success: true,
          payload: {},
          created_at: '2026-12-21T15:00:00.000Z',
        },
        {
          event_type: 'folder_unlock_attempt',
          is_success: true,
          payload: { folder_id: 'f2' },
          created_at: '2026-12-21T15:04:30.000Z',
        },
        {
          event_type: 'verdict_submitted',
          is_success: true,
          payload: { attempt: 1, matched_count: 3, resolved: true },
          created_at: '2026-12-21T15:12:00.000Z',
        },
      ],
      avgCommunityMinutes: 25,
      bucketCounts: { '0': 2, '600_799': 5, '800_999': 8, '1000': 5 },
    });

    expect(autopsy.duration_seconds).toBe(720);
    expect(autopsy.archetype.code).toBe('mente_cirurgica');
    expect(autopsy.key_evidence_was_starred).toBe(true);
    expect(autopsy.unlock_accuracy_percent).toBe(100);
    expect(autopsy.unlock_first_try_count).toBe(1);
    expect(autopsy.journey_steps.map((s) => s.offset_label)).toEqual([
      '+00:00',
      '+04:30',
      '+12:00',
    ]);
    expect(autopsy.curiosities.map((c) => c.title)).toContain('Faro para a Prova Decisiva');
    expect(autopsy.curiosities.map((c) => c.title)).toContain('Ritmo Acima da Média');
    expect(autopsy.score_percentile).toBeGreaterThanOrEqual(80);
  });

  it('calcula percentil consistente e NUNCA expõe e-mails em codinomes públicos de ranking', () => {
    expect(
      computeScorePercentile({
        status: 'closed',
        finalScore: 0,
        bucketCounts: { '0': 3, '1000': 7 },
      }),
    ).toBe(0);

    expect(
      resolvePublicLeaderboardCodename({
        userId: '81ac2d72-61e9-44af-aeb3-11257866078e',
        eraCodename: null,
        displayName: 'luislsb@gmail.com',
      }),
    ).toBe('Investigador #81AC');

    expect(
      resolvePublicLeaderboardCodename({
        userId: '81ac2d72-61e9-44af-aeb3-11257866078e',
        eraCodename: 'Inspetor Seabra',
        displayName: 'luislsb@gmail.com',
      }),
    ).toBe('Inspetor Seabra');
  });
});
