import { z } from 'zod';
import {
  BaseAvatarTraitsSchema,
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
export const EvidenceTypeDTOSchema = z.enum(['document', 'photo', 'audio', 'record']);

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

export const EvidenceDTOSchema = z
  .object({
    id: z.string().min(1),
    code: z.string().min(1),
    title: z.string().min(1),
    type: EvidenceTypeDTOSchema,
    mime_type: z.string().min(1),
    signed_url: z.string().url(),
    duration_seconds: z.number().int().positive().nullable().optional(),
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

export const VerdictSuspectOptionDTOSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    role: z.string().min(1),
    short_bio: z.string().min(1),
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

export const CommunityStatsDTOSchema = z
  .object({
    total_finished: z.number().int().nonnegative(),
    solve_rate_percent: z.number().min(0).max(100),
    first_try_rate_percent: z.number().min(0).max(100),
    no_hint_rate_percent: z.number().min(0).max(100),
    avg_solve_minutes: z.number().nonnegative(),
    first_attempt_suspect_breakdown: z.array(
      z
        .object({
          suspect_id: z.string().min(1),
          suspect_name: z.string().min(1),
          percent: z.number().min(0).max(100),
        })
        .strict(),
    ),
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
  })
  .strict();

export const TerminalStateDTOSchema = z
  .object({
    session_id: z.string().uuid(),
    case_slug: z.string().min(1),
    case_code: z.string().min(1),
    case_title: z.string().min(1),
    presentation: CasePresentationSchema,
    status: SessionStatusSchema,
    verdict_attempts: z.number().int().nonnegative(),
    max_verdict_attempts: z.number().int().positive(),
    projected_max_score: z.number().int().nonnegative(),
    has_printable_dossier: z.boolean(),
    investigator_notes: z.string().max(12000),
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
export type ProfileSummaryDTO = z.infer<typeof ProfileSummaryDTOSchema>;
export type CaseSummaryDTO = z.infer<typeof CaseSummaryDTOSchema>;
export type EvidenceDTO = z.infer<typeof EvidenceDTOSchema>;
export type FolderDTO = z.infer<typeof FolderDTOSchema>;
export type HintDTO = z.infer<typeof HintDTOSchema>;
export type CommunityStatsDTO = z.infer<typeof CommunityStatsDTOSchema>;
export type ResolutionDTO = z.infer<typeof ResolutionDTOSchema>;
export type TerminalStateDTO = z.infer<typeof TerminalStateDTOSchema>;
export type UpdateSelectedEraRequest = z.infer<typeof UpdateSelectedEraRequestSchema>;
export type UpdateSessionNotesRequest = z.infer<typeof UpdateSessionNotesRequestSchema>;
export type UpdateSessionNotesResponse = z.infer<typeof UpdateSessionNotesResponseSchema>;
export type StartSessionRequest = z.infer<typeof StartSessionRequestSchema>;
export type UnlockFolderRequest = z.infer<typeof UnlockFolderRequestSchema>;
export type UnlockFolderResponse = z.infer<typeof UnlockFolderResponseSchema>;
export type RevealHintRequest = z.infer<typeof RevealHintRequestSchema>;
export type RevealHintResponse = z.infer<typeof RevealHintResponseSchema>;
export type SubmitVerdictRequest = z.infer<typeof SubmitVerdictRequestSchema>;
export type SubmitVerdictResponse = z.infer<typeof SubmitVerdictResponseSchema>;
export type DossierPdfResponse = z.infer<typeof DossierPdfResponseSchema>;
