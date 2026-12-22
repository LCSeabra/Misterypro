'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Download,
  FileCheck2,
  Monitor,
  RotateCcw,
  Tv,
  Volume2,
  VolumeX,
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
import {
  readSfxMutedPreference,
  writeSfxMutedPreference,
} from '@/lib/presentation/seal-sfx';
import { DetectiveAvatar } from '@/components/agency/DetectiveAvatar';
import {
  AudioEvidencePlayer,
  type AudioSeekRequest,
} from '@/components/terminal/AudioEvidencePlayer';
import { CasePreambleModal } from '@/components/terminal/CasePreambleModal';
import { EraNavGlyph, EraSealGlyph } from '@/components/terminal/EraGlyphs';
import { EvidenceLightboxDialog } from '@/components/terminal/EvidenceLightboxDialog';
import { EvidenceViewer } from '@/components/terminal/EvidenceViewer';
import { FloatingDetectiveNotebook } from '@/components/terminal/FloatingDetectiveNotebook';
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
  // Abertura padrão na Tábua de Indícios & Vigílias / Quadro & Cronologia (logo após o Prólogo)
  const [activeView, setActiveView] = useState<'evidence' | 'suspects' | 'board'>('board');
  const [selectedEvidence, setSelectedEvidence] = useState<EvidenceDTO | null>(() =>
    findFirstEvidence(initialState),
  );
  const [activeAudio, setActiveAudio] = useState<EvidenceDTO | null>(null);
  const [audioSeekRequest, setAudioSeekRequest] = useState<AudioSeekRequest | null>(null);
  const [currentAudioSeconds, setCurrentAudioSeconds] = useState<number>(-1);
  const [lightboxEvidence, setLightboxEvidence] = useState<EvidenceDTO | null>(null);
  const [folderToUnlock, setFolderToUnlock] = useState<FolderDTO | null>(null);
  const [isPreambleOpen, setIsPreambleOpen] = useState(false);
  const [isHintsOpen, setIsHintsOpen] = useState(false);
  const [isNotebookOpen, setIsNotebookOpen] = useState(false);
  const [isManualOpen, setIsManualOpen] = useState(false);
  const [isVerdictOpen, setIsVerdictOpen] = useState(false);
  const [notes, setNotes] = useState<string>(initialState.investigator_notes);
  const [evidenceMarks, setEvidenceMarks] = useState<EvidenceMarksMap>(
    initialState.evidence_marks,
  );
  const evidenceMarksRef = useRef<EvidenceMarksMap>(initialState.evidence_marks);
  const [tvMode, setTvMode] = useState(false);
  const [sfxMuted, setSfxMuted] = useState(false);
  const [unlockedStamp, setUnlockedStamp] = useState<{ code: string; message: string } | null>(
    null,
  );

  useEffect(() => {
    evidenceMarksRef.current = evidenceMarks;
  }, [evidenceMarks]);

  useEffect(() => {
    setSfxMuted(readSfxMutedPreference());
  }, []);

  // Abre o Prólogo Cinematográfico automaticamente na 1ª visita a esta sessão (quando o caso possui preamble)
  useEffect(() => {
    if (!initialState.preamble || initialState.status !== 'active') return;
    try {
      const storageKey = `agencia_preamble_seen_${initialState.session_id}_${initialState.replay_count}`;
      const alreadySeen = window.localStorage.getItem(storageKey) === '1';
      if (!alreadySeen) {
        setIsPreambleOpen(true);
      }
    } catch {
      setIsPreambleOpen(true);
    }
  }, [initialState.preamble, initialState.replay_count, initialState.session_id, initialState.status]);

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

  function handlePreambleComplete() {
    setIsPreambleOpen(false);
    setActiveView('board');
    try {
      const storageKey = `agencia_preamble_seen_${terminalState.session_id}_${terminalState.replay_count}`;
      window.localStorage.setItem(storageKey, '1');
    } catch {
      // Ignore storage write restrictions
    }
  }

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

  function toggleSfxMuted() {
    setSfxMuted((prev) => {
      const next = !prev;
      writeSfxMutedPreference(next);
      return next;
    });
  }

  async function handleMarkChange(evidenceId: string, nextMark: EvidenceMark | null) {
    const previousMark = evidenceMarksRef.current[evidenceId];
    setEvidenceMarks((prev) => {
      const copy = { ...prev };
      if (nextMark === null) {
        delete copy[evidenceId];
      } else {
        copy[evidenceId] = nextMark;
      }
      evidenceMarksRef.current = copy;
      return copy;
    });

    try {
      const res = await fetch(`/api/sessions/${terminalState.session_id}/evidence-marks`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ evidence_id: evidenceId, mark: nextMark }),
      });
      if (!res.ok) {
        setEvidenceMarks((prev) => {
          const copy = { ...prev };
          if (previousMark === undefined) {
            delete copy[evidenceId];
          } else {
            copy[evidenceId] = previousMark;
          }
          evidenceMarksRef.current = copy;
          return copy;
        });
      }
    } catch {
      setEvidenceMarks((prev) => {
        const copy = { ...prev };
        if (previousMark === undefined) {
          delete copy[evidenceId];
        } else {
          copy[evidenceId] = previousMark;
        }
        evidenceMarksRef.current = copy;
        return copy;
      });
    }
  }

  function handleSelectEvidence(ev: EvidenceDTO) {
    setSelectedEvidence(ev);
    setActiveView('evidence');
    if (evidenceMarksRef.current[ev.id] === undefined) {
      void handleMarkChange(ev.id, 'reviewed');
    }
  }

  function handleAppendNote(snippet: string) {
    const clean = snippet.trim();
    if (!clean) return;
    setNotes((prev) => {
      const next = (prev.trim() ? `${prev.trimEnd()}\n• ${clean}` : `• ${clean}`).slice(0, 12000);
      void fetch(`/api/sessions/${terminalState.session_id}/notes`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: next }),
      }).catch(() => {});
      return next;
    });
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
    evidenceMarksRef.current = nextState.evidence_marks;
    setEvidenceMarks(nextState.evidence_marks);
    setUnlockedStamp({ code: openedCode, message });

    if (folderToUnlock) {
      const unlockedFolder = nextState.folders.find((f) => f.id === folderToUnlock.id);
      const firstNewEvidence = unlockedFolder?.evidences[0];
      if (firstNewEvidence) {
        handleSelectEvidence(firstNewEvidence);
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
  const hasPreamble = Boolean(terminalState.preamble);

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

            {hasPreamble && (
              <button
                type="button"
                onClick={() => setIsPreambleOpen(true)}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
              >
                <EraNavGlyph
                  era={presentation.era}
                  kind="preamble"
                  className="h-4 w-4 text-[var(--accent-amber)]"
                />
                <span>{presentation.preamble_button_label}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsManualOpen(true)}
              aria-label={presentation.manual_dialog_title}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
            >
              <EraNavGlyph
                era={presentation.era}
                kind="manual"
                className="h-4 w-4 text-[var(--accent-amber)]"
              />
              <span className="hidden sm:inline">{presentation.manual_button_label}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsNotebookOpen((prev) => !prev)}
              aria-pressed={isNotebookOpen}
              className={`relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                isNotebookOpen
                  ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
                  : 'border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]'
              }`}
            >
              <EraNavGlyph
                era={presentation.era}
                kind="diary"
                className="h-4 w-4 text-[var(--accent-amber)]"
              />
              <span>{presentation.notebook_button_label}</span>
              {hasNotes && (
                <span
                  aria-label="Possui anotações salvas"
                  className="h-2 w-2 rounded-full bg-[var(--accent-amber)]"
                />
              )}
            </button>

            <button
              type="button"
              onClick={toggleSfxMuted}
              aria-pressed={!sfxMuted}
              aria-label={sfxMuted ? 'Ativar efeitos sonoros' : 'Silenciar efeitos sonoros'}
              title={sfxMuted ? 'Efeitos sonoros silenciados (clique para ativar)' : 'Efeitos sonoros ativos (clique para silenciar)'}
              className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${
                sfxMuted
                  ? 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-muted)] hover:border-[var(--accent-amber)]'
                  : 'border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--accent-amber)] hover:border-[var(--accent-amber)]'
              }`}
            >
              {sfxMuted ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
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
                <Download className="h-4 w-4 text-[var(--accent-amber)]" aria-hidden="true" />
                {presentation.dossier_pdf_button_label}
              </a>
            )}

            {!isSessionFinished && (
              <button
                type="button"
                onClick={() => setIsHintsOpen(true)}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
              >
                <EraNavGlyph
                  era={presentation.era}
                  kind="hints"
                  className="h-4 w-4 text-[var(--accent-amber)]"
                />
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
                <EraNavGlyph era={presentation.era} kind="verdict" className="h-4 w-4" />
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
          className="border-b border-[var(--accent-amber)]/45 bg-[var(--accent-amber-soft)] px-6 py-3"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded border-2 border-[var(--accent-amber)]/75 bg-[var(--surface-header)] px-2.5 py-0.5 font-mono text-xs font-extrabold tracking-widest text-[var(--accent-amber)] uppercase">
                <EraSealGlyph era={presentation.era} unlocked={true} className="h-4 w-4" />
                SIGILO ROMPIDO • {unlockedStamp.code}
              </span>
              <p className="text-sm font-medium text-[var(--text-primary)]">
                {unlockedStamp.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setUnlockedStamp(null)}
              aria-label="Ocultar aviso de desbloqueio"
              className="cursor-pointer rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 py-6 pb-24 sm:px-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <FolderSidebar
          folders={terminalState.folders}
          evidenceMarks={evidenceMarks}
          presentation={presentation}
          activeView={activeView}
          selectedEvidenceId={selectedEvidence?.id ?? null}
          onSelectEvidence={handleSelectEvidence}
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
              hasPreamble={hasPreamble}
              onInspectEvidence={handleSelectEvidence}
              onSelectSuspects={() => setActiveView('suspects')}
              onRequestUnlockFolder={(folder) => setFolderToUnlock(folder)}
              onOpenPreamble={() => setIsPreambleOpen(true)}
            />
          ) : activeView === 'suspects' ? (
            <section
              aria-labelledby="suspects-heading"
              className="era-panel manuscript-frame space-y-6 rounded-2xl border p-5 sm:p-7"
            >
              <header className="border-b border-[var(--border-strong)]/80 pb-4">
                <p className="font-mono text-xs font-semibold tracking-[0.22em] text-[var(--accent-amber)] uppercase">
                  Dossiês Individuais • Confronto de Móveis e Álibis
                </p>
                <h2 id="suspects-heading" className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
                  {presentation.suspects_tab_label}
                </h2>
                <p className="mt-1 text-sm text-[var(--text-muted)]">{presentation.suspects_intro}</p>
              </header>

              <ul className="space-y-5">
                {terminalState.verdict_options.suspects.map((suspect) => (
                  <li
                    key={suspect.id}
                    className="riddle-parchment rounded-xl p-5"
                  >
                    <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={suspect.avatar_signed_url}
                        alt={`Retrato de ${suspect.name}`}
                        className="h-28 w-28 shrink-0 rounded-xl border-2 border-[var(--border-strong)] object-cover shadow-lg"
                      />
                      <div className="min-w-0 flex-1 space-y-3">
                        <div>
                          <h3 className="text-xl font-bold text-[var(--text-primary)]">
                            {suspect.name}
                          </h3>
                          <p className="font-mono text-xs font-semibold tracking-wider text-[var(--accent-amber)] uppercase">
                            {suspect.role}
                          </p>
                          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                            {suspect.short_bio}
                          </p>
                        </div>

                        {(suspect.relationship_to_victim ||
                          suspect.suspected_motive ||
                          suspect.declared_alibi ||
                          suspect.interrogation_notes) && (
                          <dl className="grid gap-3 border-t border-[var(--border-subtle)] pt-3.5 text-xs sm:grid-cols-2">
                            {suspect.relationship_to_victim && (
                              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3">
                                <dt className="font-mono text-[0.68rem] font-bold tracking-wider text-[var(--accent-amber)] uppercase">
                                  Vínculo &amp; Passado
                                </dt>
                                <dd className="mt-1 leading-relaxed text-[var(--text-secondary)]">
                                  {suspect.relationship_to_victim}
                                </dd>
                              </div>
                            )}

                            {suspect.suspected_motive && (
                              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3">
                                <dt className="font-mono text-[0.68rem] font-bold tracking-wider text-[#e08b8b] uppercase">
                                  Móvel Suspeito / Tensão
                                </dt>
                                <dd className="mt-1 leading-relaxed text-[var(--text-secondary)]">
                                  {suspect.suspected_motive}
                                </dd>
                              </div>
                            )}

                            {suspect.declared_alibi && (
                              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3">
                                <dt className="font-mono text-[0.68rem] font-bold tracking-wider text-[var(--accent-amber)] uppercase">
                                  Álibi Declarado
                                </dt>
                                <dd className="mt-1 leading-relaxed text-[var(--text-secondary)]">
                                  {suspect.declared_alibi}
                                </dd>
                              </div>
                            )}

                            {suspect.interrogation_notes && (
                              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3">
                                <dt className="font-mono text-[0.68rem] font-bold tracking-wider text-[var(--text-muted)] uppercase">
                                  {presentation.era === 'medieval'
                                    ? 'Observações da Visitadoria'
                                    : presentation.era === 'antiquity'
                                      ? 'Notas do Magistrado'
                                      : 'Observações da Delegacia'}
                                </dt>
                                <dd className="mt-1 leading-relaxed text-[var(--text-secondary)]">
                                  {suspect.interrogation_notes}
                                </dd>
                              </div>
                            )}
                          </dl>
                        )}
                      </div>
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
              onAppendNote={handleAppendNote}
            />
          ) : (
            <div className="era-panel rounded-2xl border p-8 text-center text-[var(--text-muted)]">
              Selecione um registro na barra lateral para iniciar a análise.
            </div>
          )}
        </main>
      </div>

      {/* Diário Flutuante Sempre à Disposição (não-bloqueante!) */}
      <FloatingDetectiveNotebook
        sessionId={terminalState.session_id}
        isOpen={isNotebookOpen}
        hasBottomAudioBar={activeAudio !== null}
        presentation={presentation}
        notes={notes}
        onNotesChange={setNotes}
        onToggleOpen={() => setIsNotebookOpen((prev) => !prev)}
      />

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

      {terminalState.preamble && (
        <CasePreambleModal
          isOpen={isPreambleOpen}
          caseCode={terminalState.case_code}
          caseTitle={terminalState.case_title}
          preamble={terminalState.preamble}
          presentation={presentation}
          onComplete={handlePreambleComplete}
        />
      )}

      <HowToPlayDialog
        isOpen={isManualOpen}
        presentation={presentation}
        onClose={() => setIsManualOpen(false)}
      />

      <UnlockFolderDialog
        sessionId={terminalState.session_id}
        folder={folderToUnlock}
        presentation={presentation}
        sfxMuted={sfxMuted}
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
