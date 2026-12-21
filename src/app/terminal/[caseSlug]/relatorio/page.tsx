import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Clock, FileWarning } from 'lucide-react';
import { CommunityStatsPanel } from '@/components/agency/CommunityStatsPanel';
import { DetectiveBadgeCard } from '@/components/agency/DetectiveBadgeCard';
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

  return (
    <div data-era={presentation.era} className="era-shell min-h-dvh">
      <header className="border-b border-[var(--border-subtle)] bg-[var(--surface-header)]/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-4">
          <Link
            href="/agencia"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Voltar aos Arquivos da Agência
          </Link>

          <Link
            href={`/terminal/${caseSlug}`}
            className="inline-flex min-h-11 items-center rounded-lg border border-[var(--border-strong)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
          >
            Rever Evidências
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-6 py-8">
        <section
          aria-labelledby="report-outcome-heading"
          className={`rounded-xl border p-6 shadow-xl ${
            state.status === 'solved'
              ? 'border-emerald-500/50 bg-emerald-950/25'
              : 'border-amber-500/50 bg-amber-950/25'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              {state.status === 'solved' ? (
                <CheckCircle2 className="mt-1 h-8 w-8 shrink-0 text-emerald-400" aria-hidden="true" />
              ) : (
                <FileWarning className="mt-1 h-8 w-8 shrink-0 text-amber-400" aria-hidden="true" />
              )}
              <div>
                <p className="font-mono text-xs tracking-[0.2em] text-amber-400 uppercase">
                  {state.case_code} • {presentation.report_badge_label}
                </p>
                <h1 id="report-outcome-heading" className="mt-1 text-3xl font-bold text-slate-100">
                  {state.status === 'solved'
                    ? presentation.report_solved_title
                    : presentation.report_closed_title}
                </h1>
              </div>
            </div>

            <div className="rounded-lg border border-[#2a3045] bg-[#0b0d14] px-5 py-3 text-right">
              <p className="text-xs text-slate-400 uppercase">Pontuação no Caso</p>
              <p className="font-mono text-3xl font-bold text-amber-400">
                {resolution.final_score} pts
              </p>
            </div>
          </div>

          <dl className="mt-6 grid gap-4 border-t border-[#2a3045] pt-5 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-400 uppercase">
                {presentation.report_culprit_label}
              </dt>
              <dd className="mt-1 text-lg font-bold text-slate-100">
                {culprit?.name ?? resolution.solution.culprit_suspect_id}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400 uppercase">
                {presentation.report_motive_label}
              </dt>
              <dd className="mt-1 text-base font-medium text-slate-200">
                {motive?.label ?? resolution.solution.motive_id}
              </dd>
            </div>
          </dl>
        </section>

        <section
          aria-labelledby="debriefing-heading"
          className="era-panel space-y-4 rounded-2xl border p-6"
        >
          <h2 id="debriefing-heading" className="text-2xl font-bold text-slate-100">
            {resolution.solution.debriefing_title}
          </h2>
          <p className="whitespace-pre-wrap text-base leading-relaxed text-slate-200">
            {resolution.solution.debriefing_markdown}
          </p>

          <div className="pt-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold tracking-wider text-amber-400 uppercase">
              <Clock className="h-4 w-4" aria-hidden="true" />
              {presentation.report_timeline_heading}
            </h3>
            <ol className="mt-4 space-y-3 border-l-2 border-amber-500/40 pl-5">
              {resolution.solution.timeline.map((step, index) => (
                <li key={`${step.time}-${index}`} className="relative">
                  <span className="font-mono text-xs font-bold text-amber-300">{step.time}</span>
                  <p className="mt-0.5 text-sm text-slate-200">{step.event}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <DetectiveBadgeCard
          profile={profile}
          era={presentation.era}
          cardHeading={presentation.rank_card_heading}
          rankLabels={presentation.rank_labels}
        />

        <CommunityStatsPanel
          stats={resolution.community_stats}
          culpritSuspectId={resolution.solution.culprit_suspect_id}
          heading={presentation.report_stats_heading}
        />
      </main>
    </div>
  );
}
