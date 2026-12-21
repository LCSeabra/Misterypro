import { describe, expect, it } from 'vitest';
import { CaseBlueprintSchema } from '@/lib/contracts/case-blueprint.schema';
import {
  collectRequiredStoragePaths,
  projectTerminalState,
} from '@/lib/engine/terminal-projector';

function buildBaseMediaBlueprint(era: 'contemporary' | 'medieval' | 'antiquity') {
  return {
    schema_version: 1 as const,
    slug: 'caso-midia-era',
    era,
    printable_dossier_storage_path: 'caso-midia-era/dossie.pdf',
    scoring: {
      base_points: 1000,
      wrong_verdict_penalty: 150,
      min_solved_points: 100,
      max_verdict_attempts: 3,
    },
    suspects: [
      { id: 's1', name: 'Suspeito 1', role: 'Guarda', avatar_storage_path: 'caso-midia-era/s1.webp', short_bio: 'B1' },
      { id: 's2', name: 'Suspeito 2', role: 'Mercador', avatar_storage_path: 'caso-midia-era/s2.webp', short_bio: 'B2' },
    ],
    motives: [
      { id: 'm1', label: 'Motivo 1' },
      { id: 'm2', label: 'Motivo 2' },
    ],
    folders: [
      {
        id: 'f1_open',
        code: 'PASTA 01',
        title: 'Aberto',
        is_initial: true,
        hidden_until_unlocked: false,
        lock_prompt: null,
        unlock_answers: [],
        unlock_success_message: null,
        evidences: [
          {
            id: 'ev_doc',
            code: 'DOC-01',
            title: 'Auto Inicial',
            type: 'document' as const,
            mime_type: 'application/pdf',
            storage_path: 'caso-midia-era/f1/doc.pdf',
            in_world_date: '14/10/1998 — 20h00',
            origin_label: 'Portaria',
            summary: 'Resumo.',
            transcript: null,
            is_alibi_breaker_candidate: true,
          },
        ],
      },
      {
        id: 'f2_locked',
        code: 'PASTA 02',
        title: 'Trancado',
        is_initial: false,
        hidden_until_unlocked: false,
        lock_prompt: 'Código?',
        unlock_answers: ['7741'],
        unlock_success_message: 'Liberado',
        evidences: [] as Array<Record<string, unknown>>,
      },
    ],
    hints: [],
    solution: {
      culprit_suspect_id: 's1',
      motive_id: 'm1',
      key_evidence_id: 'ev_doc',
      debriefing_title: 'Fim',
      debriefing_markdown: 'Texto.',
      timeline: [{ time: '20:00', event: 'Ato.' }],
    },
    gm_layer: null,
  };
}

describe('Trilha A.2 — Coerência Histórica de Mídia & Anti-Spoiler de Cenas/Posters', () => {
  it('aceita type="video" na Era Contemporânea, mas REJEITA em Idade Média e Antiguidade', () => {
    const videoEvidence = {
      id: 'ev_vhs',
      code: 'VID-01',
      title: 'Fita CFTV',
      type: 'video',
      mime_type: 'video/webm',
      storage_path: 'caso-midia-era/f2/cftv.webm',
      poster_storage_path: 'caso-midia-era/f2/poster-secreto.webp',
      duration_seconds: 15,
      summary: 'Gravação de câmera.',
      transcript: '[00:00] Movimento no corredor.',
      is_alibi_breaker_candidate: true,
    };

    const contemporaryRaw = buildBaseMediaBlueprint('contemporary');
    contemporaryRaw.folders[1]!.evidences = [videoEvidence];
    expect(CaseBlueprintSchema.safeParse(contemporaryRaw).success).toBe(true);

    for (const ancientEra of ['medieval', 'antiquity'] as const) {
      const invalidAncient = buildBaseMediaBlueprint(ancientEra);
      invalidAncient.folders[1]!.evidences = [videoEvidence];
      const res = CaseBlueprintSchema.safeParse(invalidAncient);
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(JSON.stringify(res.error.issues)).toContain('Era Contemporânea');
      }
    }
  });

  it('exige testimony_scenes em type="testimony" e permite seu uso em Antiguidade, Idade Média e Contemporânea', () => {
    const withoutScenes = buildBaseMediaBlueprint('antiquity');
    withoutScenes.folders[1]!.evidences = [
      {
        id: 'ev_testimony_bad',
        code: 'REL-01',
        title: 'Relato do Sentinela',
        type: 'testimony',
        mime_type: 'audio/mpeg',
        storage_path: 'caso-midia-era/f2/relato.mp3',
        summary: 'Depoimento sem cenas.',
        transcript: '[00:00] Vi a tocha apagar.',
        is_alibi_breaker_candidate: false,
      },
    ];
    expect(CaseBlueprintSchema.safeParse(withoutScenes).success).toBe(false);

    for (const era of ['antiquity', 'medieval', 'contemporary'] as const) {
      const validTestimony = buildBaseMediaBlueprint(era);
      validTestimony.folders[1]!.evidences = [
        {
          id: 'ev_testimony_ok',
          code: 'REL-01',
          title: 'Relato do Sentinela',
          type: 'testimony',
          mime_type: 'audio/mpeg',
          storage_path: 'caso-midia-era/f2/relato.mp3',
          testimony_scenes: [
            {
              start_seconds: 0,
              image_storage_path: 'caso-midia-era/f2/cena-01-secreta.webp',
              caption: 'O pátio antes da terceira vigília.',
            },
            {
              start_seconds: 8,
              image_storage_path: 'caso-midia-era/f2/cena-02-secreta.webp',
              caption: 'A sombra junto ao portão lateral.',
            },
          ],
          summary: 'Depoimento reconstituído.',
          transcript: '[00:00] Pátio calmo.\n[00:08] Sombra avistada.',
          is_alibi_breaker_candidate: true,
        },
      ];
      expect(CaseBlueprintSchema.safeParse(validTestimony).success).toBe(true);
    }
  });

  it('ANTI-SPOILER: nunca assina nem vaza poster_storage_path ou testimony_scenes de pasta trancada', () => {
    const raw = buildBaseMediaBlueprint('contemporary');
    raw.folders[1]!.evidences = [
      {
        id: 'ev_vid_locked',
        code: 'VID-01',
        title: 'Vídeo Secreto',
        type: 'video',
        mime_type: 'video/webm',
        storage_path: 'caso-midia-era/f2/video-secreto.webm',
        poster_storage_path: 'caso-midia-era/f2/poster-secreto.webp',
        summary: 'Segredo visual.',
        transcript: null,
        is_alibi_breaker_candidate: false,
      },
      {
        id: 'ev_dep_locked',
        code: 'DEP-01',
        title: 'Depoimento Secreto',
        type: 'testimony',
        mime_type: 'audio/mpeg',
        storage_path: 'caso-midia-era/f2/audio-secreto.mp3',
        testimony_scenes: [
          {
            start_seconds: 0,
            image_storage_path: 'caso-midia-era/f2/ilustracao-secreta.webp',
            caption: 'LEGENDA_SECRETA_NAO_VAZAR',
          },
        ],
        summary: 'Segredo oral.',
        transcript: null,
        is_alibi_breaker_candidate: false,
      },
    ];
    const bp = CaseBlueprintSchema.parse(raw);

    // 1. Pasta f2_locked ainda trancada
    const lockedPaths = collectRequiredStoragePaths(bp, ['f1_open']);
    expect(lockedPaths).not.toContain('caso-midia-era/f2/video-secreto.webm');
    expect(lockedPaths).not.toContain('caso-midia-era/f2/poster-secreto.webp');
    expect(lockedPaths).not.toContain('caso-midia-era/f2/ilustracao-secreta.webp');

    const signMap = (paths: string[]) =>
      Object.fromEntries(paths.map((p) => [p, `https://signed.local/${encodeURIComponent(p)}`]));

    const lockedDto = projectTerminalState({
      caseMeta: { slug: bp.slug, code: 'CASO #T', title: 'Teste' },
      blueprint: bp,
      session: {
        id: '11111111-1111-4111-8111-111111111111',
        status: 'active',
        unlocked_folder_ids: ['f1_open'],
        revealed_hint_ids: [],
        verdict_attempts: 0,
        final_score: null,
        earned_badges: [],
        evidence_marks: { ev_doc: 'starred', ev_vid_locked: 'starred' },
      },
      signedUrlMap: signMap(lockedPaths),
    });

    expect(JSON.stringify(lockedDto)).not.toContain('poster-secreto');
    expect(JSON.stringify(lockedDto)).not.toContain('ilustracao-secreta');
    expect(JSON.stringify(lockedDto)).not.toContain('LEGENDA_SECRETA_NAO_VAZAR');
    // Sanitiza evidence_marks removendo IDs de pastas ainda trancadas
    expect(lockedDto.evidence_marks).toEqual({ ev_doc: 'starred' });

    // 2. Pasta f2_locked destravada
    const unlockedPaths = collectRequiredStoragePaths(bp, ['f1_open', 'f2_locked']);
    expect(unlockedPaths).toContain('caso-midia-era/f2/poster-secreto.webp');
    expect(unlockedPaths).toContain('caso-midia-era/f2/ilustracao-secreta.webp');

    const unlockedDto = projectTerminalState({
      caseMeta: { slug: bp.slug, code: 'CASO #T', title: 'Teste' },
      blueprint: bp,
      session: {
        id: '11111111-1111-4111-8111-111111111111',
        status: 'active',
        unlocked_folder_ids: ['f1_open', 'f2_locked'],
        revealed_hint_ids: [],
        verdict_attempts: 0,
        final_score: null,
        earned_badges: [],
      },
      signedUrlMap: signMap(unlockedPaths),
    });

    const f2 = unlockedDto.folders.find((f) => f.id === 'f2_locked')!;
    expect(f2.evidences[0]?.poster_signed_url).toContain('poster-secreto.webp');
    expect(f2.evidences[1]?.testimony_scenes?.[0]?.image_signed_url).toContain(
      'ilustracao-secreta.webp',
    );
  });
});
