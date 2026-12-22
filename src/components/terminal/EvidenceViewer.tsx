'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Film,
  Headphones,
  MapPin,
  Maximize2,
  Sparkles,
  Star,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { EvidenceDTO, EvidenceMark } from '@/lib/contracts/terminal-dto.schema';
import type { CasePresentation } from '@/lib/presentation/era-presets';
import { InteractiveEvidenceRenderer } from '@/components/terminal/InteractiveEvidenceRenderer';
import { TestimonyReenactmentViewer } from '@/components/terminal/TestimonyReenactmentViewer';
import { TimedMediaTranscript } from '@/components/terminal/TimedMediaTranscript';

interface EvidenceViewerProps {
  evidence: EvidenceDTO;
  presentation: CasePresentation;
  currentMark: EvidenceMark | null;
  isCurrentAudio: boolean;
  currentAudioSeconds?: number;
  isInLightbox?: boolean;
  onMarkChange: (evidenceId: string, nextMark: EvidenceMark | null) => void;
  onPlayAudio: (evidence: EvidenceDTO, seekSeconds?: number) => void;
  onOpenLightbox: (evidence: EvidenceDTO) => void;
  onAppendNote: (snippet: string) => void;
}

const VIDEO_SPEEDS = [1, 1.25, 1.5] as const;

export function EvidenceViewer({
  evidence,
  presentation,
  currentMark,
  isCurrentAudio,
  currentAudioSeconds = -1,
  isInLightbox = false,
  onMarkChange,
  onPlayAudio,
  onOpenLightbox,
  onAppendNote,
}: EvidenceViewerProps) {
  const [zoomed, setZoomed] = useState(false);
  const [showOriginalSource, setShowOriginalSource] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoTime, setVideoTime] = useState(0);
  const [videoSpeedIdx, setVideoSpeedIdx] = useState(0);

  useEffect(() => {
    setZoomed(false);
    setShowOriginalSource(false);
    setVideoTime(0);
    setVideoSpeedIdx(0);
  }, [evidence.id]);

  const hasInteractiveView = Boolean(evidence.interactive_view);
  const isShowingInteractive = hasInteractiveView && !showOriginalSource;

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = VIDEO_SPEEDS[videoSpeedIdx] ?? 1;
  }, [videoSpeedIdx]);

  function toggleMark(target: EvidenceMark) {
    onMarkChange(evidence.id, currentMark === target ? null : target);
  }

  function seekVideo(seconds: number) {
    const v = videoRef.current;
    setVideoTime(seconds);
    if (!v) return;
    v.currentTime = seconds;
    void v.play().catch(() => {});
  }

  const videoSpeed = VIDEO_SPEEDS[videoSpeedIdx] ?? 1;

  return (
    <article
      aria-labelledby="evidence-viewer-title"
      className="era-panel flex flex-col gap-5 rounded-2xl border p-5 sm:p-6"
    >
      <header className="space-y-4 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block rounded border border-amber-500/40 bg-[var(--accent-amber-soft)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--accent-amber)]">
                {evidence.code}
              </span>
              {evidence.in_world_date && (
                <span className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-0.5 font-mono text-xs text-[var(--text-secondary)]">
                  <Clock className="h-3 w-3 text-[var(--accent-amber)]" aria-hidden="true" />
                  {evidence.in_world_date}
                </span>
              )}
              {evidence.origin_label && (
                <span className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-0.5 text-xs text-[var(--text-muted)]">
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  {evidence.origin_label}
                </span>
              )}
            </div>

            <h2
              id="evidence-viewer-title"
              className="text-2xl font-bold text-[var(--text-primary)]"
            >
              {evidence.title}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">{evidence.summary}</p>
          </div>

          {(evidence.type === 'document' || evidence.type === 'record' || hasInteractiveView) && (
            <div className="flex flex-wrap items-center gap-2">
              {hasInteractiveView && (
                <button
                  type="button"
                  onClick={() => setShowOriginalSource((prev) => !prev)}
                  className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                    showOriginalSource
                      ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
                      : 'border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]'
                  }`}
                >
                  {showOriginalSource ? (
                    <>
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      Modo Interativo
                    </>
                  ) : (
                    <>
                      <FileText className="h-4 w-4" aria-hidden="true" />
                      {evidence.type === 'photo' ? 'Ver Imagem Limpa' : 'Ver PDF Original'}
                    </>
                  )}
                </button>
              )}

              {(evidence.type === 'document' || evidence.type === 'record') && (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenLightbox(evidence)}
                    className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-amber-500/45 bg-[var(--accent-amber-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-amber)] transition hover:brightness-110"
                  >
                    <Maximize2 className="h-4 w-4" aria-hidden="true" />
                    Tela cheia
                  </button>
                  <a
                    href={evidence.signed_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    Nova aba
                  </a>
                </>
              )}
            </div>
          )}
        </div>

        {/* Barra de Triagem Forense em 1 clique */}
        <div
          role="group"
          aria-label="Triagem forense desta evidência"
          className="flex flex-wrap items-center gap-2 pt-1"
        >
          <span className="font-mono text-[0.7rem] tracking-wider text-[var(--text-muted)] uppercase">
            Triagem:
          </span>

          <button
            type="button"
            onClick={() => toggleMark('reviewed')}
            aria-pressed={currentMark === 'reviewed'}
            title={
              currentMark === 'reviewed'
                ? 'Marcada automaticamente ao abrir. Clique para voltar a Pendente.'
                : 'Marcar como lida / analisada'
            }
            className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              currentMark === 'reviewed'
                ? 'border-[var(--accent-amber)]/65 bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
                : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-amber)]" aria-hidden="true" />
            Lida
          </button>

          <button
            type="button"
            onClick={() => toggleMark('starred')}
            aria-pressed={currentMark === 'starred'}
            className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              currentMark === 'starred'
                ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
                : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
            }`}
          >
            <Star className="h-3.5 w-3.5 text-[var(--accent-amber)]" aria-hidden="true" />
            Pista-Chave ★
          </button>

          <button
            type="button"
            onClick={() => toggleMark('ruled_out')}
            aria-pressed={currentMark === 'ruled_out'}
            className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              currentMark === 'ruled_out'
                ? 'border-slate-400/60 bg-slate-800/70 text-slate-200'
                : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
            }`}
          >
            <Ban className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            Descartada
          </button>
        </div>
      </header>

      {isShowingInteractive && evidence.interactive_view ? (
        <InteractiveEvidenceRenderer
          evidence={evidence}
          view={evidence.interactive_view}
          presentation={presentation}
          onAppendNote={onAppendNote}
          onOpenLightbox={onOpenLightbox}
        />
      ) : (
        <>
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
              className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-amber)]"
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
              className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-amber-500/45 bg-[var(--accent-amber-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-amber)] transition hover:brightness-110"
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
        </>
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
            <TimedMediaTranscript
              heading={presentation.audio_transcript_heading}
              transcript={evidence.transcript}
              currentSeconds={isCurrentAudio ? currentAudioSeconds : -1}
              onSeekToSeconds={(seconds) => onPlayAudio(evidence, seconds)}
            />
          )}
        </div>
      )}

      {/* Gravação em Vídeo (Exclusiva da Era Contemporânea Anos 90–2000) */}
      {evidence.type === 'video' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-500/35 bg-sky-950/30 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <Film className="h-5 w-5 shrink-0 text-sky-300" aria-hidden="true" />
              <div>
                <p className="font-mono text-xs font-bold tracking-wider text-sky-300 uppercase">
                  {presentation.video_badge_label}
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {evidence.duration_seconds
                    ? `Duração da fita: ${evidence.duration_seconds}s`
                    : 'Registro magnético recuperado da perícia'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setVideoSpeedIdx((prev) => (prev + 1) % VIDEO_SPEEDS.length)}
              className="min-h-9 cursor-pointer rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 font-mono text-xs font-semibold text-[var(--text-primary)] hover:border-sky-400"
            >
              Velocidade: {videoSpeed}x
            </button>
          </div>

          <div className="overflow-hidden rounded-xl border-2 border-[var(--border-strong)] bg-black shadow-2xl">
            <video
              ref={videoRef}
              controls
              playsInline
              preload="metadata"
              width={1280}
              height={720}
              poster={evidence.poster_signed_url ?? undefined}
              src={evidence.signed_url}
              onTimeUpdate={(e) => setVideoTime(e.currentTarget.currentTime)}
              className="aspect-video max-h-[62dvh] w-full bg-black object-contain"
            >
              Seu navegador não suporta reprodução de vídeo nativo.
            </video>
          </div>

          {evidence.transcript && (
            <TimedMediaTranscript
              heading="Registro de Áudio / Legenda da Gravação"
              transcript={evidence.transcript}
              currentSeconds={videoTime}
              onSeekToSeconds={seekVideo}
            />
          )}
        </div>
      )}

      {/* Depoimento Falado com Reconstituição Visual Ilustrada (Antiguidade & Idade Média) */}
      {evidence.type === 'testimony' && (
        <TestimonyReenactmentViewer evidence={evidence} presentation={presentation} />
      )}
    </article>
  );
}
