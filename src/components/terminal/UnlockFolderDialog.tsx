'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, X } from 'lucide-react';
import type {
  FolderDTO,
  TerminalStateDTO,
  UnlockFolderResponse,
} from '@/lib/contracts/terminal-dto.schema';
import type { CasePresentation } from '@/lib/presentation/era-presets';
import { playSealBreakSfx, playSealRejectSfx } from '@/lib/presentation/seal-sfx';
import { EraSealGlyph } from '@/components/terminal/EraGlyphs';
import { useNativeModalDialog } from '@/components/terminal/useDialogControl';

interface UnlockFolderDialogProps {
  sessionId: string;
  folder: FolderDTO | null;
  presentation: CasePresentation;
  sfxMuted: boolean;
  onClose: () => void;
  onUnlocked: (nextState: TerminalStateDTO, successMessage: string) => void;
}

interface PendingBreakPayload {
  nextState: TerminalStateDTO;
  message: string;
  folderCode: string;
  folderTitle: string;
  newEvidenceCount: number;
}

function BreakingSealArt({ era }: { era: CasePresentation['era'] }) {
  const fillPrimary = era === 'medieval' ? '#8f1e1a' : era === 'antiquity' ? '#8a4b2a' : '#b45309';
  const fillDark = era === 'medieval' ? '#4f0c09' : era === 'antiquity' ? '#4a2512' : '#78350f';

  return (
    <div
      className="relative mx-auto flex h-32 w-40 items-center justify-center"
      aria-hidden="true"
    >
      {/* Halo dourado expansivo */}
      <span
        className="animate-seal-halo pointer-events-none absolute h-24 w-24 rounded-full border-2 border-[var(--accent-amber)] bg-[var(--accent-amber)]/20"
      />

      {/* Fenda luminosa vertical */}
      <span className="animate-seal-crack pointer-events-none absolute h-24 w-1 rounded-full bg-gradient-to-b from-transparent via-[var(--accent-amber)] to-transparent shadow-[0_0_16px_var(--accent-amber)]" />

      {/* Metade esquerda do selo partindo */}
      <svg
        viewBox="0 0 100 100"
        className="animate-seal-half-left absolute h-24 w-24 drop-shadow-[0_10px_22px_rgba(0,0,0,0.65)]"
        style={{ clipPath: 'polygon(0 0, 52% 0, 44% 35%, 54% 66%, 46% 100%, 0 100%)' }}
      >
        <defs>
          <radialGradient id="sealBreakLeft" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor={fillPrimary} />
            <stop offset="100%" stopColor={fillDark} />
          </radialGradient>
        </defs>
        <path
          d="M50 7C62 6 73 12 81 20C89 29 94 41 93 54C92 67 85 80 73 87C61 94 46 95 33 90C20 85 10 73 7 59C5 45 10 30 19 20C27 11 38 8 50 7Z"
          fill="url(#sealBreakLeft)"
          stroke="var(--accent-amber)"
          strokeWidth="2.4"
        />
        <circle
          cx="50"
          cy="50"
          r="33"
          fill="none"
          stroke="var(--accent-amber)"
          strokeOpacity="0.6"
          strokeWidth="1.8"
          strokeDasharray="4 3"
        />
        <path
          d="M50 32V68M38 44H62"
          stroke="#f6efe4"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>

      {/* Metade direita do selo partindo */}
      <svg
        viewBox="0 0 100 100"
        className="animate-seal-half-right absolute h-24 w-24 drop-shadow-[0_10px_22px_rgba(0,0,0,0.65)]"
        style={{ clipPath: 'polygon(52% 0, 100% 0, 100% 100%, 46% 100%, 54% 66%, 44% 35%)' }}
      >
        <defs>
          <radialGradient id="sealBreakRight" cx="65%" cy="30%" r="70%">
            <stop offset="0%" stopColor={fillPrimary} />
            <stop offset="100%" stopColor={fillDark} />
          </radialGradient>
        </defs>
        <path
          d="M50 7C62 6 73 12 81 20C89 29 94 41 93 54C92 67 85 80 73 87C61 94 46 95 33 90C20 85 10 73 7 59C5 45 10 30 19 20C27 11 38 8 50 7Z"
          fill="url(#sealBreakRight)"
          stroke="var(--accent-amber)"
          strokeWidth="2.4"
        />
        <circle
          cx="50"
          cy="50"
          r="33"
          fill="none"
          stroke="var(--accent-amber)"
          strokeOpacity="0.6"
          strokeWidth="1.8"
          strokeDasharray="4 3"
        />
        <path
          d="M50 32V68M38 44H62"
          stroke="#f6efe4"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export function UnlockFolderDialog({
  sessionId,
  folder,
  presentation,
  sfxMuted,
  onClose,
  onUnlocked,
}: UnlockFolderDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const autoAdvanceTimerRef = useRef<number | null>(null);
  const titleId = useId();
  const answerId = useId();
  const promptId = useId();

  const [answer, setAnswer] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [shakeNonce, setShakeNonce] = useState(0);
  const [breakingPayload, setBreakingPayload] = useState<PendingBreakPayload | null>(null);

  useNativeModalDialog(dialogRef, folder !== null, () => {
    if (breakingPayload) {
      finishUnlockCeremony(breakingPayload);
    } else {
      onClose();
    }
  });

  useEffect(() => {
    if (folder) {
      setAnswer('');
      setErrorMessage(null);
      setShakeNonce(0);
      setBreakingPayload(null);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    }
    return () => {
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }
    };
  }, [folder]);

  function finishUnlockCeremony(payload: PendingBreakPayload) {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    setBreakingPayload(null);
    onUnlocked(payload.nextState, payload.message);
    dialogRef.current?.close();
  }

  function triggerRejectFeedback(message: string) {
    playSealRejectSfx(presentation.era, sfxMuted);
    setErrorMessage(message);
    setShakeNonce((prev) => prev + 1);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!folder || breakingPayload) return;

    const trimmed = answer.trim();
    if (!trimmed) {
      triggerRejectFeedback('Informe sua resposta à charada antes de tentar romper o selo.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch(`/api/sessions/${sessionId}/unlock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folder_id: folder.id, answer: trimmed }),
      });

      const payload = await response.json();

      if (!response.ok) {
        const msg =
          payload?.error?.message ??
          'Não foi possível validar o selo agora. Tente novamente.';
        triggerRejectFeedback(msg);
        return;
      }

      const data = payload as UnlockFolderResponse;
      if (data.unlocked) {
        playSealBreakSfx(presentation.era, sfxMuted);
        const unlockedFolder = data.state.folders.find((f) => f.id === folder.id);
        const nextPayload: PendingBreakPayload = {
          nextState: data.state,
          message: data.message,
          folderCode: folder.code,
          folderTitle: folder.title,
          newEvidenceCount: unlockedFolder?.evidences.length ?? 0,
        };
        setBreakingPayload(nextPayload);

        // Avanço automático após o ritual de ruptura (~2.2s), cancelável clicando no botão
        autoAdvanceTimerRef.current = window.setTimeout(() => {
          finishUnlockCeremony(nextPayload);
        }, 2200);
      } else {
        triggerRejectFeedback(
          `Resposta recusada pelo selo. Restam ${data.attempts_left_in_window} tentativa(s) nesta janela de 1 minuto.`,
        );
      }
    } catch {
      triggerRejectFeedback('Falha de conexão com o servidor. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {folder && breakingPayload ? (
        <div
          role="status"
          aria-live="assertive"
          className="manuscript-frame bg-[var(--surface-panel)] px-6 py-8 text-center text-[var(--text-primary)]"
        >
          <BreakingSealArt era={presentation.era} />

          <div className="animate-seal-stamp mt-4 space-y-3">
            <p className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-amber)]/65 bg-[var(--accent-amber-soft)] px-3.5 py-1 font-mono text-xs font-extrabold tracking-[0.2em] text-[var(--accent-amber)] uppercase">
              Sigilo Rompido • {breakingPayload.folderCode}
            </p>
            <h1 id={titleId} className="text-2xl font-bold text-[var(--text-primary)]">
              {breakingPayload.folderTitle}
            </h1>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
              {breakingPayload.message}
            </p>
            {breakingPayload.newEvidenceCount > 0 && (
              <p className="font-mono text-xs font-semibold text-[var(--accent-amber)]">
                +{breakingPayload.newEvidenceCount}{' '}
                {breakingPayload.newEvidenceCount === 1
                  ? 'novo indício liberado'
                  : 'novos indícios liberados'}{' '}
                no seu dossiê
              </p>
            )}

            <div className="pt-3">
              <button
                type="button"
                onClick={() => finishUnlockCeremony(breakingPayload)}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-amber)] px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-110"
              >
                Inspecionar Novos Indícios
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        folder && (
          <div
            key={`prompt-${shakeNonce}`}
            className={`manuscript-frame bg-[var(--surface-panel)] p-6 text-[var(--text-primary)] ${
              shakeNonce > 0 ? 'animate-seal-reject' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border bg-[var(--surface-inset)] transition-colors ${
                    errorMessage
                      ? 'border-red-500/80 shadow-[0_0_16px_rgba(239,68,68,0.35)]'
                      : 'border-[var(--border-strong)]'
                  }`}
                >
                  <EraSealGlyph era={presentation.era} unlocked={false} className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-mono text-xs font-semibold tracking-widest text-[var(--accent-amber)] uppercase">
                    {folder.code} • Enigma do Selo
                  </p>
                  <h1 id={titleId} className="text-lg font-bold text-[var(--text-primary)]">
                    {presentation.unlock_dialog_prefix} {folder.title}
                  </h1>
                </div>
              </div>

              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                aria-label="Fechar janela de desbloqueio"
                className="flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-5" noValidate>
              {/* Pergaminho da Charada */}
              <blockquote
                id={promptId}
                className="riddle-parchment rounded-xl p-4 text-sm leading-relaxed whitespace-pre-line italic text-[var(--text-primary)]"
              >
                {folder.lock_prompt ?? 'Decifre a inscrição que libera este arquivo.'}
              </blockquote>

              <div className="space-y-1.5">
                <label
                  htmlFor={answerId}
                  className="block text-sm font-semibold text-[var(--text-secondary)]"
                >
                  {presentation.unlock_input_label}
                </label>
                <input
                  ref={inputRef}
                  id={answerId}
                  name="answer"
                  type="text"
                  required
                  autoFocus
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="done"
                  aria-describedby={promptId}
                  aria-invalid={errorMessage ? 'true' : undefined}
                  value={answer}
                  onChange={(e) => {
                    setAnswer(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder={presentation.unlock_placeholder}
                  className={`mt-1 min-h-12 w-full rounded-lg border bg-[var(--surface-inset)] px-4 py-3 font-mono text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors ${
                    errorMessage
                      ? 'border-red-500/80 ring-1 ring-red-500/40'
                      : 'border-[var(--border-strong)]'
                  }`}
                />
                <p className="text-xs text-[var(--text-muted)]">
                  Maiúsculas, acentos, espaços e hífens são normalizados automaticamente no servidor.
                </p>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-500/55 bg-red-950/65 px-4 py-3 text-sm font-medium text-red-200"
                >
                  {errorMessage}
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => dialogRef.current?.close()}
                  className="min-h-11 cursor-pointer rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-amber)] px-5 py-2 text-sm font-bold text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <EraSealGlyph era={presentation.era} unlocked={true} className="h-4 w-4" />
                  {isSubmitting ? 'Verificando...' : presentation.unlock_submit_label}
                </button>
              </div>
            </form>
          </div>
        )
      )}
    </dialog>
  );
}
