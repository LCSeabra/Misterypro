import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  FileWarning,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { CaseLeaderboardPanel } from '@/components/agency/CaseLeaderboardPanel';
import { CommunityStatsPanel } from '@/components/agency/CommunityStatsPanel';
import { DetectiveBadgeCard } from '@/components/agency/DetectiveBadgeCard';
import { ReplayCaseButton } from '@/components/agency/ReplayCaseButton';
import { SessionAutopsyPanel } from '@/components/agency/SessionAutopsyPanel';
import { ShareResultCard } from '@/components/agency/ShareResultCard';
import { formatDurationClock } from '@/lib/presentation/transcript-timestamps';
import { ApiServiceError } from '@/lib/server/api-response';
import { requireAuthenticatedUser } from '@/lib/server/auth-context';
import { getTerminalState, startOrResumeSession } from '@/lib/server/session-service';
import { createSupabaseSessionRepository } from '@/lib/server/supabase-session-repository';

export const dynamic = 'force-dynamic';

interface ReportPageProps {
  params: Promise<{ caseSlug: string }>;
}

export default async function CaseReportPage({ params }: ReportPageProps) {
  const { caseSlug } = await params;

  let user;
  try {
    user = await requireAuthenticatedUser();
  } catch (err) {
    if (err instanceof ApiServiceError && err.status === 401) {
      redirect(`/?next=${encodeURIComponent(`/terminal/${caseSlug}/relatorio`)}`);
    }
    throw err;
  }

  const repo = createSupabaseSessionRepository();

  let state;
  let profile;
  try {
    const started = await startOrResumeSession(repo, user, { case_slug: caseSlug });
    [state, profile] = await Promise.all([
      getTerminalState(repo, user, started.session_id),
      repo.getOrCreateProfile(user),
    ]);
  } catch (err) {
    if (err instanceof ApiServiceError && (err.status === 403 || err.status === 404)) {
      redirect('/agencia');
    }
    throw err;
  }

  // Proteção anti-spoiler: impedir acesso ao relatório enquanto a sessão estiver ativa
  if (state.status === 'active' || !state.resolution) {
    redirect(`/terminal/${caseSlug}`);
  }

  const { resolution, presentation } = state;
  const culprit = state.verdict_options.suspects.find(
    (s) => s.id === resolution.solution.culprit_suspect_id,
  );
  const motive = state.verdict_options.motives.find(
    (m) => m.id === resolution.solution.motive_id,
  );
  const activePersona = profile.era_personas[presentation.era] ?? null;
  const detectiveCodename = activePersona?.codename ?? profile.display_name ?? 'Investigador';
  const detectiveRankLabel = presentation.rank_labels[profile.rank];

  return (
    <div data-era={presentation.era} className="era-shell min-h-dvh">
      <header className="border-b border-[var(--border-subtle)] bg-[var(--surface-header)]/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <Link
            href="/agencia"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Voltar aos Arquivos da Agência
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/terminal/${caseSlug}`}
              className="inline-flex min-h-11 items-center rounded-lg border border-[var(--border-strong)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
            >
              Rever Evidências
            </Link>
            <ReplayCaseButton sessionId={state.session_id} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-6 py-8">
        {/* Aviso quando o relatório pertence a uma rodada de Replay em Modo Sala */}
        {state.is_replay && (
          <aside className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-sky-500/40 bg-sky-950/35 px-5 py-4 text-sm">
            <div className="flex items-start gap-3">
              <RotateCcw className="mt-0.5 h-5 w-5 shrink-0 text-sky-300" aria-hidden="true" />
              <div>
                <p className="font-bold text-sky-100">
                  Relatório de Modo Sala / Revisão (Rodada #{state.replay_count})
                </p>
                <p className="text-xs text-sky-200/80">
                  Esta partida não altera o Ranking nem a pontuação acumulada da sua Carteira.
                </p>
              </div>
            </div>

            {resolution.official_record && (
              <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/50 px-4 py-2 text-xs text-emerald-200">
                <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>
                  Seu Recorde Oficial:{' '}
                  <strong className="font-mono">{resolution.official_record.final_score} pts</strong>{' '}
                  em {formatDurationClock(resolution.official_record.duration_seconds)}
                  {resolution.official_record.rank_position !== null &&
                    ` (#${resolution.official_record.rank_position} no Ranking)`}
                </span>
              </div>
            )}
          </aside>
        )}

        {/* 1. Desfecho Oficial */}
        <section
          aria-labelledby="report-outcome-heading"
          className={`rounded-2xl border p-6 shadow-xl ${
            state.status === 'solved'
              ? 'border-emerald-500/50 bg-emerald-950/25'
              : 'border-amber-500/50 bg-amber-950/25'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              {state.status === 'solved' ? (
                <CheckCircle2
                  className="mt-1 h-8 w-8 shrink-0 text-emerald-400"
                  aria-hidden="true"
                />
              ) : (
                <FileWarning
                  className="mt-1 h-8 w-8 shrink-0 text-amber-400"
                  aria-hidden="true"
                />
              )}
              <div>
                <p className="font-mono text-xs tracking-[0.2em] text-[var(--accent-amber)] uppercase">
                  {state.case_code} • {presentation.report_badge_label}
                </p>
                <h1
                  id="report-outcome-heading"
                  className="mt-1 text-3xl font-bold text-[var(--text-primary)]"
                >
                  {state.status === 'solved'
                    ? presentation.report_solved_title
                    : presentation.report_closed_title}
                </h1>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-5 py-3 text-right">
              <p className="font-mono text-xs text-[var(--text-muted)] uppercase">
                Pontuação da Partida
              </p>
              <p className="font-mono text-3xl font-bold text-[var(--accent-amber)]">
                {resolution.final_score} pts
              </p>
            </div>
          </div>

          <dl className="mt-6 grid gap-4 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-2">
            <div>
              <dt className="font-mono text-xs text-[var(--text-muted)] uppercase">
                {presentation.report_culprit_label}
              </dt>
              <dd className="mt-1 text-lg font-bold text-[var(--text-primary)]">
                {culprit?.name ?? resolution.solution.culprit_suspect_id}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs text-[var(--text-muted)] uppercase">
                {presentation.report_motive_label}
              </dt>
              <dd className="mt-1 text-base font-medium text-[var(--text-secondary)]">
                {motive?.label ?? resolution.solution.motive_id}
              </dd>
            </div>
          </dl>
        </section>

        {/* 2. Certificado Compartilhável sem Spoilers */}
        {resolution.autopsy && (
          <ShareResultCard
            caseCode={state.case_code}
            caseTitle={state.case_title}
            presentation={presentation}
            codename={detectiveCodename}
            rankLabel={detectiveRankLabel}
            isSolved={state.status === 'solved'}
            finalScore={resolution.final_score}
            durationSeconds={resolution.autopsy.duration_seconds}
            percentile={resolution.autopsy.score_percentile}
            archetypeTitle={resolution.autopsy.archetype.title}
            earnedBadges={resolution.earned_badges}
          />
        )}

        {/* 3. Autópsia da Investigação, Arquétipo, Curiosidades e Passos */}
        {resolution.autopsy && (
          <SessionAutopsyPanel
            autopsy={resolution.autopsy}
            presentation={presentation}
            isSolved={state.status === 'solved'}
          />
        )}

        {/* 4. Debriefing Narrativo e Linha do Tempo Real dos Fatos */}
        <section
          aria-labelledby="debriefing-heading"
          className="era-panel space-y-4 rounded-2xl border p-6"
        >
          <h2 id="debriefing-heading" className="text-2xl font-bold text-[var(--text-primary)]">
            {resolution.solution.debriefing_title}
          </h2>
          <p className="whitespace-pre-wrap text-base leading-relaxed text-[var(--text-secondary)]">
            {resolution.solution.debriefing_markdown}
          </p>

          <div className="pt-4">
            <h3 className="flex items-center gap-2 font-mono text-xs font-semibold tracking-wider text-[var(--accent-amber)] uppercase">
              <Clock className="h-4 w-4" aria-hidden="true" />
              {presentation.report_timeline_heading}
            </h3>
            <ol className="mt-4 space-y-3 border-l-2 border-amber-500/40 pl-5">
              {resolution.solution.timeline.map((step, index) => (
                <li key={`${step.time}-${index}`} className="relative">
                  <span className="font-mono text-xs font-bold text-[var(--accent-amber)]">
                    {step.time}
                  </span>
                  <p className="mt-0.5 text-sm text-[var(--text-primary)]">{step.event}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 5. Ranking Oficial deste Caso */}
        {resolution.case_leaderboard && (
          <CaseLeaderboardPanel
            leaderboard={resolution.case_leaderboard}
            presentation={presentation}
          />
        )}

        {/* 6. Estatísticas Comparativas, Histograma, Armadilhas e Gargalos */}
        <CommunityStatsPanel
          stats={resolution.community_stats}
          culpritSuspectId={resolution.solution.culprit_suspect_id}
          realMotiveId={resolution.solution.motive_id}
          playerStatus={state.status}
          playerScore={resolution.final_score}
          heading={presentation.report_stats_heading}
        />

        {/* 7. Carteira / Patente atualizada */}
        <DetectiveBadgeCard
          profile={profile}
          era={presentation.era}
          cardHeading={presentation.rank_card_heading}
          rankLabels={presentation.rank_labels}
        />

        {/* 8. Gancho "Próximos Arquivos & Outras Eras" */}
        <section className="era-panel flex flex-col items-start justify-between gap-4 rounded-2xl border p-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-500/40 bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-mono text-xs font-semibold text-[var(--accent-amber)] uppercase">
                Próximo Passo na Carreira
              </p>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                Outros séculos e dossiês aguardam sua assinatura
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Confira sua posição no Quadro Geral de Honra ou viaje pelo Portal de Eras na Central
                da Agência.
              </p>
            </div>
          </div>

          <Link
            href="/agencia"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-[var(--accent-amber)] px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-110"
          >
            Explorar Central &amp; Rankings
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      </main>
    </div>
  );
}
