import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Clock, FileCheck2, FolderLock, FolderOpen, LogOut } from 'lucide-react';
import { DetectiveBadgeCard } from '@/components/agency/DetectiveBadgeCard';
import { ApiServiceError } from '@/lib/server/api-response';
import { requireAuthenticatedUser } from '@/lib/server/auth-context';
import { listCasesForUser } from '@/lib/server/session-service';
import { createSupabaseSessionRepository } from '@/lib/server/supabase-session-repository';

export const dynamic = 'force-dynamic';

const DIFFICULTY_LABEL = {
  facil: 'Fácil',
  medio: 'Médio',
  dificil: 'Difícil',
} as const;

export default async function AgencyDashboardPage() {
  let user;
  try {
    user = await requireAuthenticatedUser();
  } catch (err) {
    if (err instanceof ApiServiceError && err.status === 401) {
      redirect('/');
    }
    throw err;
  }

  const repo = createSupabaseSessionRepository();
  const { profile, cases } = await listCasesForUser(repo, user);

  return (
    <div className="min-h-dvh bg-[#090a0f]">
      <a
        href="#agency-main"
        className="visually-hidden fixed top-3 left-3 z-50 rounded-md bg-amber-500 px-4 py-2 font-semibold text-slate-950"
      >
        Ir para o conteúdo principal
      </a>

      <header className="border-b border-[#2a3045] bg-[#0e1018]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.22em] text-amber-400 uppercase">
              Agência de Investigação
            </p>
            <p className="text-sm font-medium text-slate-200">Central de Dossiês</p>
          </div>

          <form action="/auth/signout" method="POST">
            <button
              type="submit"
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#3a425e] bg-[#141724] px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-amber-500/60 hover:text-amber-300"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sair
            </button>
          </form>
        </div>
      </header>

      <main id="agency-main" className="mx-auto max-w-6xl space-y-8 px-6 py-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-100">
            Arquivos da Agência
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Acompanhe sua patente e abra o Terminal de Investigação dos casos liberados na sua conta.
          </p>
        </div>

        <DetectiveBadgeCard profile={profile} />

        <section aria-labelledby="cases-list-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="cases-list-heading" className="text-xl font-bold text-slate-100">
              Dossiês Disponíveis
            </h2>
          </div>

          {cases.length === 0 ? (
            <div className="rounded-xl border border-[#2a3045] bg-[#11131c] p-8 text-center text-slate-400">
              Nenhum caso publicado no arquivo ainda.
            </div>
          ) : (
            <ul className="grid gap-5 md:grid-cols-2">
              {cases.map((item) => {
                const isComingSoon = item.status === 'coming_soon';
                const isFinished =
                  item.session_status === 'solved' || item.session_status === 'closed';

                return (
                  <li
                    key={item.id}
                    className="flex flex-col justify-between rounded-xl border border-[#2a3045] bg-[#11131c] p-6 shadow-lg"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-amber-300">
                          {item.code}
                        </span>
                        <div className="flex items-center gap-3 text-xs text-slate-400">
                          <span>Dificuldade: {DIFFICULTY_LABEL[item.difficulty]}</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            ~{item.estimated_minutes} min
                          </span>
                        </div>
                      </div>

                      <h3 className="mt-4 text-xl font-bold text-slate-100">{item.title}</h3>
                      <p className="mt-1 text-sm font-medium text-amber-200/90">{item.subtitle}</p>
                      <p className="mt-3 text-sm text-slate-400">{item.synopsis}</p>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#2a3045] pt-4">
                      {isComingSoon ? (
                        <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-500">
                          <FolderLock className="h-4 w-4" aria-hidden="true" />
                          Em breve (Temporada {item.season_number})
                        </span>
                      ) : item.has_access ? (
                        <>
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                            {isFinished ? (
                              <>
                                <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                                {item.session_status === 'solved'
                                  ? 'Caso solucionado'
                                  : 'Caso encerrado'}
                              </>
                            ) : (
                              <>
                                <FolderOpen className="h-4 w-4" aria-hidden="true" />
                                {item.session_status === 'active'
                                  ? 'Investigação em andamento'
                                  : 'Acesso liberado'}
                              </>
                            )}
                          </span>

                          <div className="flex items-center gap-2">
                            {isFinished && (
                              <Link
                                href={`/terminal/${item.slug}/relatorio`}
                                className="inline-flex min-h-11 items-center rounded-lg border border-amber-500/50 bg-amber-500/10 px-4 py-2 text-sm font-semibold text-amber-300 transition hover:bg-amber-500/20"
                              >
                                Ver Relatório Final
                              </Link>
                            )}
                            <Link
                              href={`/terminal/${item.slug}`}
                              className="inline-flex min-h-11 items-center rounded-lg bg-amber-500 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
                            >
                              {isFinished
                                ? 'Reabrir Dossiê'
                                : item.session_status === 'active'
                                  ? 'Continuar Terminal'
                                  : 'Abrir Terminal'}
                            </Link>
                          </div>
                        </>
                      ) : (
                        <div className="flex w-full items-center justify-between gap-3">
                          <span className="inline-flex items-center gap-2 text-xs text-slate-400">
                            <FolderLock className="h-4 w-4 text-slate-500" aria-hidden="true" />
                            Acesso pendente para {profile.email}
                          </span>
                          <span className="rounded-md border border-[#3a425e] px-3 py-1.5 text-xs text-slate-300">
                            Liberação automática após compra
                          </span>
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
