'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
} from 'lucide-react';
import type { CasePresentation } from '@/lib/presentation/era-presets';
import { EraNavGlyph } from '@/components/terminal/EraGlyphs';

const MAX_NOTES_LENGTH = 12000;
const AUTO_SAVE_DEBOUNCE_MS = 1000;

interface FloatingDetectiveNotebookProps {
  sessionId: string;
  isOpen: boolean;
  hasBottomAudioBar: boolean;
  presentation: CasePresentation;
  notes: string;
  onNotesChange: (nextNotes: string) => void;
  onToggleOpen: () => void;
}

const MEDIEVAL_SNIPPETS = [
  {
    label: '+ Suspeito / Álibi',
    text: '\n\n[SUSPEITO]\n- Nome: \n- Onde afirma ter estado: \n- Contradição / Segredo: ',
  },
  {
    label: '+ Vigília / Hora',
    text: '\n\n[VIGÍLIA]\n- Hora Canônica: \n- Fato observado: ',
  },
  {
    label: '+ Charada / Cifra',
    text: '\n\n[CHARADA DO LACRE]\n- Lacre: \n- Pistas cruzadas / Cálculo: ',
  },
] as const;

const DEFAULT_SNIPPETS = [
  {
    label: '+ Suspeito / Álibi',
    text: '\n\n[SUSPEITO & ÁLIBI]\n- Nome: \n- Álibi declarado: \n- Contradição: ',
  },
  {
    label: '+ Horário',
    text: '\n\n[CRONOLOGIA]\n- 00:00 — ',
  },
  {
    label: '+ Enigma / Senha',
    text: '\n\n[ENIGMA / SENHA]\n- Arquivo: \n- Dedução: ',
  },
] as const;

/**
 * Diário Flutuante Não-Bloqueante:
 * Fica permanentemente acessível em qualquer tela da investigação sem backdrop escuro,
 * permitindo ler pergaminhos/PDFs, ouvir depoimentos e resolver charadas enquanto anota.
 */
export function FloatingDetectiveNotebook({
  sessionId,
  isOpen,
  hasBottomAudioBar,
  presentation,
  notes,
  onNotesChange,
  onToggleOpen,
}: FloatingDetectiveNotebookProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const textareaId = useId();

  const lastSavedRef = useRef<string>(notes);
  const debounceTimerRef = useRef<number | null>(null);

  const [isExpanded, setIsExpanded] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const persistNotes = useCallback(
    async (valueToSave: string) => {
      if (valueToSave === lastSavedRef.current) return;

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
          setErrorMessage(payload?.error?.message ?? 'Falha ao sincronizar anotações.');
          return;
        }
        lastSavedRef.current = valueToSave;
        setSaveState('saved');
      } catch {
        setSaveState('error');
        setErrorMessage('Sem conexão. Rascunho salvo localmente no navegador.');
      }
    },
    [sessionId],
  );

  // Atalho global Alt+D para abrir/recolher o Diário Flutuante de qualquer prova
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.altKey && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        onToggleOpen();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onToggleOpen]);

  useEffect(() => {
    try {
      window.localStorage.setItem(`agencia_notes_${sessionId}`, notes);
    } catch {
      // Ignore storage restrictions
    }

    if (notes === lastSavedRef.current) return;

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

  const snippets = presentation.era === 'medieval' ? MEDIEVAL_SNIPPETS : DEFAULT_SNIPPETS;
  const bottomOffsetClass = hasBottomAudioBar ? 'bottom-24' : 'bottom-5';
  const hasContent = notes.trim().length > 0;

  if (!isOpen) {
    return (
      <div className={`fixed right-5 z-40 ${bottomOffsetClass}`}>
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded="false"
          aria-label={`Abrir ${presentation.notebook_dialog_title} flutuante (Alt+D)`}
          className="manuscript-frame group inline-flex min-h-12 cursor-pointer items-center gap-2.5 rounded-full border-2 border-[var(--accent-amber)]/75 bg-[var(--surface-header)]/95 px-5 py-2.5 text-sm font-bold text-[var(--text-primary)] shadow-[0_14px_34px_rgba(0,0,0,0.75)] backdrop-blur transition hover:-translate-y-0.5 hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]">
            <EraNavGlyph era={presentation.era} kind="diary" className="h-4 w-4" />
          </span>
          <span>{presentation.notebook_dialog_title}</span>
          {hasContent && (
            <span className="rounded-full bg-[var(--accent-amber)]/20 px-2 py-0.5 font-mono text-[0.65rem] text-[var(--accent-amber)]">
              {notes.length}
            </span>
          )}
          <span className="hidden font-mono text-[0.65rem] text-[var(--text-muted)] sm:inline">
            Alt+D
          </span>
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label={presentation.notebook_dialog_title}
      className={`manuscript-frame fixed right-4 z-40 flex flex-col overflow-hidden rounded-2xl border-2 border-[var(--accent-amber)]/65 bg-[var(--surface-panel)]/98 shadow-[0_24px_65px_rgba(0,0,0,0.85)] backdrop-blur ${bottomOffsetClass} ${
        isExpanded
          ? 'h-[min(78dvh,640px)] w-[min(94vw,540px)]'
          : 'h-[min(66dvh,470px)] w-[min(92vw,395px)]'
      }`}
    >
      <header className="flex items-center justify-between gap-2 border-b border-[var(--border-strong)] bg-[var(--surface-header)] px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]">
            <EraNavGlyph era={presentation.era} kind="diary" className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-[var(--text-primary)]">
              {presentation.notebook_dialog_title}
            </h2>
            <p className="font-mono text-[0.65rem] text-[var(--text-muted)]">
              Sempre disponível • navegue nas provas ao lado
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-label={isExpanded ? 'Reduzir tamanho do Diário' : 'Ampliar Diário'}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
          >
            {isExpanded ? (
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              void persistNotes(notes);
              onToggleOpen();
            }}
            aria-label="Minimizar Diário (Alt+D)"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Atalhos rápidos */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-2">
        {snippets.map((snippet) => (
          <button
            key={snippet.label}
            type="button"
            onClick={() => appendSnippet(snippet.text)}
            className="inline-flex min-h-7 cursor-pointer items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2 py-0.5 text-[0.7rem] font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            {snippet.label.replace(/^\+\s*/, '')}
          </button>
        ))}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="border-b border-red-500/40 bg-red-950/60 px-3.5 py-2 text-xs text-red-200"
        >
          {errorMessage}
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col p-3">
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
          className="h-full min-h-0 w-full flex-1 resize-none rounded-lg border border-[var(--border-strong)] bg-[var(--surface-inset)] p-3 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
        />
      </div>

      <footer className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--surface-header)] px-3.5 py-2 text-[0.7rem] text-[var(--text-muted)]">
        <span aria-live="polite" className="inline-flex items-center gap-1.5">
          {saveState === 'saving' && (
            <>
              <CloudUpload className="h-3.5 w-3.5 text-[var(--accent-amber)]" aria-hidden="true" />
              <span className="text-[var(--accent-amber)]">Salvando...</span>
            </>
          )}
          {saveState === 'saved' && (
            <>
              <CheckCircle2 className="h-3.5 w-3.5 text-[#9db58b]" aria-hidden="true" />
              <span className="text-[#c6d9b6]">Sincronizado</span>
            </>
          )}
          {saveState === 'idle' && <span>Auto-save ativo</span>}
          {saveState === 'error' && <span className="text-red-300">Salvo localmente</span>}
        </span>

        <div className="flex items-center gap-2">
          <span className="font-mono">
            {notes.length.toLocaleString('pt-BR')}/{MAX_NOTES_LENGTH.toLocaleString('pt-BR')}
          </span>
          <button
            type="button"
            disabled={saveState === 'saving'}
            onClick={() => void persistNotes(notes)}
            className="cursor-pointer rounded border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-2.5 py-1 text-[0.7rem] font-semibold text-[var(--text-primary)] hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)] disabled:opacity-50"
          >
            Salvar
          </button>
        </div>
      </footer>
    </aside>
  );
}
