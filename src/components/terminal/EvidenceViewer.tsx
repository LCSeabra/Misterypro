'use client';

import { useState } from 'react';
import { ExternalLink, Headphones, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import type { EvidenceDTO } from '@/lib/contracts/terminal-dto.schema';
import type { CasePresentation } from '@/lib/presentation/era-presets';

interface EvidenceViewerProps {
  evidence: EvidenceDTO;
  presentation: CasePresentation;
  isCurrentAudio: boolean;
  isInLightbox?: boolean;
  onPlayAudio: (evidence: EvidenceDTO) => void;
  onOpenLightbox: (evidence: EvidenceDTO) => void;
}

export function EvidenceViewer({
  evidence,
  presentation,
  isCurrentAudio,
  isInLightbox = false,
  onPlayAudio,
  onOpenLightbox,
}: EvidenceViewerProps) {
  const [zoomed, setZoomed] = useState(false);

  return (
    <article
      aria-labelledby="evidence-viewer-title"
      className="era-panel flex flex-col gap-5 rounded-2xl border p-5 sm:p-6"
    >
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <span className="inline-block rounded border border-amber-500/40 bg-[var(--accent-amber-soft)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--accent-amber)]">
            {evidence.code}
          </span>
          <h2
            id="evidence-viewer-title"
            className="mt-2 text-2xl font-bold text-[var(--text-primary)]"
          >
            {evidence.title}
          </h2>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{evidence.summary}</p>
        </div>

        {(evidence.type === 'document' || evidence.type === 'record') && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenLightbox(evidence)}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-amber-500/45 bg-[var(--accent-amber-soft)] px-4 py-2 text-sm font-semibold text-[var(--accent-amber)] transition hover:brightness-110"
            >
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
              Tela cheia
            </button>
            <a
              href={evidence.signed_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Abrir em nova aba
            </a>
          </div>
        )}
      </header>

      {(evidence.type === 'document' || evidence.type === 'record') && (
        <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)]">
          {isInLightbox ? (
            <div className="flex h-[62dvh] min-h-[420px] items-center justify-center p-6 text-center text-sm text-[var(--text-muted)]">
              Documento em exibição na janela ampliada...
            </div>
          ) : (
            <iframe
              src={evidence.signed_url}
              title={`Documento ${evidence.code}: ${evidence.title}`}
              className="h-[62dvh] min-h-[420px] w-full bg-slate-950"
            />
          )}
        </div>
      )}

      {evidence.type === 'photo' && (
        <figure className="space-y-3">
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setZoomed((prev) => !prev)}
              aria-pressed={zoomed}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--accent-amber)]"
            >
              {zoomed ? (
                <>
                  <ZoomOut className="h-4 w-4" aria-hidden="true" />
                  Reduzir zoom
                </>
              ) : (
                <>
                  <ZoomIn className="h-4 w-4" aria-hidden="true" />
                  Ampliar imagem
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onOpenLightbox(evidence)}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-amber-500/45 bg-[var(--accent-amber-soft)] px-4 py-2 text-sm font-semibold text-[var(--accent-amber)] transition hover:brightness-110"
            >
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
              Inspecionar (Lightbox)
            </button>
          </div>
          <div className="overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[#06070b] p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={evidence.signed_url}
              alt={`${evidence.title} — ${evidence.summary}`}
              onClick={() => onOpenLightbox(evidence)}
              className={`mx-auto cursor-zoom-in rounded transition-transform ${
                zoomed
                  ? 'max-w-none scale-150 origin-top-left'
                  : 'max-h-[60dvh] max-w-full object-contain'
              }`}
            />
          </div>
          <figcaption className="text-xs text-[var(--text-muted)]">
            {evidence.code} — {evidence.summary} (clique na imagem para abrir o Lightbox de precisão)
          </figcaption>
        </figure>
      )}

      {evidence.type === 'audio' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-500/35 bg-[var(--accent-amber-soft)] p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-[var(--accent-amber)]">
                <Headphones className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {isCurrentAudio ? 'Carregado no Player' : presentation.audio_badge_label}
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {evidence.duration_seconds
                    ? `Duração aproximada: ${evidence.duration_seconds}s`
                    : 'Áudio tratado para escuta em sala ou fones'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onPlayAudio(evidence)}
              className="min-h-12 cursor-pointer rounded-lg bg-[var(--accent-amber)] px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:brightness-110"
            >
              {isCurrentAudio ? 'Reproduzir novamente' : 'Ouvir no Player'}
            </button>
          </div>

          {evidence.transcript && (
            <section
              aria-labelledby="audio-transcript-heading"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-5"
            >
              <h3
                id="audio-transcript-heading"
                className="font-mono text-xs font-semibold tracking-[0.2em] text-[var(--accent-amber)] uppercase"
              >
                {presentation.audio_transcript_heading}
              </h3>
              <p className="mt-3 whitespace-pre-wrap font-mono text-sm leading-relaxed text-[var(--text-primary)]">
                {evidence.transcript}
              </p>
            </section>
          )}
        </div>
      )}
    </article>
  );
}
