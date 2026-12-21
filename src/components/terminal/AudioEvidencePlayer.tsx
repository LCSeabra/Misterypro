'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { FileText, Pause, Play, RotateCcw, RotateCw, X } from 'lucide-react';
import type { EvidenceDTO } from '@/lib/contracts/terminal-dto.schema';

interface AudioEvidencePlayerProps {
  evidence: EvidenceDTO | null;
  onDismiss: () => void;
}

const SPEED_OPTIONS = [1, 1.25, 1.5] as const;

export function AudioEvidencePlayer({ evidence, onDismiss }: AudioEvidencePlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const transcriptId = useId();

  const [isPlaying, setIsPlaying] = useState(false);
  const [speedIndex, setSpeedIndex] = useState(0);
  const [showTranscript, setShowTranscript] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !evidence) return;
    audio.playbackRate = SPEED_OPTIONS[speedIndex] ?? 1;
  }, [speedIndex, evidence]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !evidence) return;
    setIsPlaying(false);
    audio.load();
    audio
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => {
        // Navegador pode exigir clique explícito caso autoplay seja bloqueado
        setIsPlaying(false);
      });
  }, [evidence]);

  if (!evidence) {
    return null;
  }

  function togglePlay() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }

  function seekBy(seconds: number) {
    const audio = audioRef.current;
    if (!audio) return;
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    audio.currentTime = Math.min(Math.max(0, audio.currentTime + seconds), duration || 9999);
  }

  const currentSpeed = SPEED_OPTIONS[speedIndex] ?? 1;

  return (
    <footer
      aria-label="Player de áudio de evidência"
      className="sticky bottom-0 z-30 border-t border-[var(--accent-amber)]/45 bg-[var(--surface-header)]/95 backdrop-blur"
    >
      {showTranscript && evidence.transcript && (
        <div
          id={transcriptId}
          className="mx-auto max-h-56 max-w-7xl overflow-y-auto border-b border-[var(--border-subtle)] bg-[var(--surface-panel)] px-6 py-4"
        >
          <p className="text-xs font-semibold tracking-wider text-amber-400 uppercase">
            Transcrição — {evidence.code}: {evidence.title}
          </p>
          <p className="mt-2 whitespace-pre-wrap font-mono text-sm leading-relaxed text-slate-100">
            {evidence.transcript}
          </p>
        </div>
      )}

      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs text-amber-400">{evidence.code}</p>
          <p className="truncate text-sm font-semibold text-slate-100">{evidence.title}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => seekBy(-10)}
            aria-label="Voltar 10 segundos"
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg border border-[#3a425e] bg-[#171b28] px-2.5 text-xs font-semibold text-slate-200 hover:border-amber-500/60"
          >
            <RotateCcw className="mr-1 h-4 w-4" aria-hidden="true" />
            10s
          </button>

          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pausar áudio' : 'Reproduzir áudio'}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400"
          >
            {isPlaying ? (
              <>
                <Pause className="h-4 w-4" aria-hidden="true" />
                Pausar
              </>
            ) : (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                Ouvir
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => seekBy(10)}
            aria-label="Avançar 10 segundos"
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg border border-[#3a425e] bg-[#171b28] px-2.5 text-xs font-semibold text-slate-200 hover:border-amber-500/60"
          >
            10s
            <RotateCw className="ml-1 h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setSpeedIndex((prev) => (prev + 1) % SPEED_OPTIONS.length)}
            aria-label={`Velocidade de reprodução ${currentSpeed}x`}
            className="min-h-11 min-w-14 cursor-pointer rounded-lg border border-[#3a425e] bg-[#171b28] px-3 font-mono text-xs font-semibold text-slate-200 hover:border-amber-500/60"
          >
            {currentSpeed}x
          </button>

          {evidence.transcript && (
            <button
              type="button"
              onClick={() => setShowTranscript((prev) => !prev)}
              aria-expanded={showTranscript}
              aria-controls={transcriptId}
              className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${
                showTranscript
                  ? 'border-amber-500 bg-amber-500/20 text-amber-200'
                  : 'border-[#3a425e] bg-[#171b28] text-slate-200 hover:border-amber-500/60'
              }`}
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              Transcrição
            </button>
          )}

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Fechar player de áudio"
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-[#191d2b] hover:text-slate-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <audio
          ref={audioRef}
          controls
          src={evidence.signed_url}
          aria-details={evidence.transcript ? transcriptId : undefined}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
          className="h-10 w-full max-w-md"
        >
          Seu navegador não suporta reprodução de áudio nativo.
        </audio>
      </div>
    </footer>
  );
}
