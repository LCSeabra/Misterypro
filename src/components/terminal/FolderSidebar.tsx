'use client';

import { useState } from 'react';
import type {
  EvidenceDTO,
  EvidenceMarksMap,
  FolderDTO,
} from '@/lib/contracts/terminal-dto.schema';
import type { CasePresentation } from '@/lib/presentation/era-presets';
import {
  EraEvidenceGlyph,
  EraMarkGlyph,
  EraNavGlyph,
  EraSealGlyph,
} from '@/components/terminal/EraGlyphs';

type SidebarFilter = 'all' | 'pending' | 'starred';

interface FolderSidebarProps {
  folders: FolderDTO[];
  evidenceMarks: EvidenceMarksMap;
  presentation: CasePresentation;
  activeView: 'evidence' | 'suspects' | 'board';
  selectedEvidenceId: string | null;
  onSelectEvidence: (evidence: EvidenceDTO) => void;
  onSelectSuspects: () => void;
  onSelectBoard: () => void;
  onRequestUnlockFolder: (folder: FolderDTO) => void;
}

export function FolderSidebar({
  folders,
  evidenceMarks,
  presentation,
  activeView,
  selectedEvidenceId,
  onSelectEvidence,
  onSelectSuspects,
  onSelectBoard,
  onRequestUnlockFolder,
}: FolderSidebarProps) {
  const [filter, setFilter] = useState<SidebarFilter>('all');

  const unlockedEvidences = folders.flatMap((f) => (f.is_unlocked ? f.evidences : []));
  const totalCount = unlockedEvidences.length;
  const pendingCount = unlockedEvidences.filter((e) => evidenceMarks[e.id] === undefined).length;
  const starredCount = unlockedEvidences.filter((e) => evidenceMarks[e.id] === 'starred').length;

  return (
    <aside
      aria-label={`${presentation.folder_plural} e ${presentation.evidence_plural.toLowerCase()} do caso`}
      className="era-panel manuscript-frame flex flex-col gap-3.5 rounded-2xl border p-4"
    >
      <div className="grid grid-cols-1 gap-2">
        <button
          type="button"
          onClick={onSelectBoard}
          aria-current={activeView === 'board' ? 'page' : undefined}
          className={`flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 py-2 text-left text-sm font-semibold transition ${
            activeView === 'board'
              ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
              : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
          }`}
        >
          <EraNavGlyph
            era={presentation.era}
            kind="board"
            className="h-4 w-4 shrink-0 text-[var(--accent-amber)]"
          />
          <span>{presentation.board_tab_label}</span>
        </button>

        <button
          type="button"
          onClick={onSelectSuspects}
          aria-current={activeView === 'suspects' ? 'page' : undefined}
          className={`flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 py-2 text-left text-sm font-semibold transition ${
            activeView === 'suspects'
              ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
              : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
          }`}
        >
          <EraNavGlyph
            era={presentation.era}
            kind="suspects"
            className="h-4 w-4 shrink-0 text-[var(--accent-amber)]"
          />
          <span>{presentation.suspects_tab_label}</span>
        </button>
      </div>

      {/* Filtro rápido de triagem com contadores dinâmicos */}
      <div
        role="group"
        aria-label="Filtrar evidências por leitura e triagem"
        className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-1 text-[0.72rem]"
      >
        {(
          [
            { id: 'all', label: 'Todos', count: totalCount },
            { id: 'pending', label: 'Pendentes', count: pendingCount },
            { id: 'starred', label: '★ Chave', count: starredCount },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              aria-pressed={active}
              className={`min-h-8 cursor-pointer rounded-md px-1.5 py-1 font-medium transition ${
                active
                  ? 'bg-[var(--accent-amber)] font-bold text-slate-950'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span>{tab.label}</span>{' '}
              <span
                className={`font-mono text-[0.65rem] ${
                  active ? 'text-slate-950/80' : 'text-[var(--accent-amber)]/85'
                }`}
              >
                ({tab.count})
              </span>
            </button>
          );
        })}
      </div>

      <nav aria-label={`${presentation.folder_plural} do caso`} className="space-y-4">
        {folders.map((folder) => {
          const reviewedInFolder = folder.evidences.filter(
            (e) => evidenceMarks[e.id] !== undefined,
          ).length;
          const allReviewed =
            folder.evidences.length > 0 && reviewedInFolder === folder.evidences.length;

          const visibleEvidences = folder.evidences.filter((ev) => {
            const mark = evidenceMarks[ev.id];
            if (filter === 'pending') return mark === undefined;
            if (filter === 'starred') return mark === 'starred';
            return true;
          });

          return (
            <div
              key={folder.id}
              className={`rounded-xl border p-3.5 transition ${
                folder.is_unlocked
                  ? 'border-[var(--border-subtle)] bg-[var(--surface-inset)]'
                  : 'border-[var(--accent-secondary)]/45 bg-[var(--surface-inset)]/90'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <EraSealGlyph
                    era={presentation.era}
                    unlocked={folder.is_unlocked}
                    className="h-5 w-5 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-mono text-[0.68rem] tracking-widest text-[var(--accent-amber)]/90 uppercase">
                      {folder.code}
                    </p>
                    <h2 className="truncate text-sm font-bold text-[var(--text-primary)]">
                      {folder.title}
                    </h2>
                  </div>
                </div>

                {folder.is_unlocked && folder.evidences.length > 0 && (
                  <span
                    title={`${reviewedInFolder} de ${folder.evidences.length} indícios já lidos ou triados`}
                    className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[0.65rem] font-semibold transition ${
                      allReviewed
                        ? 'border-[var(--accent-amber)]/60 bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-muted)]'
                    }`}
                  >
                    {reviewedInFolder}/{folder.evidences.length}
                  </span>
                )}
              </div>

              {folder.is_unlocked ? (
                visibleEvidences.length === 0 ? (
                  <p className="mt-2.5 text-xs italic text-[var(--text-muted)]">
                    {filter === 'pending'
                      ? 'Todos os indícios deste lacre já foram lidos.'
                      : 'Nenhum item marcado com ★ Chave neste lacre.'}
                  </p>
                ) : (
                  <ul className="mt-3 space-y-1.5 border-t border-[var(--border-subtle)]/70 pt-2.5">
                    {visibleEvidences.map((ev) => {
                      const isSelected =
                        activeView === 'evidence' && selectedEvidenceId === ev.id;
                      const mark = evidenceMarks[ev.id];
                      const isUnread = mark === undefined;
                      return (
                        <li key={ev.id}>
                          <button
                            type="button"
                            onClick={() => onSelectEvidence(ev)}
                            aria-current={isSelected ? 'true' : undefined}
                            className={`flex min-h-11 w-full cursor-pointer items-start gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition ${
                              isSelected
                                ? 'bg-[var(--accent-amber-soft)] text-[var(--text-primary)] ring-1 ring-[var(--accent-amber)]/65'
                                : isUnread
                                  ? 'text-[var(--text-primary)] hover:bg-[var(--surface-elevated)]'
                                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <span className="mt-0.5">
                              <EraEvidenceGlyph era={presentation.era} type={ev.type} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center gap-1.5 font-mono text-[0.66rem] tracking-wider text-[var(--text-muted)]">
                                <span>{ev.code}</span>
                                {isUnread && (
                                  <span
                                    aria-label="Não lido"
                                    title="Ainda não lido"
                                    className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--accent-amber)]"
                                  />
                                )}
                              </span>
                              <span
                                className={`block leading-snug ${
                                  isUnread ? 'font-semibold' : 'font-medium'
                                } ${mark === 'ruled_out' ? 'line-through opacity-55' : ''}`}
                              >
                                {ev.title}
                              </span>
                            </span>
                            <span className="mt-1">
                              <EraMarkGlyph mark={mark} />
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )
              ) : (
                <div className="mt-3 space-y-2.5 border-t border-[var(--border-subtle)]/70 pt-2.5">
                  <p className="text-xs italic text-[var(--text-muted)]">
                    {presentation.locked_folder_notice}
                  </p>
                  <button
                    type="button"
                    onClick={() => onRequestUnlockFolder(folder)}
                    className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[var(--accent-amber)]/55 bg-[var(--accent-amber-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-amber)] transition hover:brightness-110"
                  >
                    <EraSealGlyph era={presentation.era} unlocked={false} className="h-4 w-4" />
                    {presentation.unlock_button_label}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
