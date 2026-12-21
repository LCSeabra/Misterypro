'use client';

import { useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RotateCcw, ShieldCheck, X } from 'lucide-react';
import type { ReplaySessionResponse } from '@/lib/contracts/terminal-dto.schema';
import { useNativeModalDialog } from '@/components/terminal/useDialogControl';

interface ReplayCaseButtonProps {
  sessionId: string;
}

export function ReplayCaseButton({ sessionId }: ReplayCaseButtonProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const [isOpen, setIsOpen] = useState(false);
  const [clearNotes, setClearNotes] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useNativeModalDialog(dialogRef, isOpen, () => {
    setErrorMessage(null);
    setIsOpen(false);
  });

  async function handleConfirmReplay() {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const response = await fetch(`/api/sessions/${sessionId}/replay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clear_notes: clearNotes }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setErrorMessage(payload?.error?.message ?? 'Não foi possível iniciar o Modo Sala.');
        return;
      }

      const data = payload as ReplaySessionResponse;
      dialogRef.current?.close();
      router.push(data.redirect_to);
      router.refresh();
    } catch {
      setErrorMessage('Falha de conexão ao preparar a nova sessão.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
      >
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        Rejogar em Modo Sala
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        <div className="bg-[var(--surface-panel)] p-6 text-[var(--text-primary)]">
          <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-sky-500/40 bg-sky-950/50 text-sky-300">
                <RotateCcw className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h1 id={titleId} className="text-lg font-bold text-[var(--text-primary)]">
                  Rejogar em Modo Sala / Revisão
                </h1>
                <p className="text-xs text-[var(--text-muted)]">
                  Ideal para apresentar o caso a amigos ou familiares na TV
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Fechar janela de replay"
              className="flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 space-y-4 text-sm text-[var(--text-secondary)]">
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/35 bg-emerald-950/30 p-3.5 text-xs text-emerald-100">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              <span>
                <strong>Seu Ranking Oficial está protegido:</strong> sua 1ª pontuação oficial,
                medalhas e posição no Ranking do Caso permanecem gravadas permanentemente e não
                serão alteradas.
              </span>
            </div>

            <p className="text-xs leading-relaxed">
              Esta ação trancará novamente os arquivos secundários e reiniciará o marcador da
              partida atual como <strong>Modo Sala / Revisão</strong>.
            </p>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3 text-xs text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={clearNotes}
                onChange={(e) => setClearNotes(e.target.checked)}
              />
              <span>Limpar também meu Bloco de Notas para começar em branco</span>
            </label>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-red-500/40 bg-red-950/50 px-4 py-2.5 text-xs text-red-200"
              >
                {errorMessage}
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="min-h-10 cursor-pointer rounded-lg border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void handleConfirmReplay()}
              className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-amber)] px-4 py-2 text-xs font-bold text-slate-950 hover:brightness-110 disabled:opacity-60"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {isSubmitting ? 'Reiniciando...' : 'Iniciar Modo Sala'}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
