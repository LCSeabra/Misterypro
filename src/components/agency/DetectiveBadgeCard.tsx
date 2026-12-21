'use client';

import { Award, CheckCircle2, Eye, Pencil, Sparkles } from 'lucide-react';
import type { BadgeCode, DetectiveRank, ProfileSummaryDTO } from '@/lib/contracts/terminal-dto.schema';
import { ERA_PRESENTATION_PRESETS, type CaseEra } from '@/lib/presentation/era-presets';
import { DetectiveAvatar } from '@/components/agency/DetectiveAvatar';

const RANK_LABELS: Record<DetectiveRank, { label: string }> = {
  recruta: { label: 'Recruta' },
  investigador: { label: 'Investigador' },
  detetive_senior: { label: 'Detetive Sênior' },
  inspetor: { label: 'Inspetor' },
};

const BADGE_META: Record<BadgeCode, { label: string; description: string }> = {
  acerto_de_primeira: {
    label: 'Acerto de Primeira',
    description: 'Veredito correto na primeira submissão',
  },
  sem_dicas: {
    label: 'Sem Dicas',
    description: 'Caso solucionado sem revelar dicas',
  },
  olho_clinico: {
    label: 'Olho Clínico',
    description: 'Zero erros ao desbloquear pastas',
  },
};

interface DetectiveBadgeCardProps {
  profile: ProfileSummaryDTO;
  era?: CaseEra;
  cardHeading?: string;
  rankLabels?: Partial<Record<DetectiveRank, string>>;
  onEditPersona?: () => void;
}

export function DetectiveBadgeCard({
  profile,
  era = 'contemporary',
  cardHeading,
  rankLabels,
  onEditPersona,
}: DetectiveBadgeCardProps) {
  const eraPreset = ERA_PRESENTATION_PRESETS[era];
  const resolvedHeading = cardHeading ?? eraPreset.rank_card_heading;
  const resolvedRankLabels = rankLabels ?? eraPreset.rank_labels;
  const persona = profile.era_personas[era] ?? null;

  const displayRank = resolvedRankLabels[profile.rank] ?? RANK_LABELS[profile.rank].label;
  const displayIdentity = persona?.codename ?? profile.display_name ?? profile.email;

  const nextRankCode: DetectiveRank | null =
    profile.rank === 'recruta'
      ? 'investigador'
      : profile.rank === 'investigador'
        ? 'detetive_senior'
        : profile.rank === 'detetive_senior'
          ? 'inspetor'
          : null;
  const nextRankGoalCount =
    profile.rank === 'recruta' ? 1 : profile.rank === 'investigador' ? 3 : 6;
  const dynamicNextGoal = nextRankCode
    ? `Resolva ${nextRankGoalCount} caso${nextRankGoalCount > 1 ? 's' : ''} para subir para ${resolvedRankLabels[nextRankCode] ?? RANK_LABELS[nextRankCode].label}`
    : null;

  return (
    <section
      aria-labelledby="detective-card-heading"
      className="era-panel rounded-2xl border p-6"
    >
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <DetectiveAvatar
            era={era}
            avatar={persona?.avatar ?? null}
            codename={displayIdentity}
            size="md"
          />

          <div className="space-y-1">
            <p className="font-mono text-xs font-semibold tracking-[0.22em] text-[var(--accent-amber)] uppercase">
              {resolvedHeading} • {eraPreset.era_short_label}
            </p>
            <h2
              id="detective-card-heading"
              className="text-2xl font-bold text-[var(--text-primary)] sm:text-3xl"
            >
              {displayIdentity}
            </h2>
            <p className="text-sm font-medium text-[var(--text-secondary)]">
              Patente atual:{' '}
              <strong className="text-[var(--accent-amber)]">{displayRank}</strong>
              {persona && (
                <span className="ml-2 text-xs text-[var(--text-muted)]">({profile.email})</span>
              )}
            </p>
            {dynamicNextGoal && (
              <p className="text-xs text-[var(--text-muted)]">{dynamicNextGoal}</p>
            )}

            {onEditPersona && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onEditPersona}
                  className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  {persona
                    ? 'Personalizar Identidade desta Era'
                    : `Criar Identidade de ${eraPreset.era_short_label}`}
                </button>
              </div>
            )}
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-4 sm:gap-5">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-4 py-3">
            <dt className="font-mono text-[0.7rem] tracking-wider text-[var(--text-muted)] uppercase">
              Casos Resolvidos
            </dt>
            <dd className="mt-1 font-mono text-2xl font-bold text-[var(--text-primary)]">
              {profile.cases_solved_count}
            </dd>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-4 py-3">
            <dt className="font-mono text-[0.7rem] tracking-wider text-[var(--text-muted)] uppercase">
              Pontuação Total
            </dt>
            <dd className="mt-1 font-mono text-2xl font-bold text-[var(--accent-amber)]">
              {profile.total_score}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 border-t border-[var(--border-subtle)] pt-4">
        <p className="font-mono text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
          Selos &amp; Condecorações
        </p>
        {profile.badges.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            {profile.cases_solved_count > 0
              ? 'Nenhum selo de mérito conquistado ainda. No próximo caso, tente acertar de primeira, sem dicas ou sem errar senhas.'
              : 'Nenhum selo conquistado ainda. Conclua seu primeiro caso para gravar sua marca no arquivo.'}
          </p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2.5">
            {profile.badges.map((code) => {
              const meta = BADGE_META[code];
              return (
                <li
                  key={code}
                  className="inline-flex items-center gap-2 rounded-full border border-amber-500/35 bg-[var(--accent-amber-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                >
                  {code === 'acerto_de_primeira' && (
                    <CheckCircle2
                      className="h-3.5 w-3.5 text-[var(--accent-amber)]"
                      aria-hidden="true"
                    />
                  )}
                  {code === 'sem_dicas' && (
                    <Sparkles
                      className="h-3.5 w-3.5 text-[var(--accent-amber)]"
                      aria-hidden="true"
                    />
                  )}
                  {code === 'olho_clinico' && (
                    <Eye className="h-3.5 w-3.5 text-[var(--accent-amber)]" aria-hidden="true" />
                  )}
                  <span>{meta.label}</span>
                  <Award className="sr-only" aria-hidden="true" />
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
