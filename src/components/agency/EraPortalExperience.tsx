'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Clock,
  Compass,
  Crown,
  Feather,
  FileCheck2,
  FolderLock,
  FolderOpen,
  Landmark,
  LogOut,
  Radio,
  Sparkles,
} from 'lucide-react';
import type {
  CaseSummaryDTO,
  GlobalLeaderboardResponseDTO,
  ProfileSummaryDTO,
} from '@/lib/contracts/terminal-dto.schema';
import {
  ERA_PRESENTATION_PRESETS,
  ORDERED_CASE_ERAS,
  type CaseEra,
} from '@/lib/presentation/era-presets';
import { AgencyHonorRollPanel } from '@/components/agency/AgencyHonorRollPanel';
import { DetectiveBadgeCard } from '@/components/agency/DetectiveBadgeCard';
import { DetectivePersonaModal } from '@/components/agency/DetectivePersonaModal';

const DIFFICULTY_LABEL = {
  facil: 'Fácil',
  medio: 'Médio',
  dificil: 'Difícil',
} as const;

const ERA_ICONS: Record<CaseEra, typeof Landmark> = {
  antiquity: Landmark,
  medieval: Feather,
  contemporary: Radio,
};

interface EraPortalExperienceProps {
  initialProfile: ProfileSummaryDTO;
  cases: CaseSummaryDTO[];
  honorRoll: GlobalLeaderboardResponseDTO;
}

export function EraPortalExperience({
  initialProfile,
  cases,
  honorRoll,
}: EraPortalExperienceProps) {
  const [profile, setProfile] = useState<ProfileSummaryDTO>(initialProfile);
  const [hubTab, setHubTab] = useState<'cases' | 'honor_roll'>('cases');
  const [showPortal, setShowPortal] = useState<boolean>(initialProfile.selected_era === null);
  const [isUpdatingEra, setIsUpdatingEra] = useState(false);
  const [eraError, setEraError] = useState<string | null>(null);
  const [isPersonaModalOpen, setIsPersonaModalOpen] = useState(false);

  const activeEra: CaseEra = profile.selected_era ?? 'contemporary';
  const presentation = ERA_PRESENTATION_PRESETS[activeEra];

  async function selectEra(nextEra: CaseEra) {
    setEraError(null);
    setIsUpdatingEra(true);
    try {
      const response = await fetch('/api/profile/preferences', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selected_era: nextEra }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setEraError(payload?.error?.message ?? 'Não foi possível selecionar esta era agora.');
        return;
      }

      const updatedProfile = payload.profile as ProfileSummaryDTO;
      setProfile(updatedProfile);
      setShowPortal(false);

      // Se o jogador ainda não criou sua identidade nesta era, abre o criador automaticamente
      if (!updatedProfile.era_personas[nextEra]) {
        setIsPersonaModalOpen(true);
      }
    } catch {
      setEraError('Erro de conexão ao salvar sua era escolhida. Tente novamente.');
    } finally {
      setIsUpdatingEra(false);
    }
  }

  // Tela cheia de Portal de Escolha de Era (pós-login inicial ou ao clicar em "Portal de Eras")
  if (showPortal) {
    return (
      <div className="era-shell min-h-dvh">
        <header className="border-b border-[var(--border-subtle)] bg-[var(--surface-header)]/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/12 text-amber-400">
                <Compass className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="font-mono text-[0.7rem] font-semibold tracking-[0.24em] text-amber-400 uppercase">
                  Portal Temporal da Agência
                </p>
                <p className="text-sm font-medium text-slate-200">{profile.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {profile.selected_era && (
                <button
                  type="button"
                  onClick={() => setShowPortal(false)}
                  className="min-h-11 cursor-pointer rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-4 py-2 text-sm font-medium text-slate-200 hover:border-amber-500/60"
                >
                  Voltar à {ERA_PRESENTATION_PRESETS[profile.selected_era].era_short_label}
                </button>
              )}

              <form action="/auth/signout" method="POST">
                <button
                  type="submit"
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-panel)] px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-amber-500/60 hover:text-amber-300"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sair
                </button>
              </form>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl space-y-8 px-6 py-10 lg:py-14">
          <div className="mx-auto max-w-3xl text-center">
            <p className="font-mono text-xs font-semibold tracking-[0.26em] text-amber-400 uppercase">
              Passo 1 de 2 • Escolha o Cenário Histórico
            </p>
            <h1 className="font-editorial mt-2 text-3xl font-bold tracking-tight text-slate-50 sm:text-5xl">
              Qual era você deseja investigar?
            </h1>
            <p className="mt-3 text-base text-slate-300">
              Toda a atmosfera, nomenclatura e a sua identidade de detetive se transformarão para a
              época selecionada. Você poderá viajar entre eras a qualquer momento.
            </p>
          </div>

          {eraError && (
            <div
              role="alert"
              className="mx-auto max-w-xl rounded-lg border border-red-500/40 bg-red-950/50 px-4 py-3 text-center text-sm text-red-200"
            >
              {eraError}
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-3">
            {ORDERED_CASE_ERAS.map((eraKey) => {
              const preset = ERA_PRESENTATION_PRESETS[eraKey];
              const EraIcon = ERA_ICONS[eraKey];
              const eraCases = cases.filter((c) => c.era === eraKey);
              const unlockedCount = eraCases.filter((c) => c.has_access).length;
              const existingPersona = profile.era_personas[eraKey];

              return (
                <article
                  key={eraKey}
                  data-era={eraKey}
                  className="era-panel era-card-hover flex flex-col overflow-hidden rounded-2xl border"
                >
                  <div className="relative aspect-video overflow-hidden bg-black">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={preset.portal_image_path}
                      alt={`${preset.era_badge_label} — ${preset.era_tagline}`}
                      width={1376}
                      height={768}
                      className="h-full w-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--surface-panel)] via-transparent to-transparent opacity-95"
                    />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/75 px-3 py-1 font-mono text-[0.7rem] font-semibold text-[var(--accent-amber)] backdrop-blur">
                        <EraIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        {preset.era_period_label}
                      </span>
                      {unlockedCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-950/85 px-2.5 py-1 font-mono text-[0.68rem] font-semibold text-emerald-300 backdrop-blur">
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          {unlockedCount} dossiê{unlockedCount > 1 ? 's' : ''} liberado
                          {unlockedCount > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div className="space-y-3">
                      <div>
                        <h2 className="text-2xl font-bold text-[var(--text-primary)]">
                          {preset.era_badge_label}
                        </h2>
                        <p className="mt-1 text-sm font-medium text-[var(--accent-amber)]">
                          {preset.era_tagline}
                        </p>
                      </div>

                      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                        {preset.era_atmosphere}
                      </p>

                      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3 text-xs text-[var(--text-muted)]">
                        <p>
                          Carreira:{' '}
                          <strong className="text-[var(--text-primary)]">
                            {preset.rank_labels.recruta} → {preset.rank_labels.inspetor}
                          </strong>
                        </p>
                        {existingPersona && (
                          <p className="mt-1 text-[var(--accent-amber)]">
                            Identidade ativa: <strong>{existingPersona.codename}</strong>
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isUpdatingEra}
                      onClick={() => selectEra(eraKey)}
                      className="mt-6 inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--accent-amber)] px-5 py-3 text-sm font-bold text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <span>Entrar em {preset.era_short_label}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </main>
      </div>
    );
  }

  // Central da Agência 100% skinada conforme `activeEra`
  const eraCases = cases.filter((c) => c.era === activeEra);
  const otherEraEntitledCases = cases.filter((c) => c.era !== activeEra && c.has_access);
  const otherErasWithAccess = Array.from(new Set(otherEraEntitledCases.map((c) => c.era)));

  return (
    <div data-era={activeEra} className="era-shell min-h-dvh">
      <a
        href="#agency-main"
        className="visually-hidden fixed top-3 left-3 z-50 rounded-md bg-[var(--accent-amber)] px-4 py-2 font-semibold text-slate-950"
      >
        Ir para o conteúdo principal
      </a>

      <header className="border-b border-[var(--border-subtle)] bg-[var(--surface-header)]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <p className="font-mono text-xs font-semibold tracking-[0.22em] text-[var(--accent-amber)] uppercase">
              {presentation.hub_eyebrow}
            </p>
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {presentation.era_badge_label}
            </p>
          </div>

          {/* Seletor rápido de Era no topo */}
          <nav aria-label="Alternar era histórica" className="flex flex-wrap items-center gap-1.5">
            {ORDERED_CASE_ERAS.map((eraKey) => {
              const itemPreset = ERA_PRESENTATION_PRESETS[eraKey];
              const ItemIcon = ERA_ICONS[eraKey];
              const isSelected = eraKey === activeEra;
              return (
                <button
                  key={eraKey}
                  type="button"
                  disabled={isUpdatingEra}
                  onClick={() => {
                    if (!isSelected) void selectEra(eraKey);
                  }}
                  aria-current={isSelected ? 'true' : undefined}
                  className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    isSelected
                      ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <ItemIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{itemPreset.era_short_label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setShowPortal(true)}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
            >
              <Compass className="h-3.5 w-3.5 text-[var(--accent-amber)]" aria-hidden="true" />
              Portal
            </button>

            <form action="/auth/signout" method="POST">
              <button
                type="submit"
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-panel)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sair
              </button>
            </form>
          </nav>
        </div>
      </header>

      <main id="agency-main" className="mx-auto max-w-6xl space-y-8 px-6 py-8">
        {/* Banner atmosférico da Era ativa */}
        <section className="era-panel relative overflow-hidden rounded-2xl border">
          <div className="grid items-center lg:grid-cols-[minmax(0,1.25fr)_340px]">
            <div className="space-y-2 p-6 sm:p-8">
              <p className="font-mono text-xs font-semibold tracking-[0.22em] text-[var(--accent-amber)] uppercase">
                {presentation.era_period_label} • {presentation.workspace_label}
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
                {presentation.hub_title}
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
                {presentation.hub_subtitle}
              </p>
            </div>

            <div className="relative hidden h-full min-h-44 overflow-hidden border-l border-[var(--border-subtle)] lg:block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={presentation.portal_image_path}
                alt={presentation.era_badge_label}
                width={1376}
                height={768}
                className="h-full w-full object-cover opacity-85"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[var(--surface-panel)] via-transparent to-transparent"
              />
            </div>
          </div>
        </section>

        {eraError && (
          <div
            role="alert"
            className="rounded-lg border border-red-500/40 bg-red-950/50 px-4 py-3 text-sm text-red-200"
          >
            {eraError}
          </div>
        )}

        {/* Carteira / Carta-Patente / Insígnia com Avatar da Era */}
        <DetectiveBadgeCard
          profile={profile}
          era={activeEra}
          onEditPersona={() => setIsPersonaModalOpen(true)}
        />

        {/* Aviso inteligente se o usuário possui dossiê liberado em outra era */}
        {otherEraEntitledCases.length > 0 && (
          <aside
            aria-label="Dossiês liberados em outras eras"
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-500/40 bg-[var(--accent-amber-soft)] px-5 py-4"
          >
            <div className="flex items-start gap-3">
              <Sparkles
                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-amber)]"
                aria-hidden="true"
              />
              <div className="text-sm">
                <p className="font-semibold text-[var(--text-primary)]">
                  Você possui {otherEraEntitledCases.length} dossiê
                  {otherEraEntitledCases.length > 1 ? 's' : ''} liberado
                  {otherEraEntitledCases.length > 1 ? 's' : ''} em outra era
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Alterne de época com um clique para abrir os arquivos adquiridos na sua conta.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {otherErasWithAccess.map((targetEra) => (
                <button
                  key={targetEra}
                  type="button"
                  disabled={isUpdatingEra}
                  onClick={() => selectEra(targetEra)}
                  className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent-amber)] px-4 py-2 text-xs font-bold text-slate-950 transition hover:brightness-110"
                >
                  Viajar para {ERA_PRESENTATION_PRESETS[targetEra].era_short_label}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ))}
            </div>
          </aside>
        )}

        {/* Alternador entre Estante de Dossiês e Quadro Geral de Honra */}
        <div
          role="group"
          aria-label="Seções da Central da Agência"
          className="flex flex-wrap items-center gap-2 border-b border-[var(--border-subtle)] pb-3"
        >
          <button
            type="button"
            onClick={() => setHubTab('cases')}
            aria-pressed={hubTab === 'cases'}
            className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-sm font-bold transition ${
              hubTab === 'cases'
                ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
                : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
            }`}
          >
            <FolderOpen className="h-4 w-4" aria-hidden="true" />
            {presentation.cases_heading}
          </button>

          <button
            type="button"
            onClick={() => setHubTab('honor_roll')}
            aria-pressed={hubTab === 'honor_roll'}
            className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-sm font-bold transition ${
              hubTab === 'honor_roll'
                ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
                : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
            }`}
          >
            <Crown className="h-4 w-4" aria-hidden="true" />
            Quadro Geral de Honra ({honorRoll.total_ranked_agents})
          </button>
        </div>

        {hubTab === 'honor_roll' ? (
          <AgencyHonorRollPanel honorRoll={honorRoll} activeEra={activeEra} />
        ) : (
        <section aria-labelledby="cases-list-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="cases-list-heading"
              className="text-xl font-bold text-[var(--text-primary)] sm:text-2xl"
            >
              {presentation.cases_heading}
            </h2>
            <span className="font-mono text-xs text-[var(--text-muted)]">
              {eraCases.length} arquivo{eraCases.length === 1 ? '' : 's'} nesta era
            </span>
          </div>

          {eraCases.length === 0 ? (
            <div className="era-panel rounded-2xl border p-8 text-center">
              <p className="text-base font-medium text-[var(--text-primary)]">
                {presentation.empty_era_cases_notice}
              </p>
              <p className="mt-2 text-xs text-[var(--text-muted)]">
                Use o seletor de eras no topo para alternar para outra época com casos ativos.
              </p>
            </div>
          ) : (
            <ul className="grid gap-5 md:grid-cols-2">
              {eraCases.map((item) => {
                const isComingSoon = item.status === 'coming_soon';
                const isFinished =
                  item.session_status === 'solved' || item.session_status === 'closed';

                return (
                  <li
                    key={item.id}
                    className="era-panel era-card-hover flex flex-col justify-between overflow-hidden rounded-2xl border"
                  >
                    <div>
                      {item.cover_image_url && (
                        <div className="relative aspect-video overflow-hidden border-b border-[var(--border-subtle)] bg-black">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.cover_image_url}
                            alt={`Capa do dossiê ${item.title}`}
                            width={1376}
                            height={768}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--surface-panel)] via-transparent to-transparent opacity-85"
                          />
                        </div>
                      )}

                      <div className="p-6 pb-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded border border-amber-500/40 bg-[var(--accent-amber-soft)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--accent-amber)]">
                            {item.code}
                          </span>
                          <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
                            <span>Dificuldade: {DIFFICULTY_LABEL[item.difficulty]}</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                              ~{item.estimated_minutes} min
                            </span>
                          </div>
                        </div>

                        <h3 className="mt-4 text-xl font-bold text-[var(--text-primary)]">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-sm font-medium text-[var(--accent-amber)]">
                          {item.subtitle}
                        </p>
                        <p className="mt-3 text-sm text-[var(--text-secondary)]">{item.synopsis}</p>
                      </div>
                    </div>

                    <div className="mx-6 mt-6 mb-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                      {isComingSoon ? (
                        <span className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text-muted)]">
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
                                className="inline-flex min-h-11 items-center rounded-lg border border-amber-500/50 bg-[var(--accent-amber-soft)] px-4 py-2 text-sm font-semibold text-[var(--accent-amber)] transition hover:brightness-110"
                              >
                                Ver Relatório Final
                              </Link>
                            )}
                            <Link
                              href={`/terminal/${item.slug}`}
                              className="inline-flex min-h-11 items-center rounded-lg bg-[var(--accent-amber)] px-5 py-2 text-sm font-semibold text-slate-950 transition hover:brightness-110"
                            >
                              {isFinished
                                ? 'Reabrir Dossiê'
                                : item.session_status === 'active'
                                  ? 'Continuar Investigação'
                                  : 'Abrir Dossiê'}
                            </Link>
                          </div>
                        </>
                      ) : (
                        <div className="flex w-full items-center justify-between gap-3">
                          <span className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)]">
                            <FolderLock className="h-4 w-4" aria-hidden="true" />
                            Acesso pendente para {profile.email}
                          </span>
                          <span className="rounded-md border border-[var(--border-strong)] px-3 py-1.5 text-xs text-[var(--text-secondary)]">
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
        )}
      </main>

      <DetectivePersonaModal
        era={activeEra}
        profile={profile}
        isOpen={isPersonaModalOpen}
        onClose={() => setIsPersonaModalOpen(false)}
        onSaved={(updatedProfile) => setProfile(updatedProfile)}
      />
    </div>
  );
}
