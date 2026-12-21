'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CircleHelp,
  Download,
  FileCheck2,
  Gavel,
  Lightbulb,
  LockOpen,
  Monitor,
  NotebookPen,
  RotateCcw,
  Tv,
  X,
} from 'lucide-react';
import type {
  EvidenceDTO,
  EvidenceMark,
  EvidenceMarksMap,
  FolderDTO,
  ProfileSummaryDTO,
  RevealHintResponse,
  TerminalStateDTO,
} from '@/lib/contracts/terminal-dto.schema';
import { DetectiveAvatar } from '@/components/agency/DetectiveAvatar';
import {
  AudioEvidencePlayer,
  type AudioSeekRequest,
} from '@/components/terminal/AudioEvidencePlayer';
import { DetectiveNotebookDrawer } from '@/components/terminal/DetectiveNotebookDrawer';
import { EvidenceLightboxDialog } from '@/components/terminal/EvidenceLightboxDialog';
import { EvidenceViewer } from '@/components/terminal/EvidenceViewer';
import { FolderSidebar } from '@/components/terminal/FolderSidebar';
import { HintsDrawer } from '@/components/terminal/HintsDrawer';
import { HowToPlayDialog } from '@/components/terminal/HowToPlayDialog';
import { InvestigationBoardView } from '@/components/terminal/InvestigationBoardView';
import { UnlockFolderDialog } from '@/components/terminal/UnlockFolderDialog';
import { VerdictDialog } from '@/components/terminal/VerdictDialog';

const TV_MODE_STORAGE_KEY = 'agencia_tv_mode';
const SIGNED_URL_REFRESH_INTERVAL_MS = 45 * 60 * 1000;

interface TerminalWorkspaceProps {
  initialState: TerminalStateDTO;
  profile: ProfileSummaryDTO;
}

function findFirstEvidence(state: TerminalStateDTO): EvidenceDTO | null {
  for (const folder of state.folders) {
    if (folder.is_unlocked && folder.evidences.length > 0) {
      return folder.evidences[0] ?? null;
    }
  }
  return null;
}

export function TerminalWorkspace({ initialState, profile }: TerminalWorkspaceProps) {
  const [terminalState, setTerminalState] = useState<TerminalStateDTO>(initialState);
  const [activeView, setActiveView] = useState<'evidence' | 'suspects' | 'board'>('evidence');
  const [selectedEvidence, setSelectedEvidence] = useState<EvidenceDTO | null>(() =>
    findFirstEvidence(initialState),
  );
  const [activeAudio, setActiveAudio] = useState<EvidenceDTO | null>(null);
  const [audioSeekRequest, setAudioSeekRequest] = useState<AudioSeekRequest | null>(null);
  const [currentAudioSeconds, setCurrentAudioSeconds] = useState<number>(-1);
  const [lightboxEvidence, setLightboxEvidence] = useState<EvidenceDTO | null>(null);
  const [folderToUnlock, setFolderToUnlock] = useState<FolderDTO | null>(null);
  const [isHintsOpen, setIsHintsOpen] = useState(false);
  const [isNotebookOpen, setIsNotebookOpen] = useState(false);
  const [isManualOpen, setIsManualOpen] = useState(false);
  const [isVerdictOpen, setIsVerdictOpen] = useState(false);
  const [notes, setNotes] = useState<string>(initialState.investigator_notes);
  const [evidenceMarks, setEvidenceMarks] = useState<EvidenceMarksMap>(
    initialState.evidence_marks,
  );
  const [tvMode, setTvMode] = useState(false);
  const [unlockedStamp, setUnlockedStamp] = useState<{ code: string; message: string } | null>(
    null,
  );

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
      setEvidenceMarks(freshState.evidence_marks);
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

  async function handleMarkChange(evidenceId: string, nextMark: EvidenceMark | null) {
    const previousMarks = evidenceMarks;
    setEvidenceMarks((prev) => {
      const copy = { ...prev };
      if (nextMark === null) {
        delete copy[evidenceId];
      } else {
        copy[evidenceId] = nextMark;
      }
      return copy;
    });

    try {
      const res = await fetch(`/api/sessions/${terminalState.session_id}/evidence-marks`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ evidence_id: evidenceId, mark: nextMark }),
      });
      if (!res.ok) {
        setEvidenceMarks(previousMarks);
      }
    } catch {
      setEvidenceMarks(previousMarks);
    }
  }

  function handlePlayAudio(ev: EvidenceDTO, seekSeconds?: number) {
    setActiveAudio(ev);
    if (seekSeconds !== undefined) {
      setAudioSeekRequest({ seconds: seekSeconds, nonce: Date.now() });
    }
  }

  function handleFolderUnlocked(nextState: TerminalStateDTO, message: string) {
    const openedCode = folderToUnlock?.code ?? nextState.presentation.folder_singular.toUpperCase();
    setTerminalState(nextState);
    setEvidenceMarks(nextState.evidence_marks);
    setUnlockedStamp({ code: openedCode, message });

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

  const isSessionFinished = terminalState.status !== 'active';
  const { presentation } = terminalState;
  const activePersona = profile.era_personas[presentation.era] ?? null;
  const detectiveName = activePersona?.codename ?? profile.display_name ?? profile.email;
  const hasNotes = notes.trim().length > 0;

  return (
    <div data-era={presentation.era} className="era-shell flex min-h-dvh flex-col">
      <a
        href="#terminal-content"
        className="visually-hidden fixed top-3 left-3 z-50 rounded-md bg-[var(--accent-amber)] px-4 py-2 font-semibold text-slate-950"
      >
        Ir para o visualizador de evidências
      </a>

      <header className="border-b border-[var(--border-subtle)] bg-[var(--surface-header)]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/agencia"
              aria-label="Voltar aos Arquivos da Agência"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Agência</span>
            </Link>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-mono text-xs text-[var(--accent-amber)] uppercase">
                  {terminalState.case_code} • {presentation.era_badge_label}
                </p>
                {terminalState.is_replay && (
                  <span className="inline-flex items-center gap-1 rounded border border-sky-500/40 bg-sky-950/60 px-2 py-0.5 font-mono text-[0.65rem] font-semibold text-sky-300">
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Modo Sala / Revisão #{terminalState.replay_count}
                  </span>
                )}
              </div>
              <h1 className="text-base font-bold text-[var(--text-primary)] sm:text-lg">
                {terminalState.case_title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!tvMode && (
              <div className="hidden items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] py-1 pr-3 pl-1.5 xl:flex">
                <DetectiveAvatar
                  era={presentation.era}
                  avatar={activePersona?.avatar ?? null}
                  codename={detectiveName}
                  size="xs"
                />
                <div className="leading-tight">
                  <p className="font-mono text-[0.62rem] text-[var(--accent-amber)] uppercase">
                    {presentation.rank_labels[profile.rank]}
                  </p>
                  <p className="max-w-32 truncate text-xs font-semibold text-[var(--text-primary)]">
                    {detectiveName}
                  </p>
                </div>
              </div>
            )}

            {!tvMode && (
              <span className="hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-2 font-mono text-xs text-[var(--text-secondary)] md:inline-block">
                Teto:{' '}
                <strong className="text-[var(--accent-amber)]">
                  {terminalState.projected_max_score} pts
                </strong>
              </span>
            )}

            <button
              type="button"
              onClick={() => setIsManualOpen(true)}
              aria-label={presentation.manual_dialog_title}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
            >
              <CircleHelp className="h-4 w-4 text-[var(--accent-amber)]" aria-hidden="true" />
              <span className="hidden sm:inline">{presentation.manual_button_label}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsNotebookOpen(true)}
              className="relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
            >
              <NotebookPen className="h-4 w-4 text-[var(--accent-amber)]" aria-hidden="true" />
              <span>{presentation.notebook_button_label}</span>
              {hasNotes && (
                <span
                  aria-label="Possui anotações salvas"
                  className="h-2 w-2 rounded-full bg-emerald-400"
                />
              )}
            </button>

            <button
              type="button"
              onClick={toggleTvMode}
              aria-pressed={tvMode}
              className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                tvMode
                  ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
                  : 'border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:border-[var(--accent-amber)]'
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
              <a
                href={`/api/sessions/${terminalState.session_id}/dossier-pdf?redirect=1`}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {presentation.dossier_pdf_button_label}
              </a>
            )}

            {!isSessionFinished && (
              <button
                type="button"
                onClick={() => setIsHintsOpen(true)}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
              >
                <Lightbulb className="h-4 w-4 text-[var(--accent-amber)]" aria-hidden="true" />
                {presentation.hints_button_label}
              </button>
            )}

            {isSessionFinished ? (
              <Link
                href={`/terminal/${terminalState.case_slug}/relatorio`}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent-amber)] px-4 py-2 text-xs font-semibold text-slate-950 hover:brightness-110"
              >
                <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                Ver Relatório Final
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setIsVerdictOpen(true)}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-amber)] px-4 py-2 text-xs font-semibold text-slate-950 transition hover:brightness-110"
              >
                <Gavel className="h-4 w-4" aria-hidden="true" />
                {presentation.verdict_button_label}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Carimbo/Selo de Desbloqueio */}
      {unlockedStamp && (
        <div
          role="status"
          aria-live="polite"
          className="border-b border-emerald-500/40 bg-emerald-950/60 px-6 py-3"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded border-2 border-emerald-400/70 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-xs font-extrabold tracking-widest text-emerald-300 uppercase">
                <LockOpen className="h-3.5 w-3.5" aria-hidden="true" />
                SIGILO ROMPIDO • {unlockedStamp.code}
              </span>
              <p className="text-sm font-medium text-emerald-100">{unlockedStamp.message}</p>
            </div>
            <button
              type="button"
              onClick={() => setUnlockedStamp(null)}
              aria-label="Ocultar aviso de desbloqueio"
              className="cursor-pointer rounded p-1 text-emerald-300/80 hover:text-emerald-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <FolderSidebar
          folders={terminalState.folders}
          evidenceMarks={evidenceMarks}
          presentation={presentation}
          activeView={activeView}
          selectedEvidenceId={selectedEvidence?.id ?? null}
          onSelectEvidence={(ev) => {
            setSelectedEvidence(ev);
            setActiveView('evidence');
          }}
          onSelectSuspects={() => setActiveView('suspects')}
          onSelectBoard={() => setActiveView('board')}
          onRequestUnlockFolder={(folder) => setFolderToUnlock(folder)}
        />

        <main id="terminal-content" className="min-w-0">
          {activeView === 'board' ? (
            <InvestigationBoardView
              folders={terminalState.folders}
              evidenceMarks={evidenceMarks}
              suspects={terminalState.verdict_options.suspects}
              presentation={presentation}
              onInspectEvidence={(ev) => {
                setSelectedEvidence(ev);
                setActiveView('evidence');
              }}
            />
          ) : activeView === 'suspects' ? (
            <section
              aria-labelledby="suspects-heading"
              className="era-panel space-y-4 rounded-2xl border p-5 sm:p-6"
            >
              <h2 id="suspects-heading" className="text-2xl font-bold text-[var(--text-primary)]">
                {presentation.suspects_tab_label}
              </h2>
              <p className="text-sm text-[var(--text-muted)]">{presentation.suspects_intro}</p>

              <ul className="grid gap-4 sm:grid-cols-2">
                {terminalState.verdict_options.suspects.map((suspect) => (
                  <li
                    key={suspect.id}
                    className="flex items-start gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-4"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={suspect.avatar_signed_url}
                      alt={`Retrato de ${suspect.name}`}
                      className="h-20 w-20 shrink-0 rounded-lg border border-[var(--border-strong)] object-cover"
                    />
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-[var(--text-primary)]">
                        {suspect.name}
                      </h3>
                      <p className="text-xs font-medium text-[var(--accent-amber)]">
                        {suspect.role}
                      </p>
                      <p className="mt-2 text-sm text-[var(--text-secondary)]">
                        {suspect.short_bio}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : selectedEvidence ? (
            <EvidenceViewer
              evidence={selectedEvidence}
              presentation={presentation}
              currentMark={evidenceMarks[selectedEvidence.id] ?? null}
              isCurrentAudio={activeAudio?.id === selectedEvidence.id}
              currentAudioSeconds={currentAudioSeconds}
              isInLightbox={lightboxEvidence?.id === selectedEvidence.id}
              onMarkChange={(evId, nextMark) => void handleMarkChange(evId, nextMark)}
              onPlayAudio={handlePlayAudio}
              onOpenLightbox={(ev) => setLightboxEvidence(ev)}
            />
          ) : (
            <div className="era-panel rounded-2xl border p-8 text-center text-[var(--text-muted)]">
              Selecione um registro na barra lateral para iniciar a análise.
            </div>
          )}
        </main>
      </div>

      <AudioEvidencePlayer
        evidence={activeAudio}
        seekRequest={audioSeekRequest}
        onTimeUpdate={setCurrentAudioSeconds}
        onDismiss={() => {
          setActiveAudio(null);
          setCurrentAudioSeconds(-1);
        }}
      />

      <EvidenceLightboxDialog
        evidence={lightboxEvidence}
        onClose={() => setLightboxEvidence(null)}
      />

      <DetectiveNotebookDrawer
        sessionId={terminalState.session_id}
        isOpen={isNotebookOpen}
        presentation={presentation}
        notes={notes}
        onNotesChange={setNotes}
        onClose={() => setIsNotebookOpen(false)}
      />

      <HowToPlayDialog
        isOpen={isManualOpen}
        presentation={presentation}
        onClose={() => setIsManualOpen(false)}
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
