import { BarChart3 } from 'lucide-react';
import type { CommunityStatsDTO } from '@/lib/contracts/terminal-dto.schema';

interface CommunityStatsPanelProps {
  stats: CommunityStatsDTO;
  culpritSuspectId: string;
  heading?: string;
}

export function CommunityStatsPanel({
  stats,
  culpritSuspectId,
  heading = 'Estatísticas da Agência',
}: CommunityStatsPanelProps) {
  return (
    <section
      aria-labelledby="community-stats-heading"
      className="era-panel rounded-2xl border p-6"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-400">
          <BarChart3 className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 id="community-stats-heading" className="text-xl font-bold text-slate-100">
            {heading}
          </h2>
          <p className="text-xs text-slate-400">
            Baseado em {stats.total_finished} investigação(ões) concluída(s) neste caso.
          </p>
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-4">
          <dt className="text-xs text-[var(--text-muted)] uppercase">Taxa de Solução</dt>
          <dd className="mt-1 font-mono text-2xl font-bold text-emerald-400">
            {stats.solve_rate_percent}%
          </dd>
        </div>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-4">
          <dt className="text-xs text-[var(--text-muted)] uppercase">Acerto de 1ª</dt>
          <dd className="mt-1 font-mono text-2xl font-bold text-[var(--accent-amber)]">
            {stats.first_try_rate_percent}%
          </dd>
        </div>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-4">
          <dt className="text-xs text-[var(--text-muted)] uppercase">Sem Dicas</dt>
          <dd className="mt-1 font-mono text-2xl font-bold text-sky-300">
            {stats.no_hint_rate_percent}%
          </dd>
        </div>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-4">
          <dt className="text-xs text-[var(--text-muted)] uppercase">Tempo Médio</dt>
          <dd className="mt-1 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {stats.avg_solve_minutes} min
          </dd>
        </div>
      </dl>

      <div className="mt-6">
        <h3 className="text-sm font-semibold text-slate-200">
          Quem os detetives acusaram na 1ª tentativa
        </h3>
        <div className="mt-3 space-y-3">
          {stats.first_attempt_suspect_breakdown.map((row) => {
            const isCulprit = row.suspect_id === culpritSuspectId;
            return (
              <div key={row.suspect_id} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-200">
                    {row.suspect_name}{' '}
                    {isCulprit && (
                      <span className="ml-1.5 rounded bg-emerald-500/20 px-2 py-0.5 text-xs text-emerald-300">
                        Culpado real
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-sm font-semibold text-slate-300">
                    {row.percent}%
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="h-3 w-full overflow-hidden rounded-full bg-[#191d2b]"
                >
                  <div
                    className={`h-full rounded-full ${
                      isCulprit ? 'bg-emerald-500' : 'bg-amber-500/70'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(2, row.percent))}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
