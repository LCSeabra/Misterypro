'use client';

import { useId, useRef, useState } from 'react';
import { AlertTriangle, Lock, X } from 'lucide-react';
import type { HintDTO, RevealHintResponse } from '@/lib/contracts/terminal-dto.schema';
import type { CasePresentation } from '@/lib/presentation/era-presets';
import { EraNavGlyph } from '@/components/terminal/EraGlyphs';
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
        setErrorMessage(payload?.error?.message ?? 'Não foi possível revelar esta nota.');
        return;
      }
      onHintRevealed(payload as RevealHintResponse);
      setPendingConfirmHintId(null);
    } catch {
      setErrorMessage('Erro de conexão ao consultar o servidor.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="dialog-wide"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="manuscript-frame flex max-h-[88dvh] flex-col bg-[var(--surface-panel)] text-[var(--text-primary)]">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--surface-header)] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]">
              <EraNavGlyph era={presentation.era} kind="hints" className="h-5 w-5" />
            </div>
            <div>
              <h1 id={titleId} className="text-lg font-bold text-[var(--text-primary)]">
                {presentation.hints_dialog_title}
              </h1>
              <p className="text-xs text-[var(--text-muted)]">
                Teto atual de pontuação:{' '}
                <strong className="font-mono text-[var(--accent-amber)]">
                  {projectedMaxScore} pts
                </strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Fechar central de dicas"
            className="flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-6">
          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/45 bg-red-950/60 px-4 py-3 text-sm text-red-200"
            >
              {errorMessage}
            </div>
          )}

          {hints.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              Nenhuma nota registrada para os arquivos abertos no momento.
            </p>
          ) : (
            hints.map((hint) => {
              const isConfirming = pendingConfirmHintId === hint.id;
              const isEmergency = hint.order >= 3;

              return (
                <article
                  key={hint.id}
                  className={`rounded-xl border p-4 ${
                    isEmergency
                      ? 'border-red-500/35 bg-red-950/15'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-inset)]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-bold text-[var(--text-primary)]">{hint.title}</h2>
                      {isEmergency && (
                        <span className="rounded border border-red-500/45 bg-red-950/60 px-2 py-0.5 font-mono text-[0.62rem] font-bold tracking-wider text-red-200 uppercase">
                          Emergencial
                        </span>
                      )}
                    </div>
                    <span className="rounded bg-[var(--accent-amber-soft)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--accent-amber)]">
                      -{hint.penalty_points} pts
                    </span>
                  </div>

                  {hint.is_revealed && hint.text ? (
                    <p className="riddle-parchment mt-2.5 rounded-lg p-3.5 text-sm leading-relaxed text-[var(--text-primary)]">
                      {hint.text}
                    </p>
                  ) : isConfirming ? (
                    <div className="mt-3 space-y-3 rounded-lg border border-[var(--accent-amber)]/45 bg-[var(--accent-amber-soft)] p-3.5">
                      <p className="flex items-start gap-2 text-xs text-[var(--text-primary)]">
                        <AlertTriangle
                          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-amber)]"
                          aria-hidden="true"
                        />
                        <span>
                          {isEmergency ? (
                            <>
                              <strong>Atenção — Nota Emergencial:</strong> esta nota entrega a
                              solução direta da charada e desconta{' '}
                              <strong>{hint.penalty_points} pontos</strong> do seu escore final.
                              Confirma a abertura?
                            </>
                          ) : (
                            <>
                              Revelar esta nota descontará{' '}
                              <strong>{hint.penalty_points} pontos</strong> da sua pontuação final e
                              desativará o selo <em>Sem Dicas</em>. Deseja prosseguir?
                            </>
                          )}
                        </span>
                      </p>
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          autoFocus
                          disabled={isLoading}
                          onClick={() => setPendingConfirmHintId(null)}
                          className="min-h-10 cursor-pointer rounded-md border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)]"
                        >
                          Manter oculta
                        </button>
                        <button
                          type="button"
                          disabled={isLoading}
                          onClick={() => confirmReveal(hint.id)}
                          className="min-h-10 cursor-pointer rounded-md bg-[var(--accent-amber)] px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:brightness-110 disabled:opacity-60"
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
                        className="min-h-10 cursor-pointer rounded-md border border-[var(--accent-amber)]/55 bg-[var(--accent-amber-soft)] px-4 py-2 text-xs font-semibold text-[var(--accent-amber)] transition hover:brightness-110"
                      >
                        {isEmergency
                          ? `Abrir quebra-lacre emergencial (-${hint.penalty_points} pts)`
                          : `Revelar nota (-${hint.penalty_points} pts)`}
                      </button>
                    </div>
                  ) : (
                    <p className="mt-2.5 flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      Revele a nota anterior deste lacre para habilitar este nível.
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
