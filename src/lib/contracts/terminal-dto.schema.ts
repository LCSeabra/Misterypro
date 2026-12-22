import { z } from 'zod';
import {
  BaseAvatarTraitsSchema,
  DetectiveAvatarSchema,
  EraPersonasMapSchema,
  UpsertEraPersonaRequestSchema,
} from '@/lib/presentation/detective-avatar';
import { CaseEraSchema, CasePresentationSchema } from '@/lib/presentation/era-presets';

/**
 * DTOs públicos seguros para o navegador e contratos de Request/Response das APIs.
 * Todos os objetos do TerminalStateDTO usam `.strict()` para impedir vazamento
 * acidental de campos secretos (`unlock_answers`, `storage_path`, `solution`, etc.).
 */

export const DetectiveRankSchema = z.enum([
  'recruta',
  'investigador',
  'detetive_senior',
  'inspetor',
]);

export const BadgeCodeSchema = z.enum([
  'acerto_de_primeira',
  'sem_dicas',
  'olho_clinico',
]);

export const SessionStatusSchema = z.enum(['active', 'solved', 'closed']);
export const CaseDifficultySchema = z.enum(['facil', 'medio', 'dificil']);
export const CaseCatalogStatusSchema = z.enum(['draft', 'published', 'coming_soon']);
export const EvidenceTypeDTOSchema = z.enum([
  'document',
  'photo',
  'audio',
  'video',
  'testimony',
  'record',
]);

export const EvidenceMarkSchema = z.enum(['reviewed', 'starred', 'ruled_out']);
export const EvidenceMarksMapSchema = z.record(z.string().min(1), EvidenceMarkSchema);

export const ApiErrorResponseSchema = z
  .object({
    error: z.object({
      code: z.string().min(1),
      message: z.string().min(1),
    }),
  })
  .strict();

export const ProfileSummaryDTOSchema = z
  .object({
    id: z.string().uuid(),
    email: z.string().email(),
    display_name: z.string().nullable(),
    rank: DetectiveRankSchema,
    cases_solved_count: z.number().int().nonnegative(),
    total_score: z.number().int().nonnegative(),
    badges: z.array(BadgeCodeSchema),
    selected_era: CaseEraSchema.nullable(),
    base_avatar: BaseAvatarTraitsSchema.nullable(),
    era_personas: EraPersonasMapSchema,
  })
  .strict();

export const CaseSummaryDTOSchema = z
  .object({
    id: z.string().uuid(),
    slug: z.string().min(1),
    code: z.string().min(1),
    era: CaseEraSchema,
    title: z.string().min(1),
    subtitle: z.string().min(1),
    synopsis: z.string().min(1),
    difficulty: CaseDifficultySchema,
    estimated_minutes: z.number().int().positive(),
    cover_image_url: z.string().nullable(),
    status: CaseCatalogStatusSchema,
    season_number: z.number().int().min(1),
    has_access: z.boolean(),
    session_id: z.string().uuid().nullable(),
    session_status: SessionStatusSchema.nullable(),
  })
  .strict();

export const CasesListResponseDTOSchema = z
  .object({
    profile: ProfileSummaryDTOSchema,
    cases: z.array(CaseSummaryDTOSchema),
  })
  .strict();

export const TestimonySceneDTOSchema = z
  .object({
    start_seconds: z.number().int().nonnegative(),
    image_signed_url: z.string().url(),
    caption: z.string().min(1),
  })
  .strict();

export const InteractiveHotspotPinDTOSchema = z
  .object({
    id: z.string().min(1),
    x_percent: z.number().min(2).max(98),
    y_percent: z.number().min(2).max(98),
    label: z.string().min(1),
    detail: z.string().min(1),
    note_snippet: z.string().min(1).optional(),
  })
  .strict();

export const InteractiveLedgerRowDTOSchema = z
  .object({
    id: z.string().min(1),
    cells: z.array(z.string().min(1)).min(2).max(6),
    detail_note: z.string().min(1).optional(),
    duration_bar_percent: z.number().min(0).max(100).optional(),
  })
  .strict();

export const InteractiveStripItemDTOSchema = z
  .object({
    id: z.string().min(1),
    initial_char: z.string().min(1).max(2),
    primary_text: z.string().min(1),
    secondary_tag: z.string().min(1).optional(),
  })
  .strict();

export const InteractiveClippingBlockDTOSchema = z
  .object({
    id: z.string().min(1),
    kicker: z.string().min(1),
    headline: z.string().min(1),
    paragraphs: z.array(z.string().min(1)).min(1),
    note_snippet: z.string().min(1).optional(),
  })
  .strict();

export const InteractiveEvidenceViewDTOSchema = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('scene_hotspots'),
      image_signed_url: z.string().url().optional(),
      instruction: z.string().min(1),
      footer_context: z.string().min(1).optional(),
      hotspots: z.array(InteractiveHotspotPinDTOSchema).min(2).max(10),
    })
    .strict(),
  z
    .object({
      kind: z.literal('flippable_artifact'),
      surface: z.enum([
        'parchment_folio',
        'wax_letter',
        'thermal_fax',
        'receipt_stub',
        'carbon_copy',
      ]),
      front_label: z.string().min(1),
      front_stamp: z.string().min(1).optional(),
      front_heading: z.string().min(1),
      front_meta: z
        .array(z.object({ label: z.string().min(1), value: z.string().min(1) }).strict())
        .optional(),
      front_paragraphs: z.array(z.string().min(1)).min(1),
      back_label: z.string().min(1),
      back_heading: z.string().min(1),
      back_paragraphs: z.array(z.string().min(1)).min(1),
      back_footnote: z.string().min(1).optional(),
      note_snippet: z.string().min(1).optional(),
    })
    .strict(),
  z
    .object({
      kind: z.literal('interactive_ledger'),
      style: z.enum(['medieval_ledger', 'stone_tablets', 'cash_register', 'crt_terminal']),
      banner_title: z.string().min(1),
      banner_subtitle: z.string().min(1),
      meta_badges: z
        .array(z.object({ label: z.string().min(1), value: z.string().min(1) }).strict())
        .optional(),
      context_note: z.string().min(1).optional(),
      columns: z.array(z.string().min(1)).min(2).max(6),
      rows: z.array(InteractiveLedgerRowDTOSchema).min(2),
      helper_tool: z.enum(['none', 'oz_to_dr', 'cr_to_brl', 'roman_ref']),
    })
    .strict(),
  z
    .object({
      kind: z.literal('reorderable_strips'),
      style: z.enum(['parchment_strips', 'vhs_cards']),
      heading: z.string().min(1),
      instruction: z.string().min(1),
      items: z.array(InteractiveStripItemDTOSchema).min(3).max(10),
    })
    .strict(),
  z
    .object({
      kind: z.literal('interactive_clipping'),
      style: z.enum(['medieval_chronicle', 'newspaper_90s']),
      masthead: z.string().min(1),
      edition_meta: z.string().min(1),
      main_headline: z.string().min(1),
      subheadline: z.string().min(1),
      blocks: z.array(InteractiveClippingBlockDTOSchema).min(2).max(6),
    })
    .strict(),
]);

export type InteractiveEvidenceViewDTO = z.infer<typeof InteractiveEvidenceViewDTOSchema>;

export const EvidenceDTOSchema = z
  .object({
    id: z.string().min(1),
    code: z.string().min(1),
    title: z.string().min(1),
    type: EvidenceTypeDTOSchema,
    mime_type: z.string().min(1),
    signed_url: z.string().url(),
    duration_seconds: z.number().int().positive().nullable().optional(),
    in_world_date: z.string().nullable().optional(),
    origin_label: z.string().nullable().optional(),
    poster_signed_url: z.string().url().nullable().optional(),
    testimony_scenes: z.array(TestimonySceneDTOSchema).optional(),
    interactive_view: InteractiveEvidenceViewDTOSchema.optional(),
    summary: z.string().min(1),
    transcript: z.string().nullable(),
  })
  .strict();

export const FolderDTOSchema = z
  .object({
    id: z.string().min(1),
    code: z.string().min(1),
    title: z.string().min(1),
    is_unlocked: z.boolean(),
    lock_prompt: z.string().nullable(),
    evidences: z.array(EvidenceDTOSchema),
  })
  .strict()
  .superRefine((folder, ctx) => {
    if (!folder.is_unlocked && folder.evidences.length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'ANTI-SPOILER VIOLATION: Pasta trancada nunca pode conter evidências no DTO.',
        path: ['evidences'],
      });
    }
  });

export const HintDTOSchema = z
  .object({
    id: z.string().min(1),
    folder_id: z.string().min(1),
    order: z.number().int().min(1),
    title: z.string().min(1),
    penalty_points: z.number().int().nonnegative(),
    is_revealed: z.boolean(),
    can_reveal: z.boolean(),
    text: z.string().nullable(),
  })
  .strict()
  .superRefine((hint, ctx) => {
    if (!hint.is_revealed && hint.text !== null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'ANTI-SPOILER VIOLATION: Dica não revelada deve ter text = null.',
        path: ['text'],
      });
    }
  });

export const PreambleDTOSchema = z
  .object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    commission_text: z.string().min(1),
    video_signed_url: z.string().url().nullable().optional(),
    poster_signed_url: z.string().url().nullable().optional(),
    duration_seconds: z.number().int().positive().optional(),
    transcript: z.string().nullable().optional(),
  })
  .strict();

export const VerdictSuspectOptionDTOSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    role: z.string().min(1),
    short_bio: z.string().min(1),
    relationship_to_victim: z.string().min(1).optional(),
    suspected_motive: z.string().min(1).optional(),
    declared_alibi: z.string().min(1).optional(),
    interrogation_notes: z.string().min(1).optional(),
    avatar_signed_url: z.string().url(),
  })
  .strict();

export const VerdictMotiveOptionDTOSchema = z
  .object({
    id: z.string().min(1),
    label: z.string().min(1),
  })
  .strict();

export const VerdictEvidenceOptionDTOSchema = z
  .object({
    id: z.string().min(1),
    code: z.string().min(1),
    title: z.string().min(1),
  })
  .strict();

export const ScoreBucketKeySchema = z.enum(['0', '100_599', '600_799', '800_999', '1000']);

export const ScoreDistributionItemDTOSchema = z
  .object({
    bucket: ScoreBucketKeySchema,
    label: z.string().min(1),
    count: z.number().int().nonnegative(),
    percent: z.number().min(0).max(100),
  })
  .strict();

export const CommunityStatsDTOSchema = z
  .object({
    total_finished: z.number().int().nonnegative(),
    solve_rate_percent: z.number().min(0).max(100),
    first_try_rate_percent: z.number().min(0).max(100),
    no_hint_rate_percent: z.number().min(0).max(100),
    perfect_score_rate_percent: z.number().min(0).max(100),
    avg_solve_minutes: z.number().nonnegative(),
    fastest_solve_minutes: z.number().nonnegative().nullable(),
    avg_hints_used: z.number().nonnegative(),
    avg_wrong_unlocks: z.number().nonnegative(),
    score_distribution: z.array(ScoreDistributionItemDTOSchema),
    first_attempt_suspect_breakdown: z.array(
      z
        .object({
          suspect_id: z.string().min(1),
          suspect_name: z.string().min(1),
          percent: z.number().min(0).max(100),
        })
        .strict(),
    ),
    first_attempt_motive_breakdown: z.array(
      z
        .object({
          motive_id: z.string().min(1),
          motive_label: z.string().min(1),
          percent: z.number().min(0).max(100),
        })
        .strict(),
    ),
    hardest_folder: z
      .object({
        folder_id: z.string().min(1),
        folder_code: z.string().min(1),
        folder_title: z.string().min(1),
        wrong_attempts_total: z.number().int().positive(),
      })
      .strict()
      .nullable(),
  })
  .strict();

export const InvestigatorArchetypeCodeSchema = z.enum([
  'mente_cirurgica',
  'perito_metodico',
  'intuicao_implacavel',
  'detetive_resiliente',
  'inquerito_arquivado',
]);

export const AutopsyStepKindSchema = z.enum([
  'session_started',
  'unlock_failed',
  'folder_unlocked',
  'hint_revealed',
  'verdict_failed',
  'verdict_resolved',
]);

export const AutopsyTimelineStepDTOSchema = z
  .object({
    offset_seconds: z.number().int().nonnegative(),
    offset_label: z.string().min(1),
    kind: AutopsyStepKindSchema,
    label: z.string().min(1),
    detail: z.string().nullable(),
  })
  .strict();

export const SessionAutopsyDTOSchema = z
  .object({
    duration_seconds: z.number().int().nonnegative(),
    base_points: z.number().int().positive(),
    hint_penalty_points: z.number().int().nonnegative(),
    verdict_penalty_points: z.number().int().nonnegative(),
    final_score: z.number().int().nonnegative(),
    score_percentile: z.number().min(0).max(100),
    unlock_attempts_total: z.number().int().nonnegative(),
    unlock_first_try_count: z.number().int().nonnegative(),
    unlock_accuracy_percent: z.number().min(0).max(100),
    folders_unlocked_count: z.number().int().nonnegative(),
    folders_total_count: z.number().int().positive(),
    hidden_folders_discovered_count: z.number().int().nonnegative(),
    hidden_folders_total_count: z.number().int().nonnegative(),
    evidences_unlocked_count: z.number().int().nonnegative(),
    evidences_reviewed_count: z.number().int().nonnegative(),
    evidences_starred_count: z.number().int().nonnegative(),
    key_evidence_was_starred: z.boolean(),
    archetype: z
      .object({
        code: InvestigatorArchetypeCodeSchema,
        title: z.string().min(1),
        description: z.string().min(1),
      })
      .strict(),
    curiosities: z.array(
      z
        .object({
          title: z.string().min(1),
          detail: z.string().min(1),
        })
        .strict(),
    ),
    journey_steps: z.array(AutopsyTimelineStepDTOSchema),
  })
  .strict();

export const OfficialRecordSummaryDTOSchema = z
  .object({
    status: z.enum(['solved', 'closed']),
    final_score: z.number().int().nonnegative(),
    duration_seconds: z.number().int().nonnegative(),
    verdict_attempts: z.number().int().positive(),
    hints_used_count: z.number().int().nonnegative(),
    earned_badges: z.array(BadgeCodeSchema),
    completed_at: z.string().min(1),
    rank_position: z.number().int().positive().nullable(),
  })
  .strict();

export const CaseLeaderboardEntryDTOSchema = z
  .object({
    position: z.number().int().positive(),
    is_current_user: z.boolean(),
    codename: z.string().min(1),
    rank: DetectiveRankSchema,
    avatar: DetectiveAvatarSchema.nullable(),
    final_score: z.number().int().nonnegative(),
    duration_seconds: z.number().int().nonnegative(),
    earned_badges: z.array(BadgeCodeSchema),
  })
  .strict();

export const CaseLeaderboardDTOSchema = z
  .object({
    total_ranked_solvers: z.number().int().nonnegative(),
    current_user_position: z.number().int().positive().nullable(),
    entries: z.array(CaseLeaderboardEntryDTOSchema),
  })
  .strict();

export const GlobalLeaderboardEntryDTOSchema = z
  .object({
    position: z.number().int().positive(),
    is_current_user: z.boolean(),
    codename: z.string().min(1),
    rank: DetectiveRankSchema,
    era: CaseEraSchema,
    avatar: DetectiveAvatarSchema.nullable(),
    cases_solved_count: z.number().int().nonnegative(),
    total_score: z.number().int().nonnegative(),
    badges_count: z.number().int().nonnegative(),
  })
  .strict();

export const GlobalLeaderboardResponseDTOSchema = z
  .object({
    total_ranked_agents: z.number().int().nonnegative(),
    current_user_position: z.number().int().positive().nullable(),
    entries: z.array(GlobalLeaderboardEntryDTOSchema),
  })
  .strict();

export const ResolutionDTOSchema = z
  .object({
    final_score: z.number().int().nonnegative(),
    earned_badges: z.array(BadgeCodeSchema),
    solution: z
      .object({
        culprit_suspect_id: z.string().min(1),
        motive_id: z.string().min(1),
        key_evidence_id: z.string().min(1),
        debriefing_title: z.string().min(1),
        debriefing_markdown: z.string().min(1),
        timeline: z.array(
          z
            .object({
              time: z.string().min(1),
              event: z.string().min(1),
            })
            .strict(),
        ),
      })
      .strict(),
    community_stats: CommunityStatsDTOSchema,
    autopsy: SessionAutopsyDTOSchema.optional(),
    official_record: OfficialRecordSummaryDTOSchema.nullable().optional(),
    case_leaderboard: CaseLeaderboardDTOSchema.optional(),
  })
  .strict();

export const TerminalStateDTOSchema = z
  .object({
    session_id: z.string().uuid(),
    case_slug: z.string().min(1),
    case_code: z.string().min(1),
    case_title: z.string().min(1),
    presentation: CasePresentationSchema,
    preamble: PreambleDTOSchema.nullable().optional(),
    status: SessionStatusSchema,
    is_replay: z.boolean(),
    replay_count: z.number().int().nonnegative(),
    verdict_attempts: z.number().int().nonnegative(),
    max_verdict_attempts: z.number().int().positive(),
    projected_max_score: z.number().int().nonnegative(),
    has_printable_dossier: z.boolean(),
    investigator_notes: z.string().max(12000),
    evidence_marks: EvidenceMarksMapSchema,
    folders: z.array(FolderDTOSchema),
    hints: z.array(HintDTOSchema),
    verdict_options: z
      .object({
        suspects: z.array(VerdictSuspectOptionDTOSchema),
        motives: z.array(VerdictMotiveOptionDTOSchema),
        eligible_evidences: z.array(VerdictEvidenceOptionDTOSchema),
      })
      .strict(),
    resolution: ResolutionDTOSchema.nullable(),
  })
  .strict()
  .superRefine((dto, ctx) => {
    if (dto.status === 'active' && dto.resolution !== null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'ANTI-SPOILER VIOLATION: Sessão ativa jamais pode incluir resolution.',
        path: ['resolution'],
      });
    }
  });

// --- Contratos de Request / Response dos Endpoints ---

export const UpdateSelectedEraRequestSchema = z
  .object({
    selected_era: CaseEraSchema,
  })
  .strict();

export const ProfileMutationResponseSchema = z
  .object({
    profile: ProfileSummaryDTOSchema,
  })
  .strict();

export const UpdateSessionNotesRequestSchema = z
  .object({
    notes: z.string().max(12000, 'O caderno aceita no máximo 12.000 caracteres.'),
  })
  .strict();

export const UpdateSessionNotesResponseSchema = z
  .object({
    saved: z.literal(true),
    length: z.number().int().nonnegative(),
  })
  .strict();

export const UpdateEvidenceMarkRequestSchema = z
  .object({
    evidence_id: z.string().min(1).max(120),
    mark: EvidenceMarkSchema.nullable(),
  })
  .strict();

export const UpdateEvidenceMarkResponseSchema = z
  .object({
    saved: z.literal(true),
    evidence_marks: EvidenceMarksMapSchema,
  })
  .strict();

export const ReplaySessionRequestSchema = z
  .object({
    clear_notes: z.boolean().default(false),
  })
  .strict();

export const ReplaySessionResponseSchema = z
  .object({
    session_id: z.string().uuid(),
    is_replay: z.literal(true),
    replay_count: z.number().int().positive(),
    redirect_to: z.string().min(1),
  })
  .strict();

export const StartSessionRequestSchema = z
  .object({
    case_slug: z.string().min(3).max(120),
  })
  .strict();

export const StartSessionResponseSchema = z
  .object({
    session_id: z.string().uuid(),
    status: SessionStatusSchema,
  })
  .strict();

export const UnlockFolderRequestSchema = z
  .object({
    folder_id: z.string().min(1).max(120),
    answer: z.string().trim().min(1, 'Informe a senha ou pista de desbloqueio.').max(120),
  })
  .strict();

export const UnlockFolderResponseSchema = z.discriminatedUnion('unlocked', [
  z
    .object({
      unlocked: z.literal(true),
      message: z.string().min(1),
      state: TerminalStateDTOSchema,
    })
    .strict(),
  z
    .object({
      unlocked: z.literal(false),
      attempts_left_in_window: z.number().int().nonnegative(),
    })
    .strict(),
]);

export const RevealHintRequestSchema = z
  .object({
    hint_id: z.string().min(1).max(120),
  })
  .strict();

export const RevealHintResponseSchema = z
  .object({
    hint_id: z.string().min(1),
    text: z.string().min(1),
    penalty_points: z.number().int().nonnegative(),
    projected_max_score: z.number().int().nonnegative(),
  })
  .strict();

export const SubmitVerdictRequestSchema = z
  .object({
    suspect_id: z.string().min(1).max(120),
    motive_id: z.string().min(1).max(120),
    evidence_id: z.string().min(1).max(120),
  })
  .strict();

export const SubmitVerdictResponseSchema = z.discriminatedUnion('resolved', [
  z
    .object({
      resolved: z.literal(false),
      correct: z.literal(false),
      matched_count: z.union([z.literal(0), z.literal(1), z.literal(2)]),
      attempts_used: z.number().int().positive(),
      attempts_remaining: z.number().int().positive(),
    })
    .strict(),
  z
    .object({
      resolved: z.literal(true),
      correct: z.boolean(),
      redirect_to: z.string().min(1),
    })
    .strict(),
]);

export const DossierPdfResponseSchema = z
  .object({
    download_url: z.string().url(),
    expires_in_seconds: z.number().int().positive(),
  })
  .strict();

export { UpsertEraPersonaRequestSchema };

export type DetectiveRank = z.infer<typeof DetectiveRankSchema>;
export type BadgeCode = z.infer<typeof BadgeCodeSchema>;
export type SessionStatus = z.infer<typeof SessionStatusSchema>;
export type CaseDifficulty = z.infer<typeof CaseDifficultySchema>;
export type EvidenceMark = z.infer<typeof EvidenceMarkSchema>;
export type EvidenceMarksMap = z.infer<typeof EvidenceMarksMapSchema>;
export type TestimonySceneDTO = z.infer<typeof TestimonySceneDTOSchema>;
export type PreambleDTO = z.infer<typeof PreambleDTOSchema>;
export type ProfileSummaryDTO = z.infer<typeof ProfileSummaryDTOSchema>;
export type CaseSummaryDTO = z.infer<typeof CaseSummaryDTOSchema>;
export type EvidenceDTO = z.infer<typeof EvidenceDTOSchema>;
export type FolderDTO = z.infer<typeof FolderDTOSchema>;
export type HintDTO = z.infer<typeof HintDTOSchema>;
export type ScoreBucketKey = z.infer<typeof ScoreBucketKeySchema>;
export type ScoreDistributionItemDTO = z.infer<typeof ScoreDistributionItemDTOSchema>;
export type CommunityStatsDTO = z.infer<typeof CommunityStatsDTOSchema>;
export type InvestigatorArchetypeCode = z.infer<typeof InvestigatorArchetypeCodeSchema>;
export type AutopsyTimelineStepDTO = z.infer<typeof AutopsyTimelineStepDTOSchema>;
export type SessionAutopsyDTO = z.infer<typeof SessionAutopsyDTOSchema>;
export type OfficialRecordSummaryDTO = z.infer<typeof OfficialRecordSummaryDTOSchema>;
export type CaseLeaderboardEntryDTO = z.infer<typeof CaseLeaderboardEntryDTOSchema>;
export type CaseLeaderboardDTO = z.infer<typeof CaseLeaderboardDTOSchema>;
export type GlobalLeaderboardEntryDTO = z.infer<typeof GlobalLeaderboardEntryDTOSchema>;
export type GlobalLeaderboardResponseDTO = z.infer<typeof GlobalLeaderboardResponseDTOSchema>;
export type ResolutionDTO = z.infer<typeof ResolutionDTOSchema>;
export type TerminalStateDTO = z.infer<typeof TerminalStateDTOSchema>;
export type UpdateSelectedEraRequest = z.infer<typeof UpdateSelectedEraRequestSchema>;
export type UpdateSessionNotesRequest = z.infer<typeof UpdateSessionNotesRequestSchema>;
export type UpdateSessionNotesResponse = z.infer<typeof UpdateSessionNotesResponseSchema>;
export type UpdateEvidenceMarkRequest = z.infer<typeof UpdateEvidenceMarkRequestSchema>;
export type UpdateEvidenceMarkResponse = z.infer<typeof UpdateEvidenceMarkResponseSchema>;
export type ReplaySessionRequest = z.infer<typeof ReplaySessionRequestSchema>;
export type ReplaySessionResponse = z.infer<typeof ReplaySessionResponseSchema>;
export type StartSessionRequest = z.infer<typeof StartSessionRequestSchema>;
export type UnlockFolderRequest = z.infer<typeof UnlockFolderRequestSchema>;
export type UnlockFolderResponse = z.infer<typeof UnlockFolderResponseSchema>;
export type RevealHintRequest = z.infer<typeof RevealHintRequestSchema>;
export type RevealHintResponse = z.infer<typeof RevealHintResponseSchema>;
export type SubmitVerdictRequest = z.infer<typeof SubmitVerdictRequestSchema>;
export type SubmitVerdictResponse = z.infer<typeof SubmitVerdictResponseSchema>;
export type DossierPdfResponse = z.infer<typeof DossierPdfResponseSchema>;
