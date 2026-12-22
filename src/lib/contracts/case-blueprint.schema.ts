import { z } from 'zod';

/**
 * Schema completo do Blueprint de um caso (SERVER & SCRIPTS ONLY).
 * Importação deste arquivo em `src/components/**` é proibida via ESLint.
 */

export const EvidenceTypeSchema = z.enum([
  'document',
  'photo',
  'audio',
  'video',
  'testimony',
  'record',
]);

export const BlueprintEraSchema = z.enum(['contemporary', 'medieval', 'antiquity']);

export const BlueprintPresentationOverridesSchema = z
  .object({
    era_badge_label: z.string().min(1).optional(),
    workspace_label: z.string().min(1).optional(),
    folder_singular: z.string().min(1).optional(),
    folder_plural: z.string().min(1).optional(),
    evidence_singular: z.string().min(1).optional(),
    evidence_plural: z.string().min(1).optional(),
    suspects_tab_label: z.string().min(1).optional(),
    suspects_intro: z.string().min(1).optional(),
    board_tab_label: z.string().min(1).optional(),
    manual_button_label: z.string().min(1).optional(),
    manual_dialog_title: z.string().min(1).optional(),
    locked_folder_notice: z.string().min(1).optional(),
    unlock_button_label: z.string().min(1).optional(),
    unlock_dialog_prefix: z.string().min(1).optional(),
    unlock_input_label: z.string().min(1).optional(),
    unlock_placeholder: z.string().min(1).optional(),
    unlock_submit_label: z.string().min(1).optional(),
    preamble_button_label: z.string().min(1).optional(),
    hints_button_label: z.string().min(1).optional(),
    hints_dialog_title: z.string().min(1).optional(),
    verdict_button_label: z.string().min(1).optional(),
    verdict_dialog_title: z.string().min(1).optional(),
    verdict_submit_label: z.string().min(1).optional(),
    verdict_culprit_question: z.string().min(1).optional(),
    verdict_motive_question: z.string().min(1).optional(),
    verdict_evidence_question: z.string().min(1).optional(),
    dossier_pdf_button_label: z.string().min(1).optional(),
    audio_badge_label: z.string().min(1).optional(),
    audio_transcript_heading: z.string().min(1).optional(),
    video_badge_label: z.string().min(1).optional(),
    testimony_badge_label: z.string().min(1).optional(),
    report_badge_label: z.string().min(1).optional(),
    report_solved_title: z.string().min(1).optional(),
    report_closed_title: z.string().min(1).optional(),
    report_culprit_label: z.string().min(1).optional(),
    report_motive_label: z.string().min(1).optional(),
    report_timeline_heading: z.string().min(1).optional(),
    report_stats_heading: z.string().min(1).optional(),
    rank_card_heading: z.string().min(1).optional(),
    rank_labels: z
      .object({
        recruta: z.string().min(1).optional(),
        investigador: z.string().min(1).optional(),
        detetive_senior: z.string().min(1).optional(),
        inspetor: z.string().min(1).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

export const CaseScoringConfigSchema = z.object({
  base_points: z.number().int().positive().default(1000),
  wrong_verdict_penalty: z.number().int().nonnegative().default(150),
  min_solved_points: z.number().int().nonnegative().default(100),
  max_verdict_attempts: z.number().int().min(1).max(10).default(3),
});

const SafeStoragePathSchema = z
  .string()
  .min(3)
  .refine(
    (val) => !val.startsWith('/') && !val.includes('\\') && !val.includes('..'),
    'storage_path deve ser um caminho relativo limpo sem "..", "\\" ou "/" inicial.',
  );

export const CaseSuspectSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  role: z.string().min(1),
  avatar_storage_path: SafeStoragePathSchema,
  short_bio: z.string().min(1),
  relationship_to_victim: z.string().min(1).optional(),
  suspected_motive: z.string().min(1).optional(),
  declared_alibi: z.string().min(1).optional(),
  interrogation_notes: z.string().min(1).optional(),
});

export const CasePreambleSchema = z.object({
  eyebrow: z.string().min(1),
  title: z.string().min(1),
  commission_text: z.string().min(1),
  video_storage_path: SafeStoragePathSchema.nullable().optional(),
  poster_storage_path: SafeStoragePathSchema.nullable().optional(),
  duration_seconds: z.number().int().positive().optional(),
  transcript: z.string().nullable().optional(),
});

export const CaseMotiveSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
});

export const TestimonySceneSchema = z.object({
  start_seconds: z.number().int().nonnegative(),
  image_storage_path: SafeStoragePathSchema,
  caption: z.string().min(1).max(240),
});

export const InteractiveHotspotPinSchema = z.object({
  id: z.string().min(1),
  x_percent: z.number().min(2).max(98),
  y_percent: z.number().min(2).max(98),
  label: z.string().min(1).max(80),
  detail: z.string().min(1).max(600),
  note_snippet: z.string().min(1).max(220).optional(),
});

export const InteractiveLedgerRowSchema = z.object({
  id: z.string().min(1),
  cells: z.array(z.string().min(1)).min(2).max(6),
  detail_note: z.string().min(1).max(400).optional(),
  duration_bar_percent: z.number().min(0).max(100).optional(),
});

export const InteractiveStripItemSchema = z.object({
  id: z.string().min(1),
  initial_char: z.string().min(1).max(2),
  primary_text: z.string().min(1).max(280),
  secondary_tag: z.string().min(1).max(100).optional(),
});

export const InteractiveClippingBlockSchema = z.object({
  id: z.string().min(1),
  kicker: z.string().min(1).max(100),
  headline: z.string().min(1).max(140),
  paragraphs: z.array(z.string().min(1)).min(1),
  note_snippet: z.string().min(1).max(220).optional(),
});

export const InteractiveEvidenceViewSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('scene_hotspots'),
    image_storage_path: SafeStoragePathSchema.optional(),
    instruction: z.string().min(1).max(260),
    footer_context: z.string().min(1).max(600).optional(),
    hotspots: z.array(InteractiveHotspotPinSchema).min(2).max(10),
  }),
  z.object({
    kind: z.literal('flippable_artifact'),
    surface: z.enum([
      'parchment_folio',
      'wax_letter',
      'thermal_fax',
      'receipt_stub',
      'carbon_copy',
    ]),
    front_label: z.string().min(1).max(80),
    front_stamp: z.string().min(1).max(40).optional(),
    front_heading: z.string().min(1).max(140),
    front_meta: z.array(z.object({ label: z.string().min(1), value: z.string().min(1) })).optional(),
    front_paragraphs: z.array(z.string().min(1)).min(1),
    back_label: z.string().min(1).max(80),
    back_heading: z.string().min(1).max(140),
    back_paragraphs: z.array(z.string().min(1)).min(1),
    back_footnote: z.string().min(1).max(300).optional(),
    note_snippet: z.string().min(1).max(220).optional(),
  }),
  z.object({
    kind: z.literal('interactive_ledger'),
    style: z.enum(['medieval_ledger', 'stone_tablets', 'cash_register', 'crt_terminal']),
    banner_title: z.string().min(1).max(120),
    banner_subtitle: z.string().min(1).max(240),
    meta_badges: z.array(z.object({ label: z.string().min(1), value: z.string().min(1) })).optional(),
    context_note: z.string().min(1).max(600).optional(),
    columns: z.array(z.string().min(1)).min(2).max(6),
    rows: z.array(InteractiveLedgerRowSchema).min(2),
    helper_tool: z.enum(['none', 'oz_to_dr', 'cr_to_brl', 'roman_ref']).default('none'),
  }),
  z.object({
    kind: z.literal('reorderable_strips'),
    style: z.enum(['parchment_strips', 'vhs_cards']),
    heading: z.string().min(1).max(140),
    instruction: z.string().min(1).max(300),
    items: z.array(InteractiveStripItemSchema).min(3).max(10),
  }),
  z.object({
    kind: z.literal('interactive_clipping'),
    style: z.enum(['medieval_chronicle', 'newspaper_90s']),
    masthead: z.string().min(1).max(120),
    edition_meta: z.string().min(1).max(160),
    main_headline: z.string().min(1).max(140),
    subheadline: z.string().min(1).max(240),
    blocks: z.array(InteractiveClippingBlockSchema).min(2).max(6),
  }),
]);

export type InteractiveEvidenceView = z.infer<typeof InteractiveEvidenceViewSchema>;

export const CaseEvidenceSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  title: z.string().min(1),
  type: EvidenceTypeSchema,
  mime_type: z.string().min(1),
  storage_path: SafeStoragePathSchema,
  duration_seconds: z.number().int().positive().nullable().optional(),
  in_world_date: z.string().min(1).max(80).nullable().optional(),
  origin_label: z.string().min(1).max(100).nullable().optional(),
  poster_storage_path: SafeStoragePathSchema.nullable().optional(),
  testimony_scenes: z.array(TestimonySceneSchema).min(1).optional(),
  interactive_view: InteractiveEvidenceViewSchema.optional(),
  summary: z.string().min(1),
  transcript: z.string().nullable(),
  is_alibi_breaker_candidate: z.boolean(),
});

export const CaseFolderSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  title: z.string().min(1),
  is_initial: z.boolean(),
  hidden_until_unlocked: z.boolean(),
  lock_prompt: z.string().min(1).nullable(),
  unlock_answers: z.array(z.string().min(1)),
  unlock_success_message: z.string().min(1).nullable(),
  evidences: z.array(CaseEvidenceSchema).min(1),
});

export const CaseHintSchema = z.object({
  id: z.string().min(1),
  folder_id: z.string().min(1),
  order: z.number().int().min(1),
  title: z.string().min(1),
  penalty_points: z.number().int().nonnegative(),
  text: z.string().min(1),
});

export const CaseTimelineEntrySchema = z.object({
  time: z.string().min(1),
  event: z.string().min(1),
});

export const CaseSolutionSchema = z.object({
  culprit_suspect_id: z.string().min(1),
  motive_id: z.string().min(1),
  key_evidence_id: z.string().min(1),
  debriefing_title: z.string().min(1),
  debriefing_markdown: z.string().min(1),
  timeline: z.array(CaseTimelineEntrySchema).min(1),
});

/** [HOOK FUTURO: Modo Mestre RPG — sempre null no MVP] */
export const CaseGmLayerSchema = z
  .object({
    guide_pdf_storage_path: SafeStoragePathSchema,
  })
  .nullable();

export const CaseBlueprintSchema = z
  .object({
    schema_version: z.literal(1),
    slug: z
      .string()
      .min(3)
      .regex(/^[a-z0-9-]+$/, 'slug deve conter apenas letras minúsculas, números e hífens'),
    era: BlueprintEraSchema.default('contemporary'),
    presentation_overrides: BlueprintPresentationOverridesSchema.optional(),
    preamble: CasePreambleSchema.nullable().optional(),
    printable_dossier_storage_path: SafeStoragePathSchema,
    scoring: CaseScoringConfigSchema,
    suspects: z.array(CaseSuspectSchema).min(2),
    motives: z.array(CaseMotiveSchema).min(2),
    folders: z.array(CaseFolderSchema).min(1),
    hints: z.array(CaseHintSchema),
    solution: CaseSolutionSchema,
    gm_layer: CaseGmLayerSchema.default(null),
  })
  .superRefine((bp, ctx) => {
    const suspectIds = new Set<string>();
    for (const s of bp.suspects) {
      if (suspectIds.has(s.id)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Suspeito duplicado: ${s.id}`, path: ['suspects'] });
      }
      suspectIds.add(s.id);
    }

    const motiveIds = new Set<string>();
    for (const m of bp.motives) {
      if (motiveIds.has(m.id)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Motivo duplicado: ${m.id}`, path: ['motives'] });
      }
      motiveIds.add(m.id);
    }

    const folderIds = new Set<string>();
    const evidenceMap = new Map<string, z.infer<typeof CaseEvidenceSchema>>();
    let initialFolderCount = 0;

    bp.folders.forEach((folder, folderIdx) => {
      if (folderIds.has(folder.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Pasta duplicada: ${folder.id}`,
          path: ['folders', folderIdx, 'id'],
        });
      }
      folderIds.add(folder.id);

      if (folder.is_initial) {
        initialFolderCount += 1;
      } else {
        if (!folder.lock_prompt) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Pasta trancada '${folder.id}' exige lock_prompt.`,
            path: ['folders', folderIdx, 'lock_prompt'],
          });
        }
        if (folder.unlock_answers.length === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Pasta trancada '${folder.id}' exige ao menos uma resposta em unlock_answers.`,
            path: ['folders', folderIdx, 'unlock_answers'],
          });
        }
      }

      folder.evidences.forEach((ev, evIdx) => {
        if (evidenceMap.has(ev.id)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Evidência duplicada: ${ev.id}`,
            path: ['folders', folderIdx, 'evidences', evIdx, 'id'],
          });
        }
        evidenceMap.set(ev.id, ev);

        // Regra histórica: gravação em vídeo é exclusiva da Era Contemporânea (Anos 90–2000)
        if (ev.type === 'video' && bp.era !== 'contemporary') {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message:
              'Gravações de vídeo (type="video") são permitidas apenas na Era Contemporânea. Use type="testimony" (depoimento com ilustrações sincronizadas) em eras antigas.',
            path: ['folders', folderIdx, 'evidences', evIdx, 'type'],
          });
        }

        // Regra de depoimento reconstituído: exige cenas ilustradas sincronizadas
        if (ev.type === 'testimony' && (!ev.testimony_scenes || ev.testimony_scenes.length === 0)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message:
              'Evidências do tipo "testimony" exigem ao menos uma cena ilustrada em testimony_scenes.',
            path: ['folders', folderIdx, 'evidences', evIdx, 'testimony_scenes'],
          });
        }
      });
    });

    if (initialFolderCount === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'O caso deve possuir ao menos uma pasta com is_initial = true.',
        path: ['folders'],
      });
    }

    const hintIds = new Set<string>();
    const folderHintOrders = new Map<string, Set<number>>();
    bp.hints.forEach((hint, hintIdx) => {
      if (hintIds.has(hint.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Dica duplicada: ${hint.id}`,
          path: ['hints', hintIdx, 'id'],
        });
      }
      hintIds.add(hint.id);

      if (!folderIds.has(hint.folder_id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Dica '${hint.id}' referencia folder_id inexistente: '${hint.folder_id}'.`,
          path: ['hints', hintIdx, 'folder_id'],
        });
      }

      const orders = folderHintOrders.get(hint.folder_id) ?? new Set<number>();
      if (orders.has(hint.order)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Ordem de dica duplicada (${hint.order}) na pasta '${hint.folder_id}'.`,
          path: ['hints', hintIdx, 'order'],
        });
      }
      orders.add(hint.order);
      folderHintOrders.set(hint.folder_id, orders);
    });

    for (const [folderId, orders] of folderHintOrders.entries()) {
      for (let expectedOrder = 1; expectedOrder <= orders.size; expectedOrder++) {
        if (!orders.has(expectedOrder)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `As dicas da pasta '${folderId}' devem ter ordem contígua iniciando em 1 (ausente order=${expectedOrder}).`,
            path: ['hints'],
          });
          break;
        }
      }
    }

    if (!suspectIds.has(bp.solution.culprit_suspect_id)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `culprit_suspect_id '${bp.solution.culprit_suspect_id}' não existe em suspects.`,
        path: ['solution', 'culprit_suspect_id'],
      });
    }

    if (!motiveIds.has(bp.solution.motive_id)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `motive_id '${bp.solution.motive_id}' não existe em motives.`,
        path: ['solution', 'motive_id'],
      });
    }

    const keyEvidence = evidenceMap.get(bp.solution.key_evidence_id);
    if (!keyEvidence) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `key_evidence_id '${bp.solution.key_evidence_id}' não existe em nenhuma pasta.`,
        path: ['solution', 'key_evidence_id'],
      });
    } else if (!keyEvidence.is_alibi_breaker_candidate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Evidência-chave '${bp.solution.key_evidence_id}' precisa ter is_alibi_breaker_candidate = true.`,
        path: ['solution', 'key_evidence_id'],
      });
    }
  });

export type EvidenceType = z.infer<typeof EvidenceTypeSchema>;
export type TestimonyScene = z.infer<typeof TestimonySceneSchema>;
export type CaseScoringConfig = z.infer<typeof CaseScoringConfigSchema>;
export type CaseSuspect = z.infer<typeof CaseSuspectSchema>;
export type CaseMotive = z.infer<typeof CaseMotiveSchema>;
export type CaseEvidence = z.infer<typeof CaseEvidenceSchema>;
export type CaseFolder = z.infer<typeof CaseFolderSchema>;
export type CaseHint = z.infer<typeof CaseHintSchema>;
export type CaseSolution = z.infer<typeof CaseSolutionSchema>;
export type CaseBlueprint = z.infer<typeof CaseBlueprintSchema>;
