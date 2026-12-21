'use client';

import { useId } from 'react';
import { Award, Crown } from 'lucide-react';
import type { GlobalLeaderboardResponseDTO } from '@/lib/contracts/terminal-dto.schema';
import { ERA_PRESENTATION_PRESETS, type CaseEra } from '@/lib/presentation/era-presets';
import { DetectiveAvatar } from '@/components/agency/DetectiveAvatar';

interface AgencyHonorRollPanelProps {
  honorRoll: GlobalLeaderboardResponseDTO;
  activeEra: CaseEra;
}

export function AgencyHonorRollPanel({ honorRoll, activeEra }: AgencyHonorRollPanelProps) {
  const captionId = useId();
  const activePreset = ERA_PRESENTATION_PRESETS[activeEra];

  return (
    <section
      aria-labelledby="honor-roll-heading"
      className="era-panel space-y-4 rounded-2xl border p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-500/40 bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]">
            <Crown className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="honor-roll-heading" className="text-xl font-bold text-[var(--text-primary)]">
              Quadro Geral de Honra da Agência
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Ranking acumulado de investigadores através de todas as eras históricas.
            </p>
          </div>
        </div>

        {honorRoll.current_user_position !== null && (
          <span className="rounded-xl border border-amber-500/45 bg-[var(--accent-amber-soft)] px-4 py-2 font-mono text-xs font-bold text-[var(--accent-amber)]">
            Sua colocação geral: #{honorRoll.current_user_position} de{' '}
            {honorRoll.total_ranked_agents}
          </span>
        )}
      </div>

      {honorRoll.entries.length === 0 ? (
        <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-8 text-center text-sm text-[var(--text-muted)]">
          Solucione seu primeiro dossiê oficial para inaugurar o Quadro Geral de Honra.
        </p>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={captionId}
          className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)]"
        >
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <caption id={captionId} className="visually-hidden">
              Quadro Geral de Honra dos investigadores da Agência
            </caption>
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-header)] font-mono text-xs text-[var(--text-muted)] uppercase">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Pos.
                </th>
                <th scope="col" className="px-4 py-3">
                  Investigador
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Casos Resolvidos
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Selos
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Pontuação Acumulada
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {honorRoll.entries.map((entry) => {
                const entryEraPreset = ERA_PRESENTATION_PRESETS[entry.era] ?? activePreset;
                return (
                  <tr
                    key={`${entry.position}-${entry.codename}`}
                    className={
                      entry.is_current_user
                        ? 'bg-[var(--accent-amber-soft)]'
                        : 'hover:bg-[var(--surface-elevated)]/45'
                    }
                  >
                    <td className="px-4 py-3 font-mono font-bold text-[var(--accent-amber)]">
                      #{entry.position}
                    </td>
                    <th scope="row" className="px-4 py-3 font-normal">
                      <div className="flex items-center gap-3">
                        <DetectiveAvatar
                          era={entry.era}
                          avatar={entry.avatar}
                          codename={entry.codename}
                          size="xs"
                        />
                        <div>
                          <p className="font-bold text-[var(--text-primary)]">
                            {entry.codename}
                            {entry.is_current_user && (
                              <span className="ml-2 rounded bg-[var(--accent-amber)] px-1.5 py-0.5 font-mono text-[0.65rem] font-extrabold text-slate-950">
                                VOCÊ
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-[var(--text-muted)]">
                            {entryEraPreset.rank_labels[entry.rank]} •{' '}
                            {entryEraPreset.era_short_label}
                          </p>
                        </div>
                      </div>
                    </th>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-[var(--text-primary)]">
                      {entry.cases_solved_count}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-[var(--accent-amber)]">
                        <Award className="h-3.5 w-3.5" aria-hidden="true" />
                        {entry.badges_count}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-[var(--accent-amber)]">
                      {entry.total_score} pts
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
