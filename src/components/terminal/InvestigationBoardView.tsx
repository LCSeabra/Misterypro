'use client';

import { ArrowUpRight, CheckCircle2, Clock, FolderOpen, MapPin, Star, Users } from 'lucide-react';
import type {
  EvidenceDTO,
  EvidenceMarksMap,
  FolderDTO,
  TerminalStateDTO,
} from '@/lib/contracts/terminal-dto.schema';
import type { CasePresentation } from '@/lib/presentation/era-presets';

interface InvestigationBoardViewProps {
  folders: FolderDTO[];
  evidenceMarks: EvidenceMarksMap;
  suspects: TerminalStateDTO['verdict_options']['suspects'];
  presentation: CasePresentation;
  onInspectEvidence: (evidence: EvidenceDTO) => void;
}

export function InvestigationBoardView({
  folders,
  evidenceMarks,
  suspects,
  presentation,
  onInspectEvidence,
}: InvestigationBoardViewProps) {
  const unlockedFolders = folders.filter((f) => f.is_unlocked);
  const allUnlockedEvidences = unlockedFolders.flatMap((folder) =>
    folder.evidences.map((ev) => ({
      evidence: ev,
      folderCode: folder.code,
      mark: evidenceMarks[ev.id] ?? null,
    })),
  );

  const reviewedCount = allUnlockedEvidences.filter((item) => item.mark !== null).length;
  const starredItems = allUnlockedEvidences.filter((item) => item.mark === 'starred');
  const datedItems = allUnlockedEvidences.filter((item) => Boolean(item.evidence.in_world_date));
  const undatedItems = allUnlockedEvidences.filter((item) => !item.evidence.in_world_date);

  const progressPercent =
    allUnlockedEvidences.length > 0
      ? Math.round((reviewedCount / allUnlockedEvidences.length) * 100)
      : 0;

  return (
    <section
      aria-labelledby="board-heading"
      className="era-panel space-y-6 rounded-2xl border p-5 sm:p-6"
    >
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <p className="font-mono text-xs tracking-[0.2em] text-[var(--accent-amber)] uppercase">
            Síntese Analítica em Tempo Real
          </p>
          <h2 id="board-heading" className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
            {presentation.board_tab_label}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-2 font-mono text-[var(--text-secondary)]">
            <FolderOpen className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            {unlockedFolders.length}/{folders.length} {presentation.folder_plural.toLowerCase()}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-2 font-mono text-[var(--text-secondary)]">
            <CheckCircle2 className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            {reviewedCount}/{allUnlockedEvidences.length} catalogadas ({progressPercent}%)
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-[var(--accent-amber-soft)] px-3 py-2 font-mono font-semibold text-[var(--accent-amber)]">
            <Star className="h-3.5 w-3.5" aria-hidden="true" />
            {starredItems.length} pista(s)-chave
          </span>
        </div>
      </header>

      {/* 1. Pistas-Chave ★ destacadas pelo investigador */}
      <div className="space-y-3">
        <h3 className="flex items-center gap-2 font-mono text-xs font-semibold tracking-wider text-[var(--accent-amber)] uppercase">
          <Star className="h-4 w-4" aria-hidden="true" />
          Pistas-Chave Destacadas (★)
        </h3>

        {starredItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--surface-inset)] p-4 text-xs text-[var(--text-muted)]">
            Nenhuma evidência marcada com <strong>★ Pista-Chave</strong> ainda. Ao examinar uma
            prova importante, marque-a com ★ para fixá-la neste mural.
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {starredItems.map(({ evidence, folderCode }) => (
              <li
                key={evidence.id}
                className="flex flex-col justify-between rounded-xl border border-amber-500/45 bg-[var(--accent-amber-soft)] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[var(--accent-amber)]">
                      {evidence.code} • {folderCode}
                    </span>
                    {evidence.in_world_date && (
                      <span className="font-mono text-[0.7rem] text-[var(--text-secondary)]">
                        {evidence.in_world_date}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-[var(--text-primary)]">
                    {evidence.title}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-[var(--text-secondary)]">
                    {evidence.summary}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onInspectEvidence(evidence)}
                  className="mt-3 inline-flex min-h-9 cursor-pointer items-center gap-1 self-start rounded-md bg-[var(--accent-amber)] px-3 py-1 text-xs font-bold text-slate-950 hover:brightness-110"
                >
                  Reabrir prova
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 2. Cronologia das Provas Datadas */}
      <div className="space-y-3">
        <h3 className="flex items-center gap-2 font-mono text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
          <Clock className="h-4 w-4 text-[var(--accent-amber)]" aria-hidden="true" />
          Registro Cronológico &amp; Origem das Provas Desbloqueadas
        </h3>

        <ul className="space-y-2.5">
          {[...datedItems, ...undatedItems].map(({ evidence, folderCode, mark }) => (
            <li
              key={evidence.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-4 py-3"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono font-semibold text-[var(--accent-amber)]">
                    {evidence.code}
                  </span>
                  <span className="font-mono text-[var(--text-muted)]">{folderCode}</span>
                  {evidence.in_world_date && (
                    <span className="inline-flex items-center gap-1 font-mono font-medium text-[var(--text-primary)]">
                      <Clock className="h-3 w-3 text-[var(--accent-amber)]" aria-hidden="true" />
                      {evidence.in_world_date}
                    </span>
                  )}
                  {evidence.origin_label && (
                    <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      {evidence.origin_label}
                    </span>
                  )}
                  {mark === 'starred' && (
                    <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[0.68rem] font-bold text-amber-300">
                      ★ PISTA-CHAVE
                    </span>
                  )}
                  {mark === 'reviewed' && (
                    <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[0.68rem] text-emerald-300">
                      ✓ ANALISADA
                    </span>
                  )}
                  {mark === 'ruled_out' && (
                    <span className="rounded bg-slate-500/20 px-2 py-0.5 font-mono text-[0.68rem] text-slate-400">
                      ✕ DESCARTADA
                    </span>
                  )}
                </div>

                <p className="text-sm font-semibold text-[var(--text-primary)]">{evidence.title}</p>
              </div>

              <button
                type="button"
                onClick={() => onInspectEvidence(evidence)}
                className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
              >
                Examinar
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* 3. Cruzamento rápido com os Suspeitos */}
      <div className="space-y-3 border-t border-[var(--border-subtle)] pt-5">
        <h3 className="flex items-center gap-2 font-mono text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
          <Users className="h-4 w-4 text-[var(--accent-amber)]" aria-hidden="true" />
          {presentation.suspects_tab_label} ({suspects.length})
        </h3>
        <ul className="grid gap-3 sm:grid-cols-2">
          {suspects.map((s) => (
            <li
              key={s.id}
              className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={s.avatar_signed_url}
                alt={`Retrato de ${s.name}`}
                className="h-12 w-12 shrink-0 rounded-lg border border-[var(--border-strong)] object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[var(--text-primary)]">{s.name}</p>
                <p className="truncate text-xs text-[var(--accent-amber)]">{s.role}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
