'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ExternalLink, Maximize2, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { EvidenceDTO } from '@/lib/contracts/terminal-dto.schema';
import { useNativeModalDialog } from '@/components/terminal/useDialogControl';

interface EvidenceLightboxDialogProps {
  evidence: EvidenceDTO | null;
  onClose: () => void;
}

const ZOOM_LEVELS = [100, 175, 250] as const;

export function EvidenceLightboxDialog({ evidence, onClose }: EvidenceLightboxDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [zoomPercent, setZoomPercent] = useState<number>(100);

  useNativeModalDialog(dialogRef, evidence !== null, onClose);

  useEffect(() => {
    if (evidence) {
      setZoomPercent(100);
    }
  }, [evidence]);

  function stepZoom(direction: 'in' | 'out') {
    const idx = ZOOM_LEVELS.indexOf(zoomPercent as (typeof ZOOM_LEVELS)[number]);
    const currentIdx = idx === -1 ? 0 : idx;
    const nextIdx =
      direction === 'in'
        ? Math.min(ZOOM_LEVELS.length - 1, currentIdx + 1)
        : Math.max(0, currentIdx - 1);
    setZoomPercent(ZOOM_LEVELS[nextIdx] ?? 100);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="dialog-lightbox"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {evidence && (
        <div className="flex max-h-[93dvh] flex-col bg-[var(--surface-panel)] text-[var(--text-primary)]">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--surface-header)] px-5 py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-500/40 bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]">
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="font-mono text-xs font-semibold text-[var(--accent-amber)]">
                  {evidence.code}
                </p>
                <h1 id={titleId} className="truncate text-base font-bold text-[var(--text-primary)]">
                  {evidence.title}
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {evidence.type === 'photo' && (
                <div
                  role="group"
                  aria-label="Controles de ampliação"
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-1"
                >
                  <button
                    type="button"
                    disabled={zoomPercent <= ZOOM_LEVELS[0]}
                    onClick={() => stepZoom('out')}
                    aria-label="Diminuir zoom"
                    className="inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ZoomOut className="h-4 w-4" aria-hidden="true" />
                  </button>

                  {ZOOM_LEVELS.map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setZoomPercent(level)}
                      aria-pressed={zoomPercent === level}
                      className={`min-h-9 cursor-pointer rounded-md px-2.5 font-mono text-xs font-semibold transition ${
                        zoomPercent === level
                          ? 'bg-[var(--accent-amber)] text-slate-950'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]'
                      }`}
                    >
                      {level}%
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={zoomPercent >= (ZOOM_LEVELS[ZOOM_LEVELS.length - 1] ?? 250)}
                    onClick={() => stepZoom('in')}
                    aria-label="Aumentar zoom"
                    className="inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ZoomIn className="h-4 w-4" aria-hidden="true" />
                  </button>

                  {zoomPercent !== 100 && (
                    <button
                      type="button"
                      onClick={() => setZoomPercent(100)}
                      aria-label="Ajustar à tela"
                      className="inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}

              <a
                href={evidence.signed_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Nova aba
              </a>

              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                aria-label="Fechar inspeção ampliada"
                className="flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </header>

          <div
            className={`min-h-0 flex-1 bg-[#05060a] p-4 sm:p-5 ${
              evidence.type === 'photo' ? 'overflow-auto' : 'overflow-hidden'
            }`}
          >
            {evidence.type === 'photo' ? (
              <div className="flex min-h-[65dvh] items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={evidence.signed_url}
                  alt={`${evidence.title} — ${evidence.summary}`}
                  style={
                    zoomPercent === 100
                      ? undefined
                      : { width: `${zoomPercent}%`, maxWidth: 'none' }
                  }
                  className={
                    zoomPercent === 100
                      ? 'max-h-[72dvh] max-w-full rounded-lg border border-white/10 object-contain'
                      : 'h-auto rounded-lg border border-white/10'
                  }
                />
              </div>
            ) : (
              <iframe
                src={evidence.signed_url}
                title={`Leitura ampliada de ${evidence.code}: ${evidence.title}`}
                className="h-[74dvh] min-h-[480px] w-full rounded-lg border border-[var(--border-subtle)] bg-slate-950"
              />
            )}
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--surface-header)] px-5 py-3 text-xs text-[var(--text-secondary)]">
            <p>{evidence.summary}</p>
            <span className="font-mono text-[var(--text-muted)]">ESC para fechar</span>
          </footer>
        </div>
      )}
    </dialog>
  );
}
