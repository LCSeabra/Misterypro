'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Download,
  FileCheck2,
  Gavel,
  Lightbulb,
  Monitor,
  Tv,
} from 'lucide-react';
import type {
  DossierPdfResponse,
  EvidenceDTO,
  FolderDTO,
  RevealHintResponse,
  TerminalStateDTO,
} from '@/lib/contracts/terminal-dto.schema';
import { AudioEvidencePlayer } from '@/components/terminal/AudioEvidencePlayer';
import { EvidenceViewer } from '@/components/terminal/EvidenceViewer';
import { FolderSidebar } from '@/components/terminal/FolderSidebar';
import { HintsDrawer } from '@/components/terminal/HintsDrawer';
import { UnlockFolderDialog } from '@/components/terminal/UnlockFolderDialog';
import { VerdictDialog } from '@/components/terminal/VerdictDialog';

const TV_MODE_STORAGE_KEY = 'agencia_tv_mode';
// Renova Signed URLs (TTL 60 min) silenciosamente a cada 45 min em partidas longas de sala
const SIGNED_URL_REFRESH_INTERVAL_MS = 45 * 60 * 1000;

interface TerminalWorkspaceProps {
  initialState: TerminalStateDTO;
}

function findFirstEvidence(state: TerminalStateDTO): EvidenceDTO | null {
  for (const folder of state.folders) {
    if (folder.is_unlocked && folder.evidences.length > 0) {
      return folder.evidences[0] ?? null;
    }
  }
  return null;
}

export function TerminalWorkspace({ initialState }: TerminalWorkspaceProps) {
  const [terminalState, setTerminalState] = useState<TerminalStateDTO>(initialState);
  const [activeView, setActiveView] = useState<'evidence' | 'suspects'>('evidence');
  const [selectedEvidence, setSelectedEvidence] = useState<EvidenceDTO | null>(() =>
    findFirstEvidence(initialState),
  );
  const [activeAudio, setActiveAudio] = useState<EvidenceDTO | null>(null);
  const [folderToUnlock, setFolderToUnlock] = useState<FolderDTO | null>(null);
  const [isHintsOpen, setIsHintsOpen] = useState(false);
  const [isVerdictOpen, setIsVerdictOpen] = useState(false);
  const [tvMode, setTvMode] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(TV_MODE_STORAGE_KEY) === 'true';
      setTvMode(saved);
      document.documentElement.dataset.tvMode = saved ? 'true' : 'false';
    } catch {
      // Ignore storage access restrictions
    }
    return () => {
      document.documentElement.dataset.tvMode = 'false';
    };
  }, []);

  async function refreshAuthoritativeState(sessionId: string) {
    try {
      const res = await fetch(`/api/sessions/${sessionId}/state`, {
        method: 'GET',
        cache: 'no-store',
      });
      if (!res.ok) return;
      const freshState = (await res.json()) as TerminalStateDTO;
      setTerminalState(freshState);
      setSelectedEvidence((prev) => {
        if (!prev) return prev;
        for (const folder of freshState.folders) {
          const match = folder.evidences.find((e) => e.id === prev.id);
          if (match) return match;
        }
        return prev;
      });
      setActiveAudio((prev) => {
        if (!prev) return prev;
        for (const folder of freshState.folders) {
          const match = folder.evidences.find((e) => e.id === prev.id);
          if (match) return match;
        }
        return prev;
      });
    } catch {
      // Mantém estado atual caso haja oscilação momentânea de rede
    }
  }

  useEffect(() => {
    const timer = window.setInterval(() => {
      void refreshAuthoritativeState(terminalState.session_id);
    }, SIGNED_URL_REFRESH_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [terminalState.session_id]);

  function toggleTvMode() {
    setTvMode((prev) => {
      const next = !prev;
      document.documentElement.dataset.tvMode = next ? 'true' : 'false';
      try {
        window.localStorage.setItem(TV_MODE_STORAGE_KEY, next ? 'true' : 'false');
      } catch {
        // Ignore storage write restrictions
      }
      return next;
    });
  }

  function handleFolderUnlocked(nextState: TerminalStateDTO, message: string) {
    setTerminalState(nextState);
    setBannerMessage(message);

    // Seleciona automaticamente a primeira evidência da pasta recém-destravada
    if (folderToUnlock) {
      const unlockedFolder = nextState.folders.find((f) => f.id === folderToUnlock.id);
      const firstNewEvidence = unlockedFolder?.evidences[0];
      if (firstNewEvidence) {
        setSelectedEvidence(firstNewEvidence);
        setActiveView('evidence');
      }
    }
    setFolderToUnlock(null);
  }

  function handleHintRevealed(response: RevealHintResponse) {
    setTerminalState((prev) => {
      const revealedSet = new Set(
        prev.hints.filter((h) => h.is_revealed).map((h) => h.id),
      );
      revealedSet.add(response.hint_id);

      const updatedHints = prev.hints.map((hint) => {
        if (hint.id === response.hint_id) {
          return {
            ...hint,
            is_revealed: true,
            can_reveal: false,
            text: response.text,
          };
        }
        if (hint.is_revealed) {
          return hint;
        }
        const priorAllRevealed = prev.hints
          .filter((other) => other.folder_id === hint.folder_id && other.order < hint.order)
          .every((other) => revealedSet.has(other.id));
        return {
          ...hint,
          can_reveal: prev.status === 'active' && priorAllRevealed,
        };
      });

      return {
        ...prev,
        projected_max_score: response.projected_max_score,
        hints: updatedHints,
      };
    });
  }

  function handleVerdictAttemptFailed(attemptsUsed: number) {
    setTerminalState((prev) => ({
      ...prev,
      verdict_attempts: attemptsUsed,
      projected_max_score: Math.max(100, prev.projected_max_score - 150),
    }));
    void refreshAuthoritativeState(terminalState.session_id);
  }

  async function handleDownloadDossierPdf() {
    setIsDownloadingPdf(true);
    setBannerMessage(null);
    try {
      const response = await fetch(
        `/api/sessions/${terminalState.session_id}/dossier-pdf`,
        { method: 'GET' },
      );
      const payload = await response.json();
      if (!response.ok) {
        setBannerMessage(
          payload?.error?.message ?? 'Não foi possível gerar o link do dossiê PDF.',
        );
        return;
      }
      const data = payload as DossierPdfResponse;
      window.open(data.download_url, '_blank', 'noopener,noreferrer');
    } catch {
      setBannerMessage('Falha ao solicitar o download do dossiê PDF.');
    } finally {
      setIsDownloadingPdf(false);
    }
  }

  const isSessionFinished = terminalState.status !== 'active';
  const { presentation } = terminalState;

  return (
    <div
      data-era={presentation.era}
      className="flex min-h-dvh flex-col bg-[var(--surface-bg)]"
    >
      <a
        href="#terminal-content"
        className="visually-hidden fixed top-3 left-3 z-50 rounded-md bg-amber-500 px-4 py-2 font-semibold text-slate-950"
      >
        Ir para o visualizador de evidências
      </a>

      <header className="border-b border-[#2a3045] bg-[#0e1018]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/agencia"
              aria-label="Voltar aos Arquivos da Agência"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#2a3045] bg-[#141724] px-3 py-2 text-xs font-medium text-slate-300 hover:border-amber-500/60 hover:text-amber-300"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Agência</span>
            </Link>

            <div>
              <p className="font-mono text-xs text-amber-400 uppercase">
                {terminalState.case_code} • {presentation.era_badge_label}
              </p>
              <h1 className="text-base font-bold text-slate-100 sm:text-lg">
                {terminalState.case_title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!tvMode && (
              <span className="hidden rounded-lg border border-[#2a3045] bg-[#0b0d14] px-3 py-2 font-mono text-xs text-slate-300 md:inline-block">
                Teto atual:{' '}
                <strong className="text-amber-300">{terminalState.projected_max_score} pts</strong>
              </span>
            )}

            <button
              type="button"
              onClick={toggleTvMode}
              aria-pressed={tvMode}
              className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                tvMode
                  ? 'border-amber-500 bg-amber-500/20 text-amber-200'
                  : 'border-[#3a425e] bg-[#141724] text-slate-200 hover:border-amber-500/60'
              }`}
            >
              {tvMode ? (
                <>
                  <Monitor className="h-4 w-4" aria-hidden="true" />
                  Modo Padrão
                </>
              ) : (
                <>
                  <Tv className="h-4 w-4" aria-hidden="true" />
                  Modo Sala / TV
                </>
              )}
            </button>

            {terminalState.has_printable_dossier && (
              <button
                type="button"
                onClick={handleDownloadDossierPdf}
                disabled={isDownloadingPdf}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#3a425e] bg-[#141724] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-amber-500/60 hover:text-amber-300 disabled:opacity-60"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {isDownloadingPdf ? 'Gerando PDF...' : presentation.dossier_pdf_button_label}
              </button>
            )}

            {!isSessionFinished && (
              <button
                type="button"
                onClick={() => setIsHintsOpen(true)}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#3a425e] bg-[#141724] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-amber-500/60 hover:text-amber-300"
              >
                <Lightbulb className="h-4 w-4 text-amber-400" aria-hidden="true" />
                {presentation.hints_button_label}
              </button>
            )}

            {isSessionFinished ? (
              <Link
                href={`/terminal/${terminalState.case_slug}/relatorio`}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
              >
                <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                Ver Relatório Final
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setIsVerdictOpen(true)}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-400"
              >
                <Gavel className="h-4 w-4" aria-hidden="true" />
                {presentation.verdict_button_label}
              </button>
            )}
          </div>
        </div>
      </header>

      {bannerMessage && (
        <div
          role="status"
          aria-live="polite"
          className="border-b border-emerald-500/30 bg-emerald-950/50 px-6 py-2.5 text-center text-sm text-emerald-200"
        >
          {bannerMessage}
        </div>
      )}

      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[310px_minmax(0,1fr)]">
        <FolderSidebar
          folders={terminalState.folders}
          presentation={presentation}
          activeView={activeView}
          selectedEvidenceId={selectedEvidence?.id ?? null}
          onSelectEvidence={(ev) => {
            setSelectedEvidence(ev);
            setActiveView('evidence');
          }}
          onSelectSuspects={() => setActiveView('suspects')}
          onRequestUnlockFolder={(folder) => setFolderToUnlock(folder)}
        />

        <main id="terminal-content" className="min-w-0">
          {activeView === 'suspects' ? (
            <section
              aria-labelledby="suspects-heading"
              className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-5 sm:p-6"
            >
              <h2 id="suspects-heading" className="text-2xl font-bold text-slate-100">
                {presentation.suspects_tab_label}
              </h2>
              <p className="text-sm text-slate-400">{presentation.suspects_intro}</p>

              <ul className="grid gap-4 sm:grid-cols-2">
                {terminalState.verdict_options.suspects.map((suspect) => (
                  <li
                    key={suspect.id}
                    className="flex items-start gap-4 rounded-xl border border-[#2a3045] bg-[#0b0d14] p-4"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={suspect.avatar_signed_url}
                      alt={`Retrato de ${suspect.name}`}
                      className="h-20 w-20 shrink-0 rounded-lg border border-[#3a425e] object-cover"
                    />
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-slate-100">{suspect.name}</h3>
                      <p className="text-xs font-medium text-amber-300">{suspect.role}</p>
                      <p className="mt-2 text-sm text-slate-300">{suspect.short_bio}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : selectedEvidence ? (
            <EvidenceViewer
              evidence={selectedEvidence}
              presentation={presentation}
              isCurrentAudio={activeAudio?.id === selectedEvidence.id}
              onPlayAudio={(ev) => setActiveAudio(ev)}
            />
          ) : (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-8 text-center text-slate-400">
              Selecione um registro na barra lateral para iniciar a análise.
            </div>
          )}
        </main>
      </div>

      <AudioEvidencePlayer
        evidence={activeAudio}
        onDismiss={() => setActiveAudio(null)}
      />

      <UnlockFolderDialog
        sessionId={terminalState.session_id}
        folder={folderToUnlock}
        presentation={presentation}
        onClose={() => setFolderToUnlock(null)}
        onUnlocked={handleFolderUnlocked}
      />

      <HintsDrawer
        sessionId={terminalState.session_id}
        isOpen={isHintsOpen}
        hints={terminalState.hints}
        presentation={presentation}
        projectedMaxScore={terminalState.projected_max_score}
        onClose={() => setIsHintsOpen(false)}
        onHintRevealed={handleHintRevealed}
      />

      <VerdictDialog
        sessionId={terminalState.session_id}
        isOpen={isVerdictOpen}
        presentation={presentation}
        verdictAttempts={terminalState.verdict_attempts}
        maxVerdictAttempts={terminalState.max_verdict_attempts}
        options={terminalState.verdict_options}
        onClose={() => setIsVerdictOpen(false)}
        onAttemptFailed={handleVerdictAttemptFailed}
      />
    </div>
  );
}
