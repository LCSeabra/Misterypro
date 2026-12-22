'use client';

import { ArrowUpRight } from 'lucide-react';
import type {
  EvidenceDTO,
  EvidenceMarksMap,
  FolderDTO,
  TerminalStateDTO,
} from '@/lib/contracts/terminal-dto.schema';
import type { CasePresentation } from '@/lib/presentation/era-presets';
import {
  EraEvidenceGlyph,
  EraMarkGlyph,
  EraNavGlyph,
  EraSealGlyph,
} from '@/components/terminal/EraGlyphs';

interface InvestigationBoardViewProps {
  folders: FolderDTO[];
  evidenceMarks: EvidenceMarksMap;
  suspects: TerminalStateDTO['verdict_options']['suspects'];
  presentation: CasePresentation;
  hasPreamble: boolean;
  onInspectEvidence: (evidence: EvidenceDTO) => void;
  onSelectSuspects: () => void;
  onRequestUnlockFolder: (folder: FolderDTO) => void;
  onOpenPreamble: () => void;
}

const MEDIEVAL_CANONICAL_HOURS = [
  { name: 'Vésperas', time: '18h30', note: 'Fim do coro vespertino' },
  { name: 'Portaria', time: '20h05', note: 'Movimentação noturna' },
  { name: 'Completas', time: '21h00–21h25', note: 'Ofício final na nave' },
  { name: 'Descoberta', time: '21h35', note: 'Corpo achado no Scriptorium' },
  { name: 'Matinas', time: '03h00', note: 'Prazo da Visitadoria' },
] as const;

export function InvestigationBoardView({
  folders,
  evidenceMarks,
  suspects,
  presentation,
  hasPreamble,
  onInspectEvidence,
  onSelectSuspects,
  onRequestUnlockFolder,
  onOpenPreamble,
}: InvestigationBoardViewProps) {
  const unlockedFolders = folders.filter((f) => f.is_unlocked);
  const lockedFolders = folders.filter((f) => !f.is_unlocked);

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

  const isMedieval = presentation.era === 'medieval';

  return (
    <section
      aria-labelledby="board-heading"
      className="era-panel manuscript-frame space-y-7 rounded-2xl border p-5 sm:p-7"
    >
      {/* Cabeçalho solene da Tábua */}
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-strong)]/80 pb-5">
        <div className="space-y-1">
          <p className="font-mono text-xs font-semibold tracking-[0.24em] text-[var(--accent-amber)] uppercase">
            {isMedieval
              ? 'Mesa Capitular de Inquirição • Quadro Geral'
              : 'Síntese Analítica em Tempo Real'}
          </p>
          <h2 id="board-heading" className="text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            {presentation.board_tab_label}
          </h2>
          <p className="max-w-2xl text-xs leading-relaxed text-[var(--text-muted)]">
            {isMedieval
              ? 'Cruze as horas dos sinos, examine os manuscritos selados, anote suas deduções no Diário flutuante e decifre as charadas gravadas nos lacres da Abadia.'
              : 'Acompanhe seu avanço forense, revise pistas marcadas com ★ e cruze a cronologia com os suspeitos.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-inset)] px-3 py-2 font-mono text-[var(--text-secondary)]">
            <EraSealGlyph era={presentation.era} unlocked={true} className="h-4 w-4" />
            {unlockedFolders.length}/{folders.length} {presentation.folder_plural.toLowerCase()}
          </span>
          <span className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-inset)] px-3 py-2 font-mono text-[var(--text-secondary)]">
            <EraMarkGlyph mark="reviewed" className="h-3.5 w-3.5" />
            {reviewedCount}/{allUnlockedEvidences.length} examinados ({progressPercent}%)
          </span>
          <span className="inline-flex items-center gap-2 rounded-lg border border-[var(--accent-amber)]/50 bg-[var(--accent-amber-soft)] px-3 py-2 font-mono font-semibold text-[var(--accent-amber)]">
            <EraMarkGlyph mark="starred" className="h-3.5 w-3.5" />
            {starredItems.length} chave
          </span>
          {hasPreamble && (
            <button
              type="button"
              onClick={onOpenPreamble}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 py-1.5 font-semibold text-[var(--accent-amber)] hover:border-[var(--accent-amber)]"
            >
              <EraNavGlyph era={presentation.era} kind="preamble" className="h-3.5 w-3.5" />
              Rever {presentation.preamble_button_label}
            </button>
          )}
        </div>
      </header>

      {/* Faixa de Vigílias & Horas Canônicas (exclusiva da Idade Média) */}
      {isMedieval && (
        <div className="riddle-parchment rounded-xl p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="font-mono text-[0.7rem] font-semibold tracking-[0.2em] text-[var(--accent-amber)] uppercase">
              Régua das Vigílias &amp; Sinos da Abadia (14 de Outubro de 1347)
            </p>
            <span className="font-mono text-[0.68rem] text-[var(--text-muted)]">
              Referência de confronto de álibis
            </span>
          </div>
          <ol className="grid gap-2 sm:grid-cols-5">
            {MEDIEVAL_CANONICAL_HOURS.map((slot) => (
              <li
                key={slot.name}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)]/90 px-3 py-2.5"
              >
                <p className="font-mono text-xs font-bold text-[var(--accent-amber)]">{slot.time}</p>
                <p className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">{slot.name}</p>
                <p className="mt-0.5 text-[0.72rem] leading-snug text-[var(--text-muted)]">
                  {slot.note}
                </p>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Mural dos Lacres Selados (acesso direto às charadas!) */}
      {lockedFolders.length > 0 && (
        <div className="space-y-3">
          <h3 className="flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.18em] text-[var(--accent-amber)] uppercase">
            <EraSealGlyph era={presentation.era} unlocked={false} className="h-4 w-4" />
            {isMedieval
              ? `Lacres Sob Sigilo & Charadas Pendentes (${lockedFolders.length})`
              : `Arquivos Trancados (${lockedFolders.length})`}
          </h3>

          <ul className="grid gap-3 md:grid-cols-3">
            {lockedFolders.map((folder) => (
              <li
                key={folder.id}
                className="riddle-parchment flex flex-col justify-between rounded-xl p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <EraSealGlyph era={presentation.era} unlocked={false} className="h-5 w-5" />
                    <span className="font-mono text-xs font-bold tracking-wider text-[var(--accent-amber)] uppercase">
                      {folder.code}
                    </span>
                  </div>
                  <p className="mt-2 text-base font-bold text-[var(--text-primary)]">
                    {folder.title}
                  </p>
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed italic text-[var(--text-secondary)]">
                    “{folder.lock_prompt ?? presentation.locked_folder_notice}”
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onRequestUnlockFolder(folder)}
                  className="mt-4 inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[var(--accent-amber)]/65 bg-[var(--accent-amber-soft)] px-3 py-2 text-xs font-bold text-[var(--accent-amber)] transition hover:bg-[var(--accent-amber)] hover:text-slate-950"
                >
                  Ler charada &amp; {presentation.unlock_submit_label.toLowerCase()}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 1. Pistas-Chave ★ destacadas pelo investigador */}
      <div className="space-y-3">
        <h3 className="flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.18em] text-[var(--accent-amber)] uppercase">
          <EraMarkGlyph mark="starred" className="h-4 w-4" />
          Indícios-Chave Destacados na Mesa
        </h3>

        {starredItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-strong)]/80 bg-[var(--surface-inset)] p-4 text-xs text-[var(--text-muted)]">
            Nenhum indício marcado como <strong>Pista-Chave</strong> ainda. Ao ler um manuscrito ou
            ouvir um depoimento que contradiga um álibi, destaque-o para fixá-lo neste mural.
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {starredItems.map(({ evidence, folderCode }) => (
              <li
                key={evidence.id}
                className="flex flex-col justify-between rounded-xl border border-[var(--accent-amber)]/50 bg-[var(--accent-amber-soft)] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[var(--accent-amber)]">
                      <EraEvidenceGlyph era={presentation.era} type={evidence.type} className="h-3.5 w-3.5" />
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
                  Reabrir indício
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 2. Registro Cronológico das Provas Desbloqueadas */}
      <div className="space-y-3">
        <h3 className="flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.18em] text-[var(--text-secondary)] uppercase">
          <EraNavGlyph era={presentation.era} kind="board" className="h-4 w-4 text-[var(--accent-amber)]" />
          Registro Cronológico dos Indícios Liberados ({allUnlockedEvidences.length})
        </h3>

        <ul className="space-y-2.5">
          {[...datedItems, ...undatedItems].map(({ evidence, folderCode, mark }) => (
            <li
              key={evidence.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-4 py-3 transition hover:border-[var(--border-strong)]"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <span className="mt-1">
                  <EraEvidenceGlyph era={presentation.era} type={evidence.type} className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono font-semibold text-[var(--accent-amber)]">
                      {evidence.code}
                    </span>
                    <span className="font-mono text-[var(--text-muted)]">{folderCode}</span>
                    {evidence.in_world_date && (
                      <span className="font-mono font-medium text-[var(--text-primary)]">
                        {evidence.in_world_date}
                      </span>
                    )}
                    {evidence.origin_label && (
                      <span className="text-[var(--text-muted)]">• {evidence.origin_label}</span>
                    )}
                    {mark === 'starred' && (
                      <span className="rounded border border-[var(--accent-amber)]/45 bg-[var(--accent-amber-soft)] px-2 py-0.5 font-mono text-[0.65rem] font-bold text-[var(--accent-amber)]">
                        ★ PISTA-CHAVE
                      </span>
                    )}
                    {mark === 'reviewed' && (
                      <span className="rounded border border-[#6e8560]/50 bg-[#232f1e]/60 px-2 py-0.5 font-mono text-[0.65rem] text-[#c3d9b5]">
                        EXAMINADO
                      </span>
                    )}
                    {mark === 'ruled_out' && (
                      <span className="rounded border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-[0.65rem] text-[var(--text-muted)]">
                        DESCARTADO
                      </span>
                    )}
                  </div>

                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {evidence.title}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onInspectEvidence(evidence)}
                className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
              >
                Examinar
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* 3. Cruzamento rápido com o Rol de Suspeitos */}
      <div className="space-y-3 border-t border-[var(--border-subtle)] pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.18em] text-[var(--text-secondary)] uppercase">
            <EraNavGlyph era={presentation.era} kind="suspects" className="h-4 w-4 text-[var(--accent-amber)]" />
            {presentation.suspects_tab_label} ({suspects.length})
          </h3>
          <button
            type="button"
            onClick={onSelectSuspects}
            className="cursor-pointer font-mono text-xs font-semibold text-[var(--accent-amber)] underline-offset-4 hover:underline"
          >
            Abrir dossiês completos (álibis &amp; móveis) →
          </button>
        </div>

        <ul className="grid gap-3 sm:grid-cols-2">
          {suspects.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={onSelectSuspects}
                className="flex w-full cursor-pointer items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3 text-left transition hover:border-[var(--accent-amber)]/60"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={s.avatar_signed_url}
                  alt={`Retrato de ${s.name}`}
                  className="h-14 w-14 shrink-0 rounded-lg border border-[var(--border-strong)] object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[var(--text-primary)]">{s.name}</p>
                  <p className="truncate text-xs text-[var(--accent-amber)]">{s.role}</p>
                  {s.declared_alibi && (
                    <p className="mt-1 line-clamp-2 text-[0.72rem] leading-snug text-[var(--text-muted)]">
                      Álibi: {s.declared_alibi}
                    </p>
                  )}
                </div>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
