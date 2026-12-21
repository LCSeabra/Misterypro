'use client';

import { useId, useRef } from 'react';
import { BookOpen, Gavel, KeyRound, Lightbulb, Star, X } from 'lucide-react';
import type { CasePresentation } from '@/lib/presentation/era-presets';
import { useNativeModalDialog } from '@/components/terminal/useDialogControl';

interface HowToPlayDialogProps {
  isOpen: boolean;
  presentation: CasePresentation;
  onClose: () => void;
}

export function HowToPlayDialog({ isOpen, presentation, onClose }: HowToPlayDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useNativeModalDialog(dialogRef, isOpen, onClose);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="bg-[var(--surface-panel)] p-6 text-[var(--text-primary)]">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-500/40 bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-mono text-xs text-[var(--accent-amber)] uppercase">
                {presentation.era_short_label}
              </p>
              <h1 id={titleId} className="text-lg font-bold text-[var(--text-primary)]">
                {presentation.manual_dialog_title}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Fechar manual"
            className="flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <ol className="mt-5 space-y-4 text-sm text-[var(--text-secondary)]">
          <li className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3.5">
            <Star className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-amber)]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[var(--text-primary)]">
                1. Triagem Forense &amp; {presentation.board_tab_label}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed">
                Marque cada prova como <strong>Analisada</strong>, <strong>Pista-Chave ★</strong> ou{' '}
                <strong>Descartada</strong>. Clique nos horários <code>[MM:SS]</code> das
                transcrições para saltar direto ao segundo exato de áudios e vídeos.
              </p>
            </div>
          </li>

          <li className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3.5">
            <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-amber)]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[var(--text-primary)]">
                2. Destrancando {presentation.folder_plural}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed">
                Deduza senhas, códigos ou nomes a partir das provas abertas. Maiúsculas, acentos,
                espaços e hífens são ignorados automaticamente. Acertar sem erros rende o selo{' '}
                <strong>Olho Clínico</strong>.
              </p>
            </div>
          </li>

          <li className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3.5">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-amber)]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[var(--text-primary)]">
                3. {presentation.hints_button_label} &amp; Pontuação
              </p>
              <p className="mt-0.5 text-xs leading-relaxed">
                Todo caso inicia valendo <strong>1000 pts</strong>. Consultar dicas é opcional e
                desconta pequenos valores do teto final. Resolver sem dicas garante o selo{' '}
                <strong>Sem Dicas</strong>.
              </p>
            </div>
          </li>

          <li className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3.5">
            <Gavel className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-amber)]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[var(--text-primary)]">
                4. Veredito &amp; Ranking Oficial
              </p>
              <p className="mt-0.5 text-xs leading-relaxed">
                Você possui até <strong>3 tentativas</strong> para cravar <em>Culpado + Motivo + Prova-Chave</em>.
                Sua <strong>1ª conclusão oficial</strong> fica eternizada no Ranking do Caso e na sua Carteira.
              </p>
            </div>
          </li>
        </ol>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="min-h-11 cursor-pointer rounded-lg bg-[var(--accent-amber)] px-5 py-2 text-sm font-bold text-slate-950 hover:brightness-110"
          >
            Iniciar Investigação
          </button>
        </div>
      </div>
    </dialog>
  );
}
