'use client';

import { Play } from 'lucide-react';
import {
  findActiveTranscriptSegmentIndex,
  parseTimedTranscript,
} from '@/lib/presentation/transcript-timestamps';

interface TimedMediaTranscriptProps {
  heading: string;
  transcript: string;
  currentSeconds?: number;
  onSeekToSeconds?: (seconds: number) => void;
}

export function TimedMediaTranscript({
  heading,
  transcript,
  currentSeconds = -1,
  onSeekToSeconds,
}: TimedMediaTranscriptProps) {
  const segments = parseTimedTranscript(transcript);
  const activeIdx =
    currentSeconds >= 0 ? findActiveTranscriptSegmentIndex(segments, currentSeconds) : -1;
  const hasClickableTimestamps = Boolean(
    onSeekToSeconds && segments.some((s) => s.seconds !== null),
  );

  return (
    <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-mono text-xs font-semibold tracking-[0.2em] text-[var(--accent-amber)] uppercase">
          {heading}
        </h3>
        {hasClickableTimestamps && (
          <span className="font-mono text-[0.7rem] text-[var(--text-muted)]">
            Clique em um horário [MM:SS] para saltar ao trecho exato
          </span>
        )}
      </div>

      <div className="mt-3.5 space-y-2">
        {segments.map((seg, idx) => {
          const isActive = idx === activeIdx;
          return (
            <div
              key={seg.id}
              className={`flex items-start gap-3 rounded-lg px-2.5 py-1.5 font-mono text-sm leading-relaxed transition ${
                isActive
                  ? 'border border-amber-500/40 bg-[var(--accent-amber-soft)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {seg.seconds !== null && seg.timestampLabel ? (
                onSeekToSeconds ? (
                  <button
                    type="button"
                    onClick={() => onSeekToSeconds(seg.seconds!)}
                    aria-label={`Saltar para ${seg.timestampLabel}`}
                    className="inline-flex min-h-7 shrink-0 cursor-pointer items-center gap-1 rounded border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--accent-amber)] transition hover:border-[var(--accent-amber)] hover:brightness-110"
                  >
                    <Play className="h-2.5 w-2.5" aria-hidden="true" />
                    {seg.timestampLabel}
                  </button>
                ) : (
                  <span className="inline-block shrink-0 rounded bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--accent-amber)]">
                    {seg.timestampLabel}
                  </span>
                )
              ) : null}
              <p className="min-w-0 flex-1 whitespace-pre-wrap">{seg.text}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
