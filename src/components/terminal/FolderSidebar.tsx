'use client';

import { useState } from 'react';
import {
  Ban,
  BookOpenCheck,
  CheckCircle2,
  ClipboardList,
  FileText,
  Film,
  FolderOpen,
  Headphones,
  Image as ImageIcon,
  LayoutGrid,
  Lock,
  Star,
  Users,
} from 'lucide-react';
import type {
  EvidenceDTO,
  EvidenceMark,
  EvidenceMarksMap,
  FolderDTO,
} from '@/lib/contracts/terminal-dto.schema';
import type { CasePresentation } from '@/lib/presentation/era-presets';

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

function EvidenceIcon({ type }: { type: EvidenceDTO['type'] }) {
  if (type === 'audio')
    return <Headphones className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />;
  if (type === 'video')
    return <Film className="h-4 w-4 shrink-0 text-sky-300" aria-hidden="true" />;
  if (type === 'testimony')
    return <BookOpenCheck className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />;
  if (type === 'photo')
    return <ImageIcon className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />;
  if (type === 'record')
    return <ClipboardList className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />;
  return <FileText className="h-4 w-4 shrink-0 text-slate-300" aria-hidden="true" />;
}

function MarkBadge({ mark }: { mark: EvidenceMark | undefined }) {
  if (mark === 'starred') {
    return (
      <Star
        className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400"
        aria-label="Pista-Chave"
      />
    );
  }
  if (mark === 'reviewed') {
    return (
      <CheckCircle2
        className="h-3.5 w-3.5 shrink-0 text-emerald-400"
        aria-label="Analisada"
      />
    );
  }
  if (mark === 'ruled_out') {
    return <Ban className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-label="Descartada" />;
  }
  return (
    <span
      title="Ainda não catalogada"
      aria-label="Não catalogada"
      className="h-2 w-2 shrink-0 rounded-full bg-amber-400/70"
    />
  );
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

  return (
    <aside
      aria-label={`${presentation.folder_plural} e ${presentation.evidence_plural.toLowerCase()} do caso`}
      className="era-panel flex flex-col gap-3.5 rounded-2xl border p-4"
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
          <LayoutGrid className="h-4 w-4 shrink-0 text-[var(--accent-amber)]" aria-hidden="true" />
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
          <Users className="h-4 w-4 shrink-0 text-[var(--accent-amber)]" aria-hidden="true" />
          <span>{presentation.suspects_tab_label}</span>
        </button>
      </div>

      {/* Filtro rápido de triagem */}
      <div
        role="group"
        aria-label="Filtrar evidências por triagem"
        className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-1 text-xs"
      >
        {(
          [
            { id: 'all', label: 'Todas' },
            { id: 'pending', label: 'Pendentes' },
            { id: 'starred', label: '★ Chave' },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              aria-pressed={active}
              className={`min-h-8 cursor-pointer rounded-md px-2 py-1 font-medium transition ${
                active
                  ? 'bg-[var(--accent-amber)] font-bold text-slate-950'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <nav aria-label={`${presentation.folder_plural} do caso`} className="space-y-4">
        {folders.map((folder) => {
          const reviewedInFolder = folder.evidences.filter(
            (e) => evidenceMarks[e.id] !== undefined,
          ).length;

          const visibleEvidences = folder.evidences.filter((ev) => {
            const mark = evidenceMarks[ev.id];
            if (filter === 'pending') return mark === undefined;
            if (filter === 'starred') return mark === 'starred';
            return true;
          });

          return (
            <div
              key={folder.id}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  {folder.is_unlocked ? (
                    <FolderOpen className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Lock
                      className="h-4 w-4 shrink-0 text-[var(--accent-amber)]"
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="font-mono text-[0.68rem] tracking-wider text-[var(--text-muted)] uppercase">
                      {folder.code}
                    </p>
                    <h2 className="truncate text-sm font-bold text-[var(--text-primary)]">
                      {folder.title}
                    </h2>
                  </div>
                </div>

                {folder.is_unlocked && folder.evidences.length > 0 && (
                  <span className="shrink-0 rounded bg-[var(--surface-elevated)] px-1.5 py-0.5 font-mono text-[0.65rem] text-[var(--text-muted)]">
                    {reviewedInFolder}/{folder.evidences.length}
                  </span>
                )}
              </div>

              {folder.is_unlocked ? (
                visibleEvidences.length === 0 ? (
                  <p className="mt-2.5 text-xs text-[var(--text-muted)]">
                    Nenhum item corresponde ao filtro atual nesta pasta.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-1.5">
                    {visibleEvidences.map((ev) => {
                      const isSelected =
                        activeView === 'evidence' && selectedEvidenceId === ev.id;
                      const mark = evidenceMarks[ev.id];
                      return (
                        <li key={ev.id}>
                          <button
                            type="button"
                            onClick={() => onSelectEvidence(ev)}
                            aria-current={isSelected ? 'true' : undefined}
                            className={`flex min-h-11 w-full cursor-pointer items-start gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition ${
                              isSelected
                                ? 'bg-[var(--accent-amber-soft)] text-[var(--text-primary)] ring-1 ring-[var(--accent-amber)]/60'
                                : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <span className="mt-0.5">
                              <EvidenceIcon type={ev.type} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block font-mono text-[0.68rem] text-[var(--text-muted)]">
                                {ev.code}
                              </span>
                              <span
                                className={`block leading-snug font-medium ${
                                  mark === 'ruled_out' ? 'line-through opacity-60' : ''
                                }`}
                              >
                                {ev.title}
                              </span>
                            </span>
                            <span className="mt-1">
                              <MarkBadge mark={mark} />
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )
              ) : (
                <div className="mt-3 space-y-2.5">
                  <p className="text-xs text-[var(--text-muted)]">
                    {presentation.locked_folder_notice}
                  </p>
                  <button
                    type="button"
                    onClick={() => onRequestUnlockFolder(folder)}
                    className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-amber-500/50 bg-[var(--accent-amber-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-amber)] transition hover:brightness-110"
                  >
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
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
