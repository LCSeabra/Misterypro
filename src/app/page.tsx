import { Compass, Feather, FileSearch, Landmark, Radio, ShieldCheck } from 'lucide-react';
import { LoginForm } from '@/components/auth/LoginForm';
import {
  ERA_PRESENTATION_PRESETS,
  ORDERED_CASE_ERAS,
  type CaseEra,
} from '@/lib/presentation/era-presets';
import { sanitizeNextPath } from '@/lib/security/safe-redirect';

interface HomePageProps {
  searchParams: Promise<{ next?: string; auth_error?: string }>;
}

const ERA_ACCENTS: Record<CaseEra, { border: string; badge: string; icon: typeof Landmark }> = {
  antiquity: {
    border: 'border-[#63513a]/70',
    badge: 'text-[#e5b874]',
    icon: Landmark,
  },
  medieval: {
    border: 'border-[#6e4638]/70',
    badge: 'text-[#eab04d]',
    icon: Feather,
  },
  contemporary: {
    border: 'border-[#3a5270]/70',
    badge: 'text-sky-300',
    icon: Radio,
  },
};

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const safeNext = sanitizeNextPath(params.next, '/agencia');

  return (
    <div className="era-shell relative min-h-dvh overflow-x-clip">
      <a
        href="#login-access"
        className="visually-hidden fixed top-3 left-3 z-50 rounded-md bg-amber-500 px-4 py-2 font-semibold text-slate-950"
      >
        Ir para o acesso do investigador
      </a>

      {/* Barra superior atemporal */}
      <header className="border-b border-[var(--border-subtle)] bg-[var(--surface-header)]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-400">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-mono text-[0.7rem] font-semibold tracking-[0.26em] text-amber-400 uppercase">
                Arquivo Atemporal • Acesso Restrito
              </p>
              <p className="font-editorial text-sm font-semibold text-slate-100">
                Agência de Investigação Criminal
              </p>
            </div>
          </div>

          <span className="hidden items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3.5 py-1.5 text-xs text-slate-300 sm:inline-flex">
            <ShieldCheck className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            Dossiês criptografados • Modo Sala/TV &amp; PDF A4
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10 lg:py-14">
        {/* Hero editorial + formulário de entrada */}
        <section className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.85fr)] lg:gap-12">
          <div className="space-y-6">
            <div className="space-y-3">
              <p className="inline-flex items-center gap-2 rounded-full border border-amber-500/35 bg-amber-500/10 px-3.5 py-1 font-mono text-xs font-semibold tracking-[0.2em] text-amber-300 uppercase">
                <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
                Crimes Através dos Séculos
              </p>
              <h1 className="font-editorial text-4xl leading-[1.12] font-bold tracking-tight text-slate-50 sm:text-5xl">
                Cada século esconde uma verdade.{' '}
                <span className="text-amber-400">Escolha sua era e rompa o sigilo.</span>
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-slate-300">
                Da cera lacrada dos fóruns antigos aos manuscritos medievais e às fitas K7 das
                delegacias noturnas dos anos 90: examine provas reais, construa sua identidade de
                investigador e submeta o veredito oficial sem spoilers.
              </p>
            </div>

            {/* Ilustração Hero LCP com fetchpriority="high" (Modern Web Guidance) */}
            <figure className="relative overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[#07080d] shadow-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/eras/hero-timeless-desk.jpg"
                alt="Mesa de investigação atemporal reunindo lâmpada de bronze e papiros antigos, dossiê medieval com lacre de cera vermelha, lupa de latão e gravador microcassete dos anos 90 sob brilho de monitor CRT"
                width={1376}
                height={768}
                fetchPriority="high"
                className="aspect-video w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08090e] via-transparent to-transparent opacity-85"
              />
              <figcaption className="absolute right-0 bottom-0 left-0 flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-xs text-slate-200">
                <span className="font-mono tracking-wider text-amber-300 uppercase">
                  Papiro • Lacre Real • Fita K7 (1998)
                </span>
                <span className="text-slate-300">
                  Ao entrar, escolha a época e forje sua identidade de investigador
                </span>
              </figcaption>
            </figure>

            {/* Benefícios enxutos */}
            <dl className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)]/90 p-4">
                <dt className="font-mono text-xs font-semibold text-amber-400 uppercase">
                  01 • Anti-Spoiler Real
                </dt>
                <dd className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Pastas trancadas, senhas e vereditos validados exclusivamente no servidor.
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)]/90 p-4">
                <dt className="font-mono text-xs font-semibold text-amber-400 uppercase">
                  02 • Identidade por Era
                </dt>
                <dd className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Personalize seu retrato ilustrado, codinome e patente de Magistrado a Inspetor.
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)]/90 p-4">
                <dt className="font-mono text-xs font-semibold text-amber-400 uppercase">
                  03 • Sala, TV ou Papel
                </dt>
                <dd className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Baixe o dossiê inicial em PDF A4 e ative o Modo Sala/TV para jogar em grupo.
                </dd>
              </div>
            </dl>
          </div>

          {/* Card de Login */}
          <div id="login-access" className="lg:sticky lg:top-8">
            <LoginForm nextPath={safeNext} initialAuthError={params.auth_error ?? null} />
          </div>
        </section>

        {/* Vitrine Atemporal das 3 Eras Investigativas */}
        <section aria-labelledby="eras-preview-heading" className="mt-14 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <p className="font-mono text-xs tracking-[0.22em] text-amber-400 uppercase">
                Três Mundos de Investigação
              </p>
              <h2
                id="eras-preview-heading"
                className="font-editorial mt-1 text-2xl font-bold text-slate-100 sm:text-3xl"
              >
                A interface inteira se transforma conforme a época escolhida
              </h2>
            </div>
            <p className="max-w-md text-xs text-slate-400">
              Logo após o acesso, você escolhe a era que deseja explorar e cria a identidade do seu
              detetive com trajes autênticos do período.
            </p>
          </div>

          <ul className="grid gap-5 md:grid-cols-3">
            {ORDERED_CASE_ERAS.map((eraKey) => {
              const preset = ERA_PRESENTATION_PRESETS[eraKey];
              const accent = ERA_ACCENTS[eraKey];
              const EraIcon = accent.icon;

              return (
                <li
                  key={eraKey}
                  className={`era-card-hover overflow-hidden rounded-2xl border ${accent.border} bg-[var(--surface-panel)] shadow-xl`}
                >
                  <div className="relative aspect-video overflow-hidden bg-[#07080d]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={preset.portal_image_path}
                      alt={`${preset.era_badge_label} — ${preset.era_tagline}`}
                      width={1376}
                      height={768}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#11131c] via-transparent to-transparent opacity-90"
                    />
                    <span
                      className={`absolute bottom-3 left-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/70 px-3 py-1 font-mono text-[0.7rem] font-semibold backdrop-blur ${accent.badge}`}
                    >
                      <EraIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      {preset.era_period_label}
                    </span>
                  </div>

                  <div className="space-y-2.5 p-5">
                    <h3 className="font-editorial text-xl font-bold text-slate-100">
                      {preset.era_badge_label}
                    </h3>
                    <p className="text-sm font-medium text-amber-200/90">{preset.era_tagline}</p>
                    <p className="text-xs leading-relaxed text-slate-400">{preset.era_atmosphere}</p>
                    <p className="border-t border-[var(--border-subtle)] pt-3 font-mono text-[0.7rem] text-slate-400">
                      Patentes: {preset.rank_labels.recruta} → {preset.rank_labels.inspetor}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </main>
    </div>
  );
}
