export interface TranscriptSegment {
  id: string;
  seconds: number | null;
  timestampLabel: string | null;
  text: string;
}

const LINE_TIMESTAMP_REGEX = /^\s*\[(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\]\s*(.*)$/;

export function formatDurationClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Converte um texto de transcrição com linhas opcionais no formato `[MM:SS] Texto...`
 * ou `[HH:MM:SS] Texto...` em segmentos interativos para salto forense em áudio/vídeo/depoimento.
 */
export function parseTimedTranscript(transcript: string | null | undefined): TranscriptSegment[] {
  if (!transcript || !transcript.trim()) {
    return [];
  }

  const lines = transcript.split(/\r?\n/);
  const segments: TranscriptSegment[] = [];

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    const match = LINE_TIMESTAMP_REGEX.exec(trimmed);
    if (!match) {
      segments.push({
        id: `seg-${index}`,
        seconds: null,
        timestampLabel: null,
        text: trimmed,
      });
      return;
    }

    const hours = match[1] ? Number(match[1]) : 0;
    const minutes = Number(match[2] ?? 0);
    const seconds = Number(match[3] ?? 0);
    const totalSeconds = hours * 3600 + minutes * 60 + seconds;
    const bodyText = (match[4] ?? '').trim();

    segments.push({
      id: `seg-${index}-${totalSeconds}`,
      seconds: totalSeconds,
      timestampLabel: formatDurationClock(totalSeconds),
      text: bodyText || '...',
    });
  });

  return segments;
}

/**
 * Retorna o índice do segmento de transcrição ativo dado `currentSeconds`.
 */
export function findActiveTranscriptSegmentIndex(
  segments: readonly TranscriptSegment[],
  currentSeconds: number,
): number {
  let activeIdx = -1;
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (seg && seg.seconds !== null && seg.seconds <= currentSeconds + 0.25) {
      activeIdx = i;
    }
  }
  return activeIdx;
}

/**
 * Retorna o índice da cena ilustrada ativa em um Depoimento Reconstituído (`testimony`)
 * conforme o segundo atual da narração.
 */
export function findActiveTestimonySceneIndex<T extends { start_seconds: number }>(
  scenes: readonly T[],
  currentSeconds: number,
): number {
  if (scenes.length === 0) {
    return -1;
  }

  let bestIndex = 0;
  let bestStart = -1;
  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    if (scene && scene.start_seconds <= currentSeconds + 0.2 && scene.start_seconds >= bestStart) {
      bestStart = scene.start_seconds;
      bestIndex = i;
    }
  }
  return bestIndex;
}
