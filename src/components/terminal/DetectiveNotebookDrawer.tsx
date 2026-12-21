'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { BookOpen, CheckCircle2, CloudUpload, NotebookPen, Plus, X } from 'lucide-react';
import type { CasePresentation } from '@/lib/presentation/era-presets';
import { useNativeModalDialog } from '@/components/terminal/useDialogControl';

const MAX_NOTES_LENGTH = 12000;
const AUTO_SAVE_DEBOUNCE_MS = 1200;

interface DetectiveNotebookDrawerProps {
  sessionId: string;
  isOpen: boolean;
  presentation: CasePresentation;
  notes: string;
  onNotesChange: (nextNotes: string) => void;
  onClose: () => void;
}

const TEMPLATE_SNIPPETS = [
  {
    label: 'Suspeitos & Álibis',
    text: '\n\n[SUSPEITOS & ÁLIBIS]\n- Nome: \n- Onde dizia estar: \n- Contradição encontrada: ',
  },
  {
    label: 'Linha do Tempo',
    text: '\n\n[LINHA DO TEMPO]\n- 00:00 — ',
  },
  {
    label: 'Senhas / Hipóteses',
    text: '\n\n[SENHAS & PISTAS]\n- Pasta/Lacre: \n- Palavra ou código deduzido: ',
  },
] as const;

export function DetectiveNotebookDrawer({
  sessionId,
  isOpen,
  presentation,
  notes,
  onNotesChange,
  onClose,
}: DetectiveNotebookDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const titleId = useId();
  const textareaId = useId();

  const lastSavedRef = useRef<string>(notes);
  const debounceTimerRef = useRef<number | null>(null);

  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const persistNotes = useCallback(
    async (valueToSave: string) => {
      if (valueToSave === lastSavedRef.current) {
        return;
      }

      setSaveState('saving');
      setErrorMessage(null);
      try {
        const res = await fetch(`/api/sessions/${sessionId}/notes`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ notes: valueToSave }),
        });
        const payload = await res.json();
        if (!res.ok) {
          setSaveState('error');
          setErrorMessage(payload?.error?.message ?? 'Falha ao salvar suas anotações.');
          return;
        }
        lastSavedRef.current = valueToSave;
        setSaveState('saved');
      } catch {
        setSaveState('error');
        setErrorMessage('Sem conexão para sincronizar. Seu rascunho continua salvo localmente.');
      }
    },
    [sessionId],
  );

  useNativeModalDialog(dialogRef, isOpen, () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    void persistNotes(notes);
    onClose();
  });

  useEffect(() => {
    if (!isOpen) return;
    window.setTimeout(() => textareaRef.current?.focus(), 20);
  }, [isOpen]);

  useEffect(() => {
    try {
      window.localStorage.setItem(`agencia_notes_${sessionId}`, notes);
    } catch {
      // Ignore storage write restrictions
    }

    if (notes === lastSavedRef.current) {
      return;
    }

    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      void persistNotes(notes);
    }, AUTO_SAVE_DEBOUNCE_MS);

    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, [notes, persistNotes, sessionId]);

  function appendSnippet(snippetText: string) {
    const base = notes.trimEnd();
    const combined = (base ? `${base}${snippetText}` : snippetText.trimStart()).slice(
      0,
      MAX_NOTES_LENGTH,
    );
    onNotesChange(combined);
    window.setTimeout(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(combined.length, combined.length);
      }
    }, 0);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="dialog-wide"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="flex max-h-[88dvh] flex-col bg-[var(--surface-panel)] text-[var(--text-primary)]">
        <header className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--surface-header)] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-500/40 bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]">
              <NotebookPen className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-mono text-xs tracking-[0.2em] text-[var(--accent-amber)] uppercase">
                {presentation.era_short_label} • Anotações Pessoais
              </p>
              <h1 id={titleId} className="text-lg font-bold text-[var(--text-primary)]">
                {presentation.notebook_dialog_title}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Fechar caderno de anotações"
            className="flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
          {/* Atalhos rápidos de estrutura */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
              <BookOpen className="h-3.5 w-3.5 text-[var(--accent-amber)]" aria-hidden="true" />
              Inserir bloco:
            </span>
            {TEMPLATE_SNIPPETS.map((snippet) => (
              <button
                key={snippet.label}
                type="button"
                onClick={() => appendSnippet(snippet.text)}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {snippet.label}
              </button>
            ))}
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/40 bg-red-950/50 px-4 py-2.5 text-xs text-red-200"
            >
              {errorMessage}
            </div>
          )}

          <div className="flex flex-1 flex-col gap-1.5">
            <label htmlFor={textareaId} className="visually-hidden">
              {presentation.notebook_dialog_title}
            </label>
            <textarea
              ref={textareaRef}
              id={textareaId}
              value={notes}
              maxLength={MAX_NOTES_LENGTH}
              onChange={(e) => onNotesChange(e.target.value)}
              placeholder={presentation.notebook_placeholder}
              rows={13}
              className="min-h-[320px] w-full flex-1 resize-y rounded-xl border border-[var(--border-strong)] bg-[var(--surface-inset)] p-4 font-mono text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--surface-header)] px-6 py-3.5 text-xs">
          <div className="flex items-center gap-3 text-[var(--text-muted)]">
            <span className="font-mono">
              {notes.length.toLocaleString('pt-BR')} / {MAX_NOTES_LENGTH.toLocaleString('pt-BR')} caracteres
            </span>

            <span aria-live="polite" className="inline-flex items-center gap-1.5">
              {saveState === 'saving' && (
                <>
                  <CloudUpload className="h-3.5 w-3.5 text-[var(--accent-amber)]" aria-hidden="true" />
                  <span className="text-[var(--accent-amber)]">Salvando no dossiê...</span>
                </>
              )}
              {saveState === 'saved' && (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <span className="text-emerald-300">Sincronizado na sua conta</span>
                </>
              )}
              {saveState === 'idle' && (
                <span>Salvamento automático ativo entre dispositivos</span>
              )}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={saveState === 'saving'}
              onClick={() => void persistNotes(notes)}
              className="min-h-10 cursor-pointer rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)] disabled:opacity-50"
            >
              Salvar agora
            </button>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="min-h-10 cursor-pointer rounded-lg bg-[var(--accent-amber)] px-4 py-1.5 text-xs font-bold text-slate-950 hover:brightness-110"
            >
              Voltar às pistas
            </button>
          </div>
        </footer>
      </div>
    </dialog>
  );
}
