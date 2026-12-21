'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { KeyRound, LockOpen, X } from 'lucide-react';
import type {
  FolderDTO,
  TerminalStateDTO,
  UnlockFolderResponse,
} from '@/lib/contracts/terminal-dto.schema';
import type { CasePresentation } from '@/lib/presentation/era-presets';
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
      setErrorMessage('Digite o código ou pista antes de enviar.');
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
          'Não foi possível validar o código agora. Tente novamente.';
        setErrorMessage(msg);
        return;
      }

      const data = payload as UnlockFolderResponse;
      if (data.unlocked) {
        onUnlocked(data.state, data.message);
        dialogRef.current?.close();
      } else {
        setErrorMessage(
          `Código incorreto. Restam ${data.attempts_left_in_window} tentativa(s) nesta janela de 1 minuto.`,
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
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-400">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="font-mono text-xs text-amber-400 uppercase">{folder.code}</p>
                <h1 id={titleId} className="text-lg font-bold text-slate-100">
                  {presentation.unlock_dialog_prefix} {folder.title}
                </h1>
              </div>
            </div>

            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Fechar janela de desbloqueio"
              className="flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-[#191d2b] hover:text-slate-100"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor={answerId} className="block text-sm font-medium text-slate-200">
                {presentation.unlock_input_label}
              </label>
              <p id={promptId} className="text-sm text-slate-300">
                {folder.lock_prompt ?? 'Digite o código que libera esta pasta:'}
              </p>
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
                placeholder="Ex.: PLK-4E21"
                className="mt-2 min-h-12 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-inset)] px-4 py-3 font-mono text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
              <p className="text-xs text-slate-400">
                Maiúsculas, acentos, espaços e hífens são normalizados automaticamente no servidor.
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-red-500/40 bg-red-950/50 px-4 py-3 text-sm text-red-200"
              >
                {errorMessage}
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="min-h-11 cursor-pointer rounded-lg border border-[#3a425e] px-4 py-2 text-sm font-medium text-slate-300 hover:bg-[#191d2b]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-amber-500 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <LockOpen className="h-4 w-4" aria-hidden="true" />
                {isSubmitting ? 'Verificando...' : presentation.unlock_submit_label}
              </button>
            </div>
          </form>
        </div>
      )}
    </dialog>
  );
}
