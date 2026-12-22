'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type {
  FolderDTO,
  TerminalStateDTO,
  UnlockFolderResponse,
} from '@/lib/contracts/terminal-dto.schema';
import type { CasePresentation } from '@/lib/presentation/era-presets';
import { EraSealGlyph } from '@/components/terminal/EraGlyphs';
import { useNativeModalDialog } from '@/components/terminal/useDialogControl';

interface UnlockFolderDialogProps {
  sessionId: string;
  folder: FolderDTO | null;
  presentation: CasePresentation;
  onClose: () => void;
  onUnlocked: (nextState: TerminalStateDTO, successMessage: string) => void;
}

export function UnlockFolderDialog({
  sessionId,
  folder,
  presentation,
  onClose,
  onUnlocked,
}: UnlockFolderDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const answerId = useId();
  const promptId = useId();

  const [answer, setAnswer] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useNativeModalDialog(dialogRef, folder !== null, onClose);

  useEffect(() => {
    if (folder) {
      setAnswer('');
      setErrorMessage(null);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [folder]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!folder) return;

    const trimmed = answer.trim();
    if (!trimmed) {
      setErrorMessage('Informe sua resposta à charada antes de tentar romper o selo.');
      inputRef.current?.focus();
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
        setErrorMessage(msg);
        return;
      }

      const data = payload as UnlockFolderResponse;
      if (data.unlocked) {
        onUnlocked(data.state, data.message);
        dialogRef.current?.close();
      } else {
        setErrorMessage(
          `Resposta recusada pelo selo. Restam ${data.attempts_left_in_window} tentativa(s) nesta janela de 1 minuto.`,
        );
        inputRef.current?.focus();
      }
    } catch {
      setErrorMessage('Falha de conexão com o servidor. Tente novamente.');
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
      {folder && (
        <div className="manuscript-frame bg-[var(--surface-panel)] p-6 text-[var(--text-primary)]">
          <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface-inset)]">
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
                className="mt-1 min-h-12 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-inset)] px-4 py-3 font-mono text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
              <p className="text-xs text-[var(--text-muted)]">
                Maiúsculas, acentos, espaços e hífens são normalizados automaticamente no servidor.
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-red-500/45 bg-red-950/60 px-4 py-3 text-sm text-red-200"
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
      )}
    </dialog>
  );
}
