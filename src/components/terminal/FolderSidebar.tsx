'use client';

import {
  ClipboardList,
  FileText,
  FolderOpen,
  Headphones,
  Image as ImageIcon,
  Lock,
  Users,
} from 'lucide-react';
import type { EvidenceDTO, FolderDTO } from '@/lib/contracts/terminal-dto.schema';
import type { CasePresentation } from '@/lib/presentation/era-presets';

interface FolderSidebarProps {
  folders: FolderDTO[];
  presentation: CasePresentation;
  activeView: 'evidence' | 'suspects';
  selectedEvidenceId: string | null;
  onSelectEvidence: (evidence: EvidenceDTO) => void;
  onSelectSuspects: () => void;
  onRequestUnlockFolder: (folder: FolderDTO) => void;
}

function EvidenceIcon({ type }: { type: EvidenceDTO['type'] }) {
  if (type === 'audio') return <Headphones className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />;
  if (type === 'photo') return <ImageIcon className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />;
  if (type === 'record') return <ClipboardList className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />;
  return <FileText className="h-4 w-4 shrink-0 text-slate-300" aria-hidden="true" />;
}

export function FolderSidebar({
  folders,
  presentation,
  activeView,
  selectedEvidenceId,
  onSelectEvidence,
  onSelectSuspects,
  onRequestUnlockFolder,
}: FolderSidebarProps) {
  return (
    <aside
      aria-label={`${presentation.folder_plural} e ${presentation.evidence_plural.toLowerCase()} do caso`}
      className="era-panel flex flex-col gap-4 rounded-2xl border p-4"
    >
      <button
        type="button"
        onClick={onSelectSuspects}
        aria-current={activeView === 'suspects' ? 'page' : undefined}
        className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm font-semibold transition ${
          activeView === 'suspects'
            ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
            : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
        }`}
      >
        <Users className="h-4 w-4 shrink-0 text-[var(--accent-amber)]" aria-hidden="true" />
        <span>{presentation.suspects_tab_label}</span>
      </button>

      <nav aria-label={`${presentation.folder_plural} do caso`} className="space-y-4">
        {folders.map((folder) => (
          <div
            key={folder.id}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {folder.is_unlocked ? (
                  <FolderOpen className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                ) : (
                  <Lock className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                )}
                <div>
                  <p className="font-mono text-[0.7rem] tracking-wider text-slate-400 uppercase">
                    {folder.code}
                  </p>
                  <h2 className="text-sm font-bold text-slate-100">{folder.title}</h2>
                </div>
              </div>
            </div>

            {folder.is_unlocked ? (
              <ul className="mt-3 space-y-1.5">
                {folder.evidences.map((ev) => {
                  const isSelected =
                    activeView === 'evidence' && selectedEvidenceId === ev.id;
                  return (
                    <li key={ev.id}>
                      <button
                        type="button"
                        onClick={() => onSelectEvidence(ev)}
                        aria-current={isSelected ? 'true' : undefined}
                        className={`flex min-h-11 w-full cursor-pointer items-start gap-2.5 rounded-md px-3 py-2 text-left text-sm transition ${
                          isSelected
                            ? 'bg-[var(--accent-amber-soft)] text-[var(--text-primary)] ring-1 ring-[var(--accent-amber)]/60'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span className="mt-0.5">
                          <EvidenceIcon type={ev.type} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-mono text-[0.7rem] text-slate-400">
                            {ev.code}
                          </span>
                          <span className="block leading-snug font-medium">{ev.title}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="mt-3 space-y-2.5">
                <p className="text-xs text-slate-400">
                  {presentation.locked_folder_notice}
                </p>
                <button
                  type="button"
                  onClick={() => onRequestUnlockFolder(folder)}
                  className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20"
                >
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  {presentation.unlock_button_label}
                </button>
              </div>
            )}
          </div>
        ))}
      </nav>
    </aside>
  );
}
