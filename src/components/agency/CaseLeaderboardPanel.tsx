'use client';

import { useId } from 'react';
import { Award, Trophy } from 'lucide-react';
import type { CaseLeaderboardDTO } from '@/lib/contracts/terminal-dto.schema';
import type { CasePresentation } from '@/lib/presentation/era-presets';
import { formatDurationClock } from '@/lib/presentation/transcript-timestamps';
import { DetectiveAvatar } from '@/components/agency/DetectiveAvatar';

interface CaseLeaderboardPanelProps {
  leaderboard: CaseLeaderboardDTO;
  presentation: CasePresentation;
}

export function CaseLeaderboardPanel({
  leaderboard,
  presentation,
}: CaseLeaderboardPanelProps) {
  const captionId = useId();

  return (
    <section
      aria-labelledby="case-leaderboard-heading"
      className="era-panel space-y-4 rounded-2xl border p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-500/40 bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]">
            <Trophy className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="case-leaderboard-heading"
              className="text-xl font-bold text-[var(--text-primary)]"
            >
              Ranking Oficial deste Caso
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Classificação imutável da 1ª resolução oficial (ordenada por pontuação e menor tempo).
            </p>
          </div>
        </div>

        {leaderboard.current_user_position !== null && (
          <span className="rounded-xl border border-amber-500/45 bg-[var(--accent-amber-soft)] px-4 py-2 font-mono text-xs font-bold text-[var(--accent-amber)]">
            Sua posição: #{leaderboard.current_user_position} de {leaderboard.total_ranked_solvers}
          </span>
        )}
      </div>

      {leaderboard.entries.length === 0 ? (
        <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-6 text-center text-sm text-[var(--text-muted)]">
          Nenhum investigador solucionou este caso em rodada oficial ainda.
        </p>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={captionId}
          className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)]"
        >
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <caption id={captionId} className="visually-hidden">
              Top investigadores oficiais do caso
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
                  Pontuação
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Tempo
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Selos
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {leaderboard.entries.map((entry) => (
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
                        era={presentation.era}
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
                          {presentation.rank_labels[entry.rank]}
                        </p>
                      </div>
                    </div>
                  </th>
                  <td className="px-4 py-3 text-right font-mono font-bold text-[var(--text-primary)]">
                    {entry.final_score} pts
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[var(--text-secondary)]">
                    {formatDurationClock(entry.duration_seconds)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-[var(--accent-amber)]">
                      <Award className="h-3.5 w-3.5" aria-hidden="true" />
                      {entry.earned_badges.length}/3
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
