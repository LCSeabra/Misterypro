'use client';

import { useEffect, useRef, useState } from 'react';
import { BookOpenCheck, Pause, Play } from 'lucide-react';
import type { EvidenceDTO } from '@/lib/contracts/terminal-dto.schema';
import type { CasePresentation } from '@/lib/presentation/era-presets';
import {
  findActiveTestimonySceneIndex,
  formatDurationClock,
} from '@/lib/presentation/transcript-timestamps';
import { TimedMediaTranscript } from '@/components/terminal/TimedMediaTranscript';

interface TestimonyReenactmentViewerProps {
  evidence: EvidenceDTO;
  presentation: CasePresentation;
}

const SPEED_OPTIONS = [1, 1.25, 1.5] as const;

export function TestimonyReenactmentViewer({
  evidence,
  presentation,
}: TestimonyReenactmentViewerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedIndex, setSpeedIndex] = useState(0);

  const scenes = evidence.testimony_scenes ?? [];
  const activeSceneIdx = findActiveTestimonySceneIndex(scenes, currentTime);
  const activeScene = scenes[activeSceneIdx] ?? scenes[0] ?? null;
  const currentSpeed = SPEED_OPTIONS[speedIndex] ?? 1;

  useEffect(() => {
    setCurrentTime(0);
    setIsPlaying(false);
  }, [evidence.id]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = currentSpeed;
  }, [currentSpeed]);

  function seekAndPlay(targetSeconds: number) {
    const audio = audioRef.current;
    setCurrentTime(targetSeconds);
    if (!audio) return;
    audio.currentTime = targetSeconds;
    audio
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false));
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

  return (
    <div className="space-y-5">
      {/* Selo histórico deixando claro que se trata de reconstituição do relato, não gravação */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-[var(--accent-amber-soft)] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <BookOpenCheck className="h-5 w-5 shrink-0 text-[var(--accent-amber)]" aria-hidden="true" />
          <div>
            <p className="text-xs font-bold tracking-wider text-[var(--accent-amber)] uppercase">
              {presentation.testimony_badge_label}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Ilustrações reconstituem o depoimento conforme a fala avança.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent-amber)] px-4 py-1.5 text-xs font-bold text-slate-950 hover:brightness-110"
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                Pausar relato
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Ouvir depoimento
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSpeedIndex((prev) => (prev + 1) % SPEED_OPTIONS.length)}
            className="min-h-10 cursor-pointer rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 font-mono text-xs font-semibold text-[var(--text-primary)]"
          >
            {currentSpeed}x
          </button>
        </div>
      </div>

      {/* Quadro ilustrado sincronizado com a fala */}
      {activeScene && (
        <figure className="overflow-hidden rounded-2xl border-2 border-[var(--border-strong)] bg-[#070606] shadow-2xl">
          <div className="relative aspect-video w-full overflow-hidden bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeScene.image_signed_url}
              alt={activeScene.caption}
              className="h-full w-full object-contain"
            />
            <span className="absolute top-3 left-3 rounded-md border border-amber-500/40 bg-black/75 px-2.5 py-1 font-mono text-xs font-semibold text-[var(--accent-amber)] backdrop-blur">
              Quadro {activeSceneIdx + 1} de {scenes.length} •{' '}
              {formatDurationClock(activeScene.start_seconds)}
            </span>
          </div>

          <figcaption className="border-t border-[var(--border-subtle)] bg-[var(--surface-inset)] px-5 py-3.5 text-sm italic text-[var(--text-primary)]">
            “{activeScene.caption}”
          </figcaption>
        </figure>
      )}

      {/* Seletor rápido de quadros da reconstituição */}
      {scenes.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Quadros do depoimento">
          {scenes.map((scene, idx) => {
            const selected = idx === activeSceneIdx;
            return (
              <button
                key={`${scene.start_seconds}-${idx}`}
                type="button"
                onClick={() => seekAndPlay(scene.start_seconds)}
                aria-pressed={selected}
                className={`min-h-9 cursor-pointer rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition ${
                  selected
                    ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                Quadro {idx + 1} ({formatDurationClock(scene.start_seconds)})
              </button>
            );
          })}
        </div>
      )}

      <audio
        ref={audioRef}
        controls
        preload="metadata"
        src={evidence.signed_url}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
        className="h-11 w-full"
      >
        Seu navegador não suporta reprodução de áudio nativo.
      </audio>

      {evidence.transcript && (
        <TimedMediaTranscript
          heading={presentation.audio_transcript_heading}
          transcript={evidence.transcript}
          currentSeconds={currentTime}
          onSeekToSeconds={seekAndPlay}
        />
      )}
    </div>
  );
}
