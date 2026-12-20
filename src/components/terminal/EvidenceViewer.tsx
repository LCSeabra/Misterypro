'use client';

import { useState } from 'react';
import { ExternalLink, Headphones, ZoomIn, ZoomOut } from 'lucide-react';
import type { EvidenceDTO } from '@/lib/contracts/terminal-dto.schema';
import type { CasePresentation } from '@/lib/presentation/era-presets';

interface EvidenceViewerProps {
  evidence: EvidenceDTO;
  presentation: CasePresentation;
  isCurrentAudio: boolean;
  onPlayAudio: (evidence: EvidenceDTO) => void;
}

export function EvidenceViewer({
  evidence,
  presentation,
  isCurrentAudio,
  onPlayAudio,
}: EvidenceViewerProps) {
  const [zoomed, setZoomed] = useState(false);

  return (
    <article
      aria-labelledby="evidence-viewer-title"
      className="flex flex-col gap-5 rounded-xl border border-[#2a3045] bg-[#11131c] p-5 sm:p-6"
    >
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#2a3045] pb-4">
        <div>
          <span className="inline-block rounded border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-amber-300">
            {evidence.code}
          </span>
          <h2 id="evidence-viewer-title" className="mt-2 text-2xl font-bold text-slate-100">
            {evidence.title}
          </h2>
          <p className="mt-1.5 text-sm text-slate-300">{evidence.summary}</p>
        </div>

        {(evidence.type === 'document' || evidence.type === 'record') && (
          <a
            href={evidence.signed_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#3a425e] bg-[#191d2b] px-4 py-2 text-sm font-medium text-slate-100 hover:border-amber-500/60 hover:text-amber-300"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            Abrir em nova aba
          </a>
        )}
      </header>

      {(evidence.type === 'document' || evidence.type === 'record') && (
        <div className="overflow-hidden rounded-lg border border-[#2a3045] bg-[#0b0d14]">
          <iframe
            src={evidence.signed_url}
            title={`Documento ${evidence.code}: ${evidence.title}`}
            className="h-[62dvh] min-h-[420px] w-full bg-slate-950"
          />
        </div>
      )}

      {evidence.type === 'photo' && (
        <figure className="space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setZoomed((prev) => !prev)}
              aria-pressed={zoomed}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#3a425e] bg-[#191d2b] px-4 py-2 text-sm font-medium text-slate-100 hover:border-amber-500/60"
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
          </div>
          <div className="overflow-auto rounded-lg border border-[#2a3045] bg-[#07080d] p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={evidence.signed_url}
              alt={`${evidence.title} — ${evidence.summary}`}
              className={`mx-auto rounded transition-transform ${
                zoomed ? 'max-w-none scale-150 origin-top-left' : 'max-h-[60dvh] max-w-full object-contain'
              }`}
            />
          </div>
          <figcaption className="text-xs text-slate-400">
            {evidence.code} — {evidence.summary}
          </figcaption>
        </figure>
      )}

      {evidence.type === 'audio' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-500/35 bg-amber-500/10 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-300">
                <Headphones className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-amber-100">
                  {isCurrentAudio
                    ? 'Carregado no Player'
                    : presentation.audio_badge_label}
                </p>
                <p className="text-xs text-amber-200/80">
                  {evidence.duration_seconds
                    ? `Duração aproximada: ${evidence.duration_seconds}s`
                    : 'Áudio tratado para escuta em sala ou fones'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onPlayAudio(evidence)}
              className="min-h-12 cursor-pointer rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
            >
              {isCurrentAudio ? 'Reproduzir novamente' : 'Ouvir no Player'}
            </button>
          </div>

          {evidence.transcript && (
            <section
              aria-labelledby="audio-transcript-heading"
              className="rounded-xl border border-[#2a3045] bg-[#0b0d14] p-5"
            >
              <h3
                id="audio-transcript-heading"
                className="text-xs font-semibold tracking-[0.2em] text-amber-400 uppercase"
              >
                {presentation.audio_transcript_heading}
              </h3>
              <p className="mt-3 whitespace-pre-wrap font-mono text-sm leading-relaxed text-slate-200">
                {evidence.transcript}
              </p>
            </section>
          )}
        </div>
      )}
    </article>
  );
}
