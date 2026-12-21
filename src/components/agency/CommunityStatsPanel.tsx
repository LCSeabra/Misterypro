import { AlertTriangle, BarChart3, Flame, Lock, Zap } from 'lucide-react';
import type {
  CommunityStatsDTO,
  ScoreBucketKey,
  SessionStatus,
} from '@/lib/contracts/terminal-dto.schema';

interface CommunityStatsPanelProps {
  stats: CommunityStatsDTO;
  culpritSuspectId: string;
  realMotiveId?: string;
  playerStatus?: SessionStatus;
  playerScore?: number;
  heading?: string;
}

function resolvePlayerBucket(
  status: SessionStatus | undefined,
  score: number | undefined,
): ScoreBucketKey | null {
  if (!status || score === undefined) return null;
  if (status !== 'solved' || score <= 0) return '0';
  if (score >= 1000) return '1000';
  if (score >= 800) return '800_999';
  if (score >= 600) return '600_799';
  return '100_599';
}

export function CommunityStatsPanel({
  stats,
  culpritSuspectId,
  realMotiveId,
  playerStatus,
  playerScore,
  heading = 'Inteligência & Estatísticas da Comunidade',
}: CommunityStatsPanelProps) {
  const playerBucket = resolvePlayerBucket(playerStatus, playerScore);

  // Identifica o inocente que mais enganou detetives na 1ª tentativa (maior pista falsa)
  let topRedHerringSuspectId: string | null = null;
  let topRedHerringPercent = 0;
  for (const row of stats.first_attempt_suspect_breakdown) {
    if (row.suspect_id !== culpritSuspectId && row.percent > topRedHerringPercent) {
      topRedHerringPercent = row.percent;
      topRedHerringSuspectId = row.suspect_id;
    }
  }

  const hasMotiveData = stats.first_attempt_motive_breakdown.some((m) => m.percent > 0);

  return (
    <section
      aria-labelledby="community-stats-heading"
      className="era-panel space-y-6 rounded-2xl border p-6"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-500/40 bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]">
          <BarChart3 className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 id="community-stats-heading" className="text-xl font-bold text-[var(--text-primary)]">
            {heading}
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Dados consolidados de {stats.total_finished} investigação(ões) oficial(is) encerrada(s)
            neste caso.
          </p>
        </div>
      </div>

      {/* 6 KPIs Comparativos */}
      <dl className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3.5">
          <dt className="font-mono text-[0.68rem] text-[var(--text-muted)] uppercase">
            Taxa de Solução
          </dt>
          <dd className="mt-1 font-mono text-xl font-bold text-emerald-400">
            {stats.solve_rate_percent}%
          </dd>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3.5">
          <dt className="font-mono text-[0.68rem] text-[var(--text-muted)] uppercase">
            Acerto de 1ª
          </dt>
          <dd className="mt-1 font-mono text-xl font-bold text-[var(--accent-amber)]">
            {stats.first_try_rate_percent}%
          </dd>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3.5">
          <dt className="font-mono text-[0.68rem] text-[var(--text-muted)] uppercase">
            Sem Dicas
          </dt>
          <dd className="mt-1 font-mono text-xl font-bold text-sky-300">
            {stats.no_hint_rate_percent}%
          </dd>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3.5">
          <dt className="font-mono text-[0.68rem] text-[var(--text-muted)] uppercase">
            Nota Perfeita
          </dt>
          <dd className="mt-1 font-mono text-xl font-bold text-amber-300">
            {stats.perfect_score_rate_percent}%
          </dd>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3.5">
          <dt className="font-mono text-[0.68rem] text-[var(--text-muted)] uppercase">
            Tempo Médio
          </dt>
          <dd className="mt-1 font-mono text-xl font-bold text-[var(--text-primary)]">
            {stats.avg_solve_minutes} min
          </dd>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3.5">
          <dt className="flex items-center gap-1 font-mono text-[0.68rem] text-[var(--text-muted)] uppercase">
            <Zap className="h-3 w-3 text-[var(--accent-amber)]" aria-hidden="true" />
            Recorde
          </dt>
          <dd className="mt-1 font-mono text-xl font-bold text-[var(--accent-amber)]">
            {stats.fastest_solve_minutes !== null ? `${stats.fastest_solve_minutes} min` : '—'}
          </dd>
        </div>
      </dl>

      {/* Gargalo Forense & Médias de Atrito */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-4">
          <p className="flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--accent-amber)] uppercase">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Cadeado Gargalo do Caso
          </p>
          {stats.hardest_folder ? (
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">
                {stats.hardest_folder.folder_code} — {stats.hardest_folder.folder_title}
              </strong>{' '}
              foi o sigilo que mais resistiu na Agência ({stats.hardest_folder.wrong_attempts_total}{' '}
              tentativa(s) recusada(s) na comunidade).
            </p>
          ) : (
            <p className="mt-1.5 text-sm text-[var(--text-muted)]">
              Nenhum erro de desbloqueio registrado pela comunidade até o momento.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-4">
          <p className="flex items-center gap-1.5 font-mono text-xs font-semibold text-sky-300 uppercase">
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            Índice de Dificuldade Prática
          </p>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Em média, cada investigador consulta{' '}
            <strong className="font-mono text-[var(--text-primary)]">{stats.avg_hints_used}</strong>{' '}
            dica(s) e registra{' '}
            <strong className="font-mono text-[var(--text-primary)]">
              {stats.avg_wrong_unlocks}
            </strong>{' '}
            erro(s) em senhas antes de concluir este dossiê.
          </p>
        </div>
      </div>

      {/* Histograma de Distribuição de Notas */}
      {stats.score_distribution.length > 0 && (
        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-5">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Distribuição de Pontuações na Agência
          </h3>
          <div className="space-y-2.5">
            {stats.score_distribution.map((item) => {
              const isPlayerBucket = playerBucket === item.bucket;
              return (
                <div key={item.bucket} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text-secondary)]">
                      {item.label}
                      {isPlayerBucket && (
                        <span className="ml-2 rounded border border-amber-500/45 bg-[var(--accent-amber-soft)] px-2 py-0.5 font-mono text-[0.65rem] font-bold text-[var(--accent-amber)]">
                          SUA FAIXA
                        </span>
                      )}
                    </span>
                    <span className="font-mono text-[var(--text-muted)]">
                      {item.percent}% ({item.count})
                    </span>
                  </div>
                  <div
                    aria-hidden="true"
                    className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-elevated)]"
                  >
                    <div
                      className={`h-full rounded-full ${
                        isPlayerBucket ? 'bg-[var(--accent-amber)]' : 'bg-sky-400/65'
                      }`}
                      style={{ width: `${item.count > 0 ? Math.max(3, item.percent) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quem os detetives acusaram na 1ª tentativa */}
      <div className="space-y-3 border-t border-[var(--border-subtle)] pt-5">
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
          Suspeitos acusados na 1ª tentativa (Culpado vs. Pistas Falsas)
        </h3>
        <div className="space-y-3">
          {stats.first_attempt_suspect_breakdown.map((row) => {
            const isCulprit = row.suspect_id === culpritSuspectId;
            const isTopRedHerring = row.suspect_id === topRedHerringSuspectId;
            return (
              <div key={row.suspect_id} className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-medium text-[var(--text-primary)]">
                    {row.suspect_name}
                    {isCulprit && (
                      <span className="ml-2 rounded bg-emerald-500/20 px-2 py-0.5 text-xs font-semibold text-emerald-300">
                        Culpado real
                      </span>
                    )}
                    {isTopRedHerring && (
                      <span className="ml-2 inline-flex items-center gap-1 rounded bg-amber-500/20 px-2 py-0.5 text-xs font-semibold text-amber-300">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        Maior armadilha
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-sm font-semibold text-[var(--text-secondary)]">
                    {row.percent}%
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="h-3 w-full overflow-hidden rounded-full bg-[var(--surface-elevated)]"
                >
                  <div
                    className={`h-full rounded-full ${
                      isCulprit ? 'bg-emerald-500' : 'bg-[var(--accent-amber)]/75'
                    }`}
                    style={{ width: `${row.percent > 0 ? Math.min(100, Math.max(3, row.percent)) : 0}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Motivos mais acusados na 1ª tentativa */}
      {hasMotiveData && (
        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-5">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Motivos apontados na 1ª tentativa
          </h3>
          <div className="space-y-2.5">
            {stats.first_attempt_motive_breakdown.map((motive) => {
              const isReal = motive.motive_id === realMotiveId;
              return (
                <div key={motive.motive_id} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[var(--text-secondary)]">
                      {motive.motive_label}
                      {isReal && (
                        <span className="ml-2 rounded bg-emerald-500/20 px-2 py-0.5 font-semibold text-emerald-300">
                          Motivo real
                        </span>
                      )}
                    </span>
                    <span className="font-mono font-semibold text-[var(--text-secondary)]">
                      {motive.percent}%
                    </span>
                  </div>
                  <div
                    aria-hidden="true"
                    className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-elevated)]"
                  >
                    <div
                      className={`h-full rounded-full ${
                        isReal ? 'bg-emerald-500' : 'bg-slate-400/60'
                      }`}
                      style={{
                        width: `${motive.percent > 0 ? Math.min(100, Math.max(3, motive.percent)) : 0}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
