import type {
  CaseBlueprint,
  InteractiveEvidenceView,
} from '@/lib/contracts/case-blueprint.schema';
import {
  TerminalStateDTOSchema,
  type BadgeCode,
  type CaseLeaderboardDTO,
  type CommunityStatsDTO,
  type EvidenceMarksMap,
  type FolderDTO,
  type HintDTO,
  type InteractiveEvidenceViewDTO,
  type OfficialRecordSummaryDTO,
  type SessionAutopsyDTO,
  type SessionStatus,
  type TerminalStateDTO,
} from '@/lib/contracts/terminal-dto.schema';
import { buildScoreDistribution } from '@/lib/engine/analytics';
import { canRevealHint } from '@/lib/engine/hints';
import { calculateProjectedMaxScore } from '@/lib/engine/scoring';
import { resolveCasePresentation } from '@/lib/presentation/era-presets';

export interface RawCommunityStatsRow {
  total_finished: number;
  total_solved: number;
  first_try_solves: number;
  no_hint_solves: number;
  total_solve_duration_seconds: number;
  fastest_solve_seconds?: number | null;
  total_hints_used?: number;
  total_wrong_unlocks?: number;
  perfect_score_solves?: number;
  score_bucket_counts?: Record<string, number> | null;
  first_attempt_suspect_counts: Record<string, number> | null;
  first_attempt_motive_counts?: Record<string, number> | null;
  folder_wrong_attempt_counts?: Record<string, number> | null;
}

export interface SessionProjectionRow {
  id: string;
  status: SessionStatus;
  is_replay?: boolean;
  replay_count?: number;
  unlocked_folder_ids: readonly string[];
  revealed_hint_ids: readonly string[];
  verdict_attempts: number;
  final_score: number | null;
  earned_badges: readonly BadgeCode[];
  investigator_notes?: string;
  evidence_marks?: EvidenceMarksMap;
}

export interface CaseHeaderMeta {
  slug: string;
  code: string;
  title: string;
}

export interface ProjectTerminalStateInput {
  caseMeta: CaseHeaderMeta;
  blueprint: CaseBlueprint;
  session: SessionProjectionRow;
  signedUrlMap: Readonly<Record<string, string>>;
  communityStats?: RawCommunityStatsRow | null;
  autopsy?: SessionAutopsyDTO;
  officialRecord?: OfficialRecordSummaryDTO | null;
  caseLeaderboard?: CaseLeaderboardDTO;
}

function roundPercent(part: number, total: number): number {
  if (total <= 0) {
    return 0;
  }
  return Math.round((part / total) * 1000) / 10;
}

function roundTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Retorna EXATAMENTE os storage_paths autorizados para assinatura nesta sessão:
 * - Avatares de suspeitos do caso.
 * - Evidências (incluindo poster_storage_path e cenas de testimony_scenes)
 *   pertencentes estritamente às pastas em `unlockedFolderIds`.
 *
 * Jamais inclui arquivos de pastas trancadas, `gm_layer` ou `printable_dossier_storage_path`.
 */
export function collectRequiredStoragePaths(
  blueprint: CaseBlueprint,
  unlockedFolderIds: readonly string[],
): string[] {
  const unlockedSet = new Set(unlockedFolderIds);
  const paths = new Set<string>();

  if (blueprint.preamble?.video_storage_path) {
    paths.add(blueprint.preamble.video_storage_path);
  }
  if (blueprint.preamble?.poster_storage_path) {
    paths.add(blueprint.preamble.poster_storage_path);
  }

  for (const suspect of blueprint.suspects) {
    paths.add(suspect.avatar_storage_path);
  }

  for (const folder of blueprint.folders) {
    if (!unlockedSet.has(folder.id)) {
      continue;
    }
    for (const evidence of folder.evidences) {
      paths.add(evidence.storage_path);
      if (evidence.poster_storage_path) {
        paths.add(evidence.poster_storage_path);
      }
      if (evidence.testimony_scenes) {
        for (const scene of evidence.testimony_scenes) {
          paths.add(scene.image_storage_path);
        }
      }
      if (
        evidence.interactive_view?.kind === 'scene_hotspots' &&
        evidence.interactive_view.image_storage_path
      ) {
        paths.add(evidence.interactive_view.image_storage_path);
      }
    }
  }

  return Array.from(paths);
}

/**
 * Converte agregados brutos de `case_community_stats` em `CommunityStatsDTO` seguro
 * (sem risco de divisão por zero).
 */
export function projectCommunityStats(
  blueprint: CaseBlueprint,
  rawStats: RawCommunityStatsRow | null | undefined,
): CommunityStatsDTO {
  const stats: RawCommunityStatsRow = rawStats ?? {
    total_finished: 0,
    total_solved: 0,
    first_try_solves: 0,
    no_hint_solves: 0,
    total_solve_duration_seconds: 0,
    fastest_solve_seconds: null,
    total_hints_used: 0,
    total_wrong_unlocks: 0,
    perfect_score_solves: 0,
    score_bucket_counts: {},
    first_attempt_suspect_counts: {},
    first_attempt_motive_counts: {},
    folder_wrong_attempt_counts: {},
  };

  const suspectCounts = stats.first_attempt_suspect_counts ?? {};
  const totalSuspectAccusations = blueprint.suspects.reduce(
    (acc, suspect) => acc + Math.max(0, Number(suspectCounts[suspect.id] ?? 0)),
    0,
  );

  const motiveCounts = stats.first_attempt_motive_counts ?? {};
  const totalMotiveAccusations = blueprint.motives.reduce(
    (acc, motive) => acc + Math.max(0, Number(motiveCounts[motive.id] ?? 0)),
    0,
  );

  const avgSolveMinutes =
    stats.total_solved > 0
      ? roundTenth(stats.total_solve_duration_seconds / stats.total_solved / 60)
      : 0;

  const fastestSolveMinutes =
    stats.fastest_solve_seconds && stats.fastest_solve_seconds > 0
      ? roundTenth(stats.fastest_solve_seconds / 60)
      : null;

  const avgHintsUsed =
    stats.total_finished > 0
      ? roundTenth((stats.total_hints_used ?? 0) / stats.total_finished)
      : 0;

  const avgWrongUnlocks =
    stats.total_finished > 0
      ? roundTenth((stats.total_wrong_unlocks ?? 0) / stats.total_finished)
      : 0;

  // Identifica qual pasta não-oculta gerou mais erros de senha na comunidade
  let hardestFolder: CommunityStatsDTO['hardest_folder'] = null;
  const folderFailMap = stats.folder_wrong_attempt_counts ?? {};
  let maxFolderFails = 0;

  for (const folder of blueprint.folders) {
    if (folder.is_initial) continue;
    const fails = Math.max(0, Number(folderFailMap[folder.id] ?? 0));
    if (fails > maxFolderFails) {
      maxFolderFails = fails;
      hardestFolder = {
        folder_id: folder.id,
        folder_code: folder.code,
        folder_title: folder.title,
        wrong_attempts_total: fails,
      };
    }
  }

  return {
    total_finished: stats.total_finished,
    solve_rate_percent: roundPercent(stats.total_solved, stats.total_finished),
    first_try_rate_percent: roundPercent(stats.first_try_solves, stats.total_finished),
    no_hint_rate_percent: roundPercent(stats.no_hint_solves, stats.total_finished),
    perfect_score_rate_percent: roundPercent(
      stats.perfect_score_solves ?? 0,
      stats.total_finished,
    ),
    avg_solve_minutes: avgSolveMinutes,
    fastest_solve_minutes: fastestSolveMinutes,
    avg_hints_used: avgHintsUsed,
    avg_wrong_unlocks: avgWrongUnlocks,
    score_distribution: buildScoreDistribution(
      stats.score_bucket_counts,
      stats.total_finished,
    ),
    first_attempt_suspect_breakdown: blueprint.suspects.map((suspect) => ({
      suspect_id: suspect.id,
      suspect_name: suspect.name,
      percent: roundPercent(
        Math.max(0, Number(suspectCounts[suspect.id] ?? 0)),
        totalSuspectAccusations,
      ),
    })),
    first_attempt_motive_breakdown: blueprint.motives.map((motive) => ({
      motive_id: motive.id,
      motive_label: motive.label,
      percent: roundPercent(
        Math.max(0, Number(motiveCounts[motive.id] ?? 0)),
        totalMotiveAccusations,
      ),
    })),
    hardest_folder: hardestFolder,
  };
}

function requireSignedUrl(signedUrlMap: Readonly<Record<string, string>>, storagePath: string): string {
  const url = signedUrlMap[storagePath];
  if (!url) {
    throw new Error(`Signed URL ausente para o ativo autorizado: ${storagePath}`);
  }
  return url;
}

function projectInteractiveView(
  view: InteractiveEvidenceView,
  signedUrlMap: Readonly<Record<string, string>>,
): InteractiveEvidenceViewDTO {
  if (view.kind === 'scene_hotspots') {
    const { image_storage_path, ...rest } = view;
    return {
      ...rest,
      ...(image_storage_path
        ? { image_signed_url: requireSignedUrl(signedUrlMap, image_storage_path) }
        : {}),
    };
  }
  return view;
}

/**
 * Barreira central anti-spoiler por lista branca:
 * Converte `CaseBlueprint` (segredo de servidor) + estado da sessão em `TerminalStateDTO` seguro.
 * Valida o resultado final contra `TerminalStateDTOSchema` (.strict() + invariantes anti-spoiler).
 */
export function projectTerminalState(input: ProjectTerminalStateInput): TerminalStateDTO {
  const {
    caseMeta,
    blueprint,
    session,
    signedUrlMap,
    communityStats,
    autopsy,
    officialRecord,
    caseLeaderboard,
  } = input;
  const unlockedSet = new Set(session.unlocked_folder_ids);
  const revealedHintSet = new Set(session.revealed_hint_ids);

  const folders: FolderDTO[] = [];
  const eligibleEvidences: Array<{ id: string; code: string; title: string }> = [];
  const unlockedEvidenceIds = new Set<string>();

  for (const folder of blueprint.folders) {
    const isUnlocked = unlockedSet.has(folder.id);

    if (!isUnlocked && folder.hidden_until_unlocked) {
      // Pasta oculta nunca vaza nem metadados antes de ser destravada
      continue;
    }

    if (!isUnlocked) {
      folders.push({
        id: folder.id,
        code: folder.code,
        title: folder.title,
        is_unlocked: false,
        lock_prompt: folder.lock_prompt,
        evidences: [],
      });
      continue;
    }

    const projectedEvidences = folder.evidences.map((ev) => {
      unlockedEvidenceIds.add(ev.id);
      if (ev.is_alibi_breaker_candidate) {
        eligibleEvidences.push({ id: ev.id, code: ev.code, title: ev.title });
      }
      return {
        id: ev.id,
        code: ev.code,
        title: ev.title,
        type: ev.type,
        mime_type: ev.mime_type,
        signed_url: requireSignedUrl(signedUrlMap, ev.storage_path),
        ...(ev.duration_seconds !== undefined ? { duration_seconds: ev.duration_seconds } : {}),
        ...(ev.in_world_date !== undefined ? { in_world_date: ev.in_world_date } : {}),
        ...(ev.origin_label !== undefined ? { origin_label: ev.origin_label } : {}),
        ...(ev.poster_storage_path
          ? { poster_signed_url: requireSignedUrl(signedUrlMap, ev.poster_storage_path) }
          : {}),
        ...(ev.testimony_scenes
          ? {
              testimony_scenes: ev.testimony_scenes.map((sc) => ({
                start_seconds: sc.start_seconds,
                image_signed_url: requireSignedUrl(signedUrlMap, sc.image_storage_path),
                caption: sc.caption,
              })),
            }
          : {}),
        ...(ev.interactive_view
          ? { interactive_view: projectInteractiveView(ev.interactive_view, signedUrlMap) }
          : {}),
        summary: ev.summary,
        transcript: ev.transcript,
      };
    });

    folders.push({
      id: folder.id,
      code: folder.code,
      title: folder.title,
      is_unlocked: true,
      lock_prompt: null,
      evidences: projectedEvidences,
    });
  }

  // Sanitiza evidence_marks projetando apenas IDs de evidências efetivamente desbloqueadas
  const safeEvidenceMarks: EvidenceMarksMap = {};
  if (session.evidence_marks) {
    for (const [evId, mark] of Object.entries(session.evidence_marks)) {
      if (unlockedEvidenceIds.has(evId)) {
        safeEvidenceMarks[evId] = mark;
      }
    }
  }

  const hints: HintDTO[] = blueprint.hints
    .filter((hint) => unlockedSet.has(hint.folder_id))
    .sort((a, b) =>
      a.folder_id === b.folder_id ? a.order - b.order : a.folder_id.localeCompare(b.folder_id),
    )
    .map((hint) => {
      const isRevealed = revealedHintSet.has(hint.id);
      return {
        id: hint.id,
        folder_id: hint.folder_id,
        order: hint.order,
        title: hint.title,
        penalty_points: hint.penalty_points,
        is_revealed: isRevealed,
        can_reveal:
          session.status === 'active' &&
          canRevealHint({
            blueprint,
            hint,
            unlockedFolderIds: unlockedSet,
            revealedHintIds: revealedHintSet,
          }),
        text: isRevealed ? hint.text : null,
      };
    });

  const resolution =
    session.status === 'active'
      ? null
      : {
          final_score: session.final_score ?? 0,
          earned_badges: [...session.earned_badges],
          solution: {
            culprit_suspect_id: blueprint.solution.culprit_suspect_id,
            motive_id: blueprint.solution.motive_id,
            key_evidence_id: blueprint.solution.key_evidence_id,
            debriefing_title: blueprint.solution.debriefing_title,
            debriefing_markdown: blueprint.solution.debriefing_markdown,
            timeline: blueprint.solution.timeline.map((item) => ({
              time: item.time,
              event: item.event,
            })),
          },
          community_stats: projectCommunityStats(blueprint, communityStats),
          ...(autopsy ? { autopsy } : {}),
          ...(officialRecord !== undefined ? { official_record: officialRecord } : {}),
          ...(caseLeaderboard ? { case_leaderboard: caseLeaderboard } : {}),
        };

  const dto: TerminalStateDTO = {
    session_id: session.id,
    case_slug: caseMeta.slug,
    case_code: caseMeta.code,
    case_title: caseMeta.title,
    presentation: resolveCasePresentation(blueprint.era, blueprint.presentation_overrides),
    ...(blueprint.preamble
      ? {
          preamble: {
            eyebrow: blueprint.preamble.eyebrow,
            title: blueprint.preamble.title,
            commission_text: blueprint.preamble.commission_text,
            ...(blueprint.preamble.video_storage_path
              ? {
                  video_signed_url: requireSignedUrl(
                    signedUrlMap,
                    blueprint.preamble.video_storage_path,
                  ),
                }
              : { video_signed_url: null }),
            ...(blueprint.preamble.poster_storage_path
              ? {
                  poster_signed_url: requireSignedUrl(
                    signedUrlMap,
                    blueprint.preamble.poster_storage_path,
                  ),
                }
              : { poster_signed_url: null }),
            ...(blueprint.preamble.duration_seconds !== undefined
              ? { duration_seconds: blueprint.preamble.duration_seconds }
              : {}),
            ...(blueprint.preamble.transcript !== undefined
              ? { transcript: blueprint.preamble.transcript }
              : {}),
          },
        }
      : { preamble: null }),
    status: session.status,
    is_replay: session.is_replay ?? false,
    replay_count: session.replay_count ?? 0,
    verdict_attempts: session.verdict_attempts,
    max_verdict_attempts: blueprint.scoring.max_verdict_attempts,
    projected_max_score: calculateProjectedMaxScore({
      blueprint,
      revealedHintIds: session.revealed_hint_ids,
      wrongVerdictAttemptsSoFar: session.verdict_attempts,
    }),
    has_printable_dossier: blueprint.printable_dossier_storage_path.length > 0,
    investigator_notes: session.investigator_notes ?? '',
    evidence_marks: safeEvidenceMarks,
    folders,
    hints,
    verdict_options: {
      suspects: blueprint.suspects.map((suspect) => ({
        id: suspect.id,
        name: suspect.name,
        role: suspect.role,
        short_bio: suspect.short_bio,
        ...(suspect.relationship_to_victim
          ? { relationship_to_victim: suspect.relationship_to_victim }
          : {}),
        ...(suspect.suspected_motive ? { suspected_motive: suspect.suspected_motive } : {}),
        ...(suspect.declared_alibi ? { declared_alibi: suspect.declared_alibi } : {}),
        ...(suspect.interrogation_notes
          ? { interrogation_notes: suspect.interrogation_notes }
          : {}),
        avatar_signed_url: requireSignedUrl(signedUrlMap, suspect.avatar_storage_path),
      })),
      motives: blueprint.motives.map((motive) => ({
        id: motive.id,
        label: motive.label,
      })),
      eligible_evidences: eligibleEvidences,
    },
    resolution,
  };

  // Rede de segurança em runtime: garante conformidade estrita e ausência de campos extras
  return TerminalStateDTOSchema.parse(dto);
}
