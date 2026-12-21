'use client';

import { useId, useRef, useState } from 'react';
import { AlertTriangle, Lightbulb, Lock, X } from 'lucide-react';
import type { HintDTO, RevealHintResponse } from '@/lib/contracts/terminal-dto.schema';
import type { CasePresentation } from '@/lib/presentation/era-presets';
import { useNativeModalDialog } from '@/components/terminal/useDialogControl';

interface HintsDrawerProps {
  sessionId: string;
  isOpen: boolean;
  hints: HintDTO[];
  presentation: CasePresentation;
  projectedMaxScore: number;
  onClose: () => void;
  onHintRevealed: (response: RevealHintResponse) => void;
}

export function HintsDrawer({
  sessionId,
  isOpen,
  hints,
  presentation,
  projectedMaxScore,
  onClose,
  onHintRevealed,
}: HintsDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const [pendingConfirmHintId, setPendingConfirmHintId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useNativeModalDialog(dialogRef, isOpen, () => {
    setPendingConfirmHintId(null);
    setErrorMessage(null);
    onClose();
  });

  async function confirmReveal(hintId: string) {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await fetch(`/api/sessions/${sessionId}/hints`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hint_id: hintId }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setErrorMessage(payload?.error?.message ?? 'Não foi possível revelar esta dica.');
        return;
      }
      onHintRevealed(payload as RevealHintResponse);
      setPendingConfirmHintId(null);
    } catch {
      setErrorMessage('Erro de conexão ao buscar a dica no servidor.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-400">
              <Lightbulb className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 id={titleId} className="text-lg font-bold text-slate-100">
                {presentation.hints_dialog_title}
              </h1>
              <p className="text-xs text-slate-400">
                Pontuação máxima atual projetada:{' '}
                <strong className="font-mono text-amber-300">{projectedMaxScore} pts</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Fechar central de dicas"
            className="flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-[#191d2b] hover:text-slate-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-500/40 bg-red-950/50 px-4 py-3 text-sm text-red-200"
          >
            {errorMessage}
          </div>
        )}

        <div className="mt-5 space-y-3">
          {hints.length === 0 ? (
            <p className="text-sm text-slate-400">
              Nenhuma dica cadastrada para as pastas abertas no momento.
            </p>
          ) : (
            hints.map((hint) => {
              const isConfirming = pendingConfirmHintId === hint.id;

              return (
                <article
                  key={hint.id}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-slate-100">{hint.title}</h2>
                    <span className="rounded bg-amber-500/10 px-2 py-0.5 font-mono text-xs text-amber-300">
                      -{hint.penalty_points} pts
                    </span>
                  </div>

                  {hint.is_revealed && hint.text ? (
                    <p className="mt-2.5 rounded-md border border-emerald-500/30 bg-emerald-950/30 p-3 text-sm text-emerald-100">
                      {hint.text}
                    </p>
                  ) : isConfirming ? (
                    <div className="mt-3 space-y-3 rounded-md border border-amber-500/40 bg-amber-950/30 p-3">
                      <p className="flex items-start gap-2 text-xs text-amber-100">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                        <span>
                          Revelar esta dica descontará <strong>{hint.penalty_points} pontos</strong>{' '}
                          da sua pontuação final e desativará o selo <em>Sem Dicas</em>. Deseja
                          prosseguir?
                        </span>
                      </p>
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          autoFocus
                          disabled={isLoading}
                          onClick={() => setPendingConfirmHintId(null)}
                          className="min-h-10 cursor-pointer rounded-md border border-[#3a425e] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-[#191d2b]"
                        >
                          Manter oculta
                        </button>
                        <button
                          type="button"
                          disabled={isLoading}
                          onClick={() => confirmReveal(hint.id)}
                          className="min-h-10 cursor-pointer rounded-md bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-60"
                        >
                          {isLoading ? 'Liberando...' : `Confirmar (-${hint.penalty_points} pts)`}
                        </button>
                      </div>
                    </div>
                  ) : hint.can_reveal ? (
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() => setPendingConfirmHintId(hint.id)}
                        className="min-h-11 cursor-pointer rounded-md border border-amber-500/50 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20"
                      >
                        Revelar dica (-{hint.penalty_points} pts)
                      </button>
                    </div>
                  ) : (
                    <p className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500">
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      Revele a dica anterior desta pasta para desbloquear este nível.
                    </p>
                  )}
                </article>
              );
            })
          )}
        </div>
      </div>
    </dialog>
  );
}
