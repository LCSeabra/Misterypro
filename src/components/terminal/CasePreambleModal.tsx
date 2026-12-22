'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, FileText, Play, X } from 'lucide-react';
import type { PreambleDTO } from '@/lib/contracts/terminal-dto.schema';
import type { CasePresentation } from '@/lib/presentation/era-presets';
import { EraNavGlyph } from '@/components/terminal/EraGlyphs';
import { useNativeModalDialog } from '@/components/terminal/useDialogControl';

interface CasePreambleModalProps {
  isOpen: boolean;
  caseCode: string;
  caseTitle: string;
  preamble: PreambleDTO;
  presentation: CasePresentation;
  onComplete: () => void;
}

export function CasePreambleModal({
  isOpen,
  caseCode,
  caseTitle,
  preamble,
  presentation,
  onComplete,
}: CasePreambleModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const titleId = useId();

  const [hasStartedVideo, setHasStartedVideo] = useState(false);
  const [hasFinishedVideo, setHasFinishedVideo] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);

  const handleClose = () => {
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }
    onComplete();
  };

  useNativeModalDialog(dialogRef, isOpen, handleClose);

  useEffect(() => {
    if (!isOpen) {
      setHasStartedVideo(false);
    }
  }, [isOpen]);

  function startVideoPlayback() {
    const vid = videoRef.current;
    if (!vid) return;
    setHasStartedVideo(true);
    vid.currentTime = 0;
    vid.play().catch(() => {
      // Caso o navegador bloqueie, o usuário pode apertar o botão play nativo
    });
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="dialog-wide"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="manuscript-frame flex max-h-[90dvh] flex-col bg-[var(--surface-panel)] text-[var(--text-primary)]">
        <header className="flex items-start justify-between gap-4 border-b border-[var(--border-strong)] bg-[var(--surface-header)] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]">
              <EraNavGlyph era={presentation.era} kind="preamble" className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono text-xs font-semibold tracking-[0.22em] text-[var(--accent-amber)] uppercase">
                {caseCode} • {preamble.eyebrow}
              </p>
              <h1 id={titleId} className="text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
                {preamble.title}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Fechar prólogo e ir para a Tábua de Indícios"
            className="flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
          {preamble.video_signed_url && (
            <div className="relative overflow-hidden rounded-xl border-2 border-[var(--border-strong)] bg-black shadow-2xl">
              <video
                ref={videoRef}
                controls
                playsInline
                preload="metadata"
                poster={preamble.poster_signed_url ?? undefined}
                src={preamble.video_signed_url}
                width={1280}
                height={720}
                onPlay={() => setHasStartedVideo(true)}
                onEnded={() => setHasFinishedVideo(true)}
                className="aspect-video w-full bg-black object-contain"
              >
                Seu navegador não suporta reprodução de vídeo nativo.
              </video>

              {!hasStartedVideo && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-t from-black/85 via-black/45 to-black/35 p-6 text-center">
                  <button
                    type="button"
                    onClick={startVideoPlayback}
                    className="pointer-events-auto inline-flex min-h-14 cursor-pointer items-center gap-3 rounded-full border-2 border-[var(--accent-amber)] bg-black/80 px-7 py-3 text-sm font-bold tracking-wide text-[var(--accent-amber)] shadow-2xl transition hover:bg-[var(--accent-amber)] hover:text-slate-950"
                  >
                    <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                    <span>
                      Assistir ao Prólogo ({preamble.duration_seconds ?? 60}s) — {caseTitle}
                    </span>
                  </button>
                  <p className="mt-3 max-w-md text-xs text-stone-200/90">
                    Recomendamos ativar o som para ouvir a convocação oficial antes de abrir a{' '}
                    {presentation.board_tab_label}.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Carta de Nomeação / Mandado */}
          <article className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface-inset)] p-5 shadow-inner">
            <p className="font-mono text-[0.7rem] font-semibold tracking-[0.2em] text-[var(--accent-amber)] uppercase">
              Mandado Oficial de Inquirição
            </p>
            <div className="mt-2.5 space-y-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
              {preamble.commission_text.split('\n\n').map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </article>

          {preamble.transcript && (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)]">
              <button
                type="button"
                onClick={() => setShowTranscript((prev) => !prev)}
                aria-expanded={showTranscript}
                className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-amber)]"
              >
                <span className="inline-flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[var(--accent-amber)]" aria-hidden="true" />
                  Transcrição completa da narração do Prólogo
                </span>
                <span className="font-mono text-[0.7rem] text-[var(--text-muted)]">
                  {showTranscript ? 'Ocultar' : 'Ler texto'}
                </span>
              </button>
              {showTranscript && (
                <div className="border-t border-[var(--border-subtle)] px-4 py-3 text-xs leading-relaxed whitespace-pre-line text-[var(--text-secondary)]">
                  {preamble.transcript}
                </div>
              )}
            </div>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-strong)] bg-[var(--surface-header)] px-6 py-4">
          <p className="text-xs text-[var(--text-muted)]">
            {hasFinishedVideo
              ? 'Prólogo concluído. A mesa de inquirição aguarda seu exame.'
              : 'Você poderá rever este prólogo a qualquer momento pelo botão no topo.'}
          </p>

          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-amber)] px-6 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-110"
          >
            <span>Abrir {presentation.board_tab_label}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </footer>
      </div>
    </dialog>
  );
}
