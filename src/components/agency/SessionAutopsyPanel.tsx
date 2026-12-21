import {
  BrainCircuit,
  CheckCircle2,
  Clock,
  FolderOpen,
  KeyRound,
  Lightbulb,
  Lock,
  Sparkles,
  Star,
  Target,
} from 'lucide-react';
import type { SessionAutopsyDTO } from '@/lib/contracts/terminal-dto.schema';
import type { CasePresentation } from '@/lib/presentation/era-presets';
import { formatDurationClock } from '@/lib/presentation/transcript-timestamps';

interface SessionAutopsyPanelProps {
  autopsy: SessionAutopsyDTO;
  presentation: CasePresentation;
  isSolved: boolean;
}

export function SessionAutopsyPanel({
  autopsy,
  presentation,
  isSolved,
}: SessionAutopsyPanelProps) {
  const reviewRatioPercent =
    autopsy.evidences_unlocked_count > 0
      ? Math.round((autopsy.evidences_reviewed_count / autopsy.evidences_unlocked_count) * 100)
      : 0;

  return (
    <section
      aria-labelledby="autopsy-heading"
      className="era-panel space-y-6 rounded-2xl border p-6"
    >
      {/* Cabeçalho + Arquétipo Investigativo */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-5 md:flex-row md:items-center">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-amber-500/40 bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]">
            <BrainCircuit className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="font-mono text-xs font-semibold tracking-[0.2em] text-[var(--accent-amber)] uppercase">
              Autópsia da Sua Investigação • Perfil Forense
            </p>
            <h2 id="autopsy-heading" className="mt-0.5 text-2xl font-bold text-[var(--text-primary)]">
              {autopsy.archetype.title}
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-[var(--text-secondary)]">
              {autopsy.archetype.description}
            </p>
          </div>
        </div>

        {isSolved && (
          <div className="shrink-0 rounded-xl border border-emerald-500/40 bg-emerald-950/35 px-5 py-3 text-left md:text-right">
            <p className="font-mono text-[0.7rem] tracking-wider text-emerald-300 uppercase">
              Percentil na Agência
            </p>
            <p className="mt-0.5 font-mono text-2xl font-extrabold text-emerald-300">
              Acima de {autopsy.score_percentile}%
            </p>
            <p className="text-xs text-emerald-200/80">dos investigadores deste caso</p>
          </div>
        )}
      </div>

      {/* 4 KPIs da Partida */}
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-4">
          <dt className="flex items-center gap-1.5 font-mono text-xs text-[var(--text-muted)] uppercase">
            <Clock className="h-3.5 w-3.5 text-[var(--accent-amber)]" aria-hidden="true" />
            Tempo Efetivo
          </dt>
          <dd className="mt-1.5 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {formatDurationClock(autopsy.duration_seconds)}
          </dd>
          <p className="mt-1 text-xs text-[var(--text-muted)]">do início ao veredito</p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-4">
          <dt className="flex items-center gap-1.5 font-mono text-xs text-[var(--text-muted)] uppercase">
            <KeyRound className="h-3.5 w-3.5 text-[var(--accent-amber)]" aria-hidden="true" />
            Precisão em Senhas
          </dt>
          <dd className="mt-1.5 font-mono text-2xl font-bold text-[var(--accent-amber)]">
            {autopsy.unlock_accuracy_percent}%
          </dd>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {autopsy.unlock_first_try_count} aberto(s) de 1ª ({autopsy.unlock_attempts_total}{' '}
            tentativa(s))
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-4">
          <dt className="flex items-center gap-1.5 font-mono text-xs text-[var(--text-muted)] uppercase">
            <FolderOpen className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            Cobertura do Dossiê
          </dt>
          <dd className="mt-1.5 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {autopsy.folders_unlocked_count}/{autopsy.folders_total_count}
          </dd>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {presentation.folder_plural.toLowerCase()} abertos
            {autopsy.hidden_folders_total_count > 0 &&
              ` (${autopsy.hidden_folders_discovered_count}/${autopsy.hidden_folders_total_count} ocultos)`}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-4">
          <dt className="flex items-center gap-1.5 font-mono text-xs text-[var(--text-muted)] uppercase">
            <Star className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            Triagem Forense
          </dt>
          <dd className="mt-1.5 font-mono text-2xl font-bold text-sky-300">
            {reviewRatioPercent}%
          </dd>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {autopsy.evidences_reviewed_count}/{autopsy.evidences_unlocked_count} catalogadas •{' '}
            {autopsy.evidences_starred_count} ★
          </p>
        </div>
      </dl>

      {/* Decomposição matemática da pontuação */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-4">
        <p className="font-mono text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
          Auditoria da Pontuação Final
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-3 font-mono text-sm">
          <span className="rounded-md bg-[var(--surface-elevated)] px-3 py-1 text-[var(--text-primary)]">
            Base: <strong>{autopsy.base_points}</strong>
          </span>
          <span className="text-[var(--text-muted)]">−</span>
          <span className="rounded-md bg-[var(--surface-elevated)] px-3 py-1 text-amber-300">
            Dicas: <strong>-{autopsy.hint_penalty_points}</strong>
          </span>
          <span className="text-[var(--text-muted)]">−</span>
          <span className="rounded-md bg-[var(--surface-elevated)] px-3 py-1 text-red-300">
            Vereditos parciais: <strong>-{autopsy.verdict_penalty_points}</strong>
          </span>
          <span className="text-[var(--text-muted)]">=</span>
          <span className="rounded-md border border-amber-500/40 bg-[var(--accent-amber-soft)] px-3.5 py-1 font-bold text-[var(--accent-amber)]">
            Resultado: {autopsy.final_score} pts
          </span>
        </div>
      </div>

      {/* Curiosidades & Minúcias Personalizadas */}
      <div className="space-y-3">
        <h3 className="flex items-center gap-2 font-mono text-xs font-semibold tracking-wider text-[var(--accent-amber)] uppercase">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Curiosidades &amp; Minúcias da Sua Partida
        </h3>
        <ul className="grid gap-3 md:grid-cols-2">
          {autopsy.curiosities.map((item, idx) => (
            <li
              key={`${item.title}-${idx}`}
              className="rounded-xl border border-amber-500/30 bg-[var(--accent-amber-soft)] p-4"
            >
              <p className="text-sm font-bold text-[var(--text-primary)]">{item.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {item.detail}
              </p>
            </li>
          ))}
        </ul>
      </div>

      {/* Trilha Cronológica Real dos Passos do Jogador */}
      <div className="space-y-3 border-t border-[var(--border-subtle)] pt-5">
        <h3 className="flex items-center gap-2 font-mono text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
          <Target className="h-4 w-4 text-[var(--accent-amber)]" aria-hidden="true" />
          Registro Passo a Passo da Sua Investigação
        </h3>

        <ol className="space-y-2.5 border-l-2 border-[var(--border-strong)] pl-4">
          {autopsy.journey_steps.map((step, idx) => {
            const isSuccess =
              step.kind === 'folder_unlocked' || step.kind === 'verdict_resolved';
            const isWarning =
              step.kind === 'unlock_failed' ||
              step.kind === 'verdict_failed' ||
              step.kind === 'hint_revealed';

            return (
              <li
                key={`${step.offset_seconds}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3.5 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className="rounded bg-[var(--surface-elevated)] px-2 py-0.5 font-mono font-bold text-[var(--accent-amber)]">
                    {step.offset_label}
                  </span>
                  {isSuccess ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                  ) : step.kind === 'hint_revealed' ? (
                    <Lightbulb className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
                  ) : isWarning ? (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-red-400" aria-hidden="true" />
                  ) : (
                    <Clock className="h-3.5 w-3.5 shrink-0 text-sky-400" aria-hidden="true" />
                  )}
                  <span className="font-medium text-[var(--text-primary)]">{step.label}</span>
                </div>

                {step.detail && (
                  <span className="font-mono text-[var(--text-muted)]">{step.detail}</span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
