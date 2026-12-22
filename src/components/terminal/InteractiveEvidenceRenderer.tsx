'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookMarked,
  Calculator,
  Check,
  CheckCircle2,
  Eye,
  FlipHorizontal2,
  GripVertical,
  Highlighter,
  Maximize2,
  RotateCcw,
  Search,
} from 'lucide-react';
import type {
  EvidenceDTO,
  InteractiveEvidenceViewDTO,
} from '@/lib/contracts/terminal-dto.schema';
import type { CasePresentation } from '@/lib/presentation/era-presets';

interface InteractiveEvidenceRendererProps {
  evidence: EvidenceDTO;
  view: InteractiveEvidenceViewDTO;
  presentation: CasePresentation;
  onAppendNote: (snippet: string) => void;
  onOpenLightbox: (evidence: EvidenceDTO) => void;
}

function readLocalJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalJson(key: string, value: unknown) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignorar restrições de sessionStorage
  }
}

function NoteActionButton({
  snippet,
  onAppendNote,
}: {
  snippet: string;
  onAppendNote: (snippet: string) => void;
}) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      onClick={() => {
        onAppendNote(snippet);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      }}
      className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--accent-amber)]/50 bg-[var(--accent-amber-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-amber)] transition hover:brightness-110"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          Anotado no Diário!
        </>
      ) : (
        <>
          <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
          + Anotar no Diário
        </>
      )}
    </button>
  );
}

/* ============================================================================
   1. EXPLORADOR DE CENA / PLANTA COM HOTSPOTS CLICÁVEIS
   ============================================================================ */
function SceneHotspotsView({
  evidence,
  view,
  onAppendNote,
  onOpenLightbox,
}: {
  evidence: EvidenceDTO;
  view: Extract<InteractiveEvidenceViewDTO, { kind: 'scene_hotspots' }>;
  onAppendNote: (snippet: string) => void;
  onOpenLightbox: (evidence: EvidenceDTO) => void;
}) {
  const storageKey = `agencia_hotspots_${evidence.id}`;
  const [selectedId, setSelectedId] = useState<string>(view.hotspots[0]?.id ?? '');
  const [visitedIds, setVisitedIds] = useState<string[]>(() => {
    const initial = view.hotspots[0]?.id ? [view.hotspots[0].id] : [];
    return readLocalJson<string[]>(storageKey, initial);
  });

  useEffect(() => {
    const firstId = view.hotspots[0]?.id ?? '';
    setSelectedId(firstId);
    const saved = readLocalJson<string[]>(storageKey, firstId ? [firstId] : []);
    setVisitedIds(saved);
  }, [evidence.id, storageKey, view.hotspots]);

  function handleSelectPin(pinId: string) {
    setSelectedId(pinId);
    setVisitedIds((prev) => {
      if (prev.includes(pinId)) return prev;
      const next = [...prev, pinId];
      writeLocalJson(storageKey, next);
      return next;
    });
  }

  const activePin = view.hotspots.find((h) => h.id === selectedId) ?? view.hotspots[0] ?? null;
  const imageUrl = view.image_signed_url ?? evidence.signed_url;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-4 py-2.5 text-xs">
        <span className="flex items-center gap-2 text-[var(--text-secondary)]">
          <Eye className="h-4 w-4 text-[var(--accent-amber)]" aria-hidden="true" />
          {view.instruction}
        </span>
        <div className="flex items-center gap-2">
          <span className="rounded-md border border-[var(--accent-amber)]/45 bg-[var(--accent-amber-soft)] px-2.5 py-0.5 font-mono font-bold text-[var(--accent-amber)]">
            {visitedIds.length}/{view.hotspots.length} pontos examinados
          </span>
          {evidence.type === 'photo' && (
            <button
              type="button"
              onClick={() => onOpenLightbox(evidence)}
              className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-2.5 py-1 font-semibold text-[var(--text-primary)] hover:border-[var(--accent-amber)]"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              Ampliar
            </button>
          )}
        </div>
      </div>

      {/* Palco Visual Interativo com Pins Numerados (invólucro colado à imagem para precisão exata dos %) */}
      <div className="flex justify-center overflow-hidden rounded-xl border-2 border-[var(--border-strong)] bg-[#06080d] shadow-2xl">
        <div className="relative inline-block max-w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={`${evidence.title} — cena interativa de perícia`}
            className="block h-auto max-h-[58dvh] w-auto max-w-full"
          />

          {view.hotspots.map((pin, idx) => {
            const isSelected = pin.id === activePin?.id;
            const isVisited = visitedIds.includes(pin.id);
            return (
              <button
                key={pin.id}
                type="button"
                onClick={() => handleSelectPin(pin.id)}
                aria-pressed={isSelected}
                aria-label={`Ponto ${idx + 1}: ${pin.label}`}
                style={{ left: `${pin.x_percent}%`, top: `${pin.y_percent}%` }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer focus-visible:outline-none"
              >
                {!isVisited && (
                  <span
                    aria-hidden="true"
                    className="hotspot-ring pointer-events-none absolute inset-0 rounded-full bg-[var(--accent-amber)]"
                  />
                )}
                <span
                  className={`relative flex h-9 w-9 items-center justify-center rounded-full border-2 font-mono text-xs font-extrabold shadow-[0_4px_16px_rgba(0,0,0,0.85)] transition-transform group-hover:scale-110 ${
                    isSelected
                      ? 'scale-115 border-white bg-[var(--accent-amber)] text-slate-950 ring-4 ring-[var(--accent-amber)]/40'
                      : isVisited
                        ? 'border-[var(--accent-amber)]/80 bg-[#121620]/90 text-[var(--accent-amber)]'
                        : 'border-[var(--accent-amber)] bg-[#7c1d18] text-amber-50'
                  }`}
                >
                  {idx + 1}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Barra rápida de seleção de pontos + Cartão de detalhe do ponto ativo */}
      <div className="flex flex-wrap gap-1.5">
        {view.hotspots.map((pin, idx) => {
          const isSelected = pin.id === activePin?.id;
          const isVisited = visitedIds.includes(pin.id);
          return (
            <button
              key={pin.id}
              type="button"
              onClick={() => handleSelectPin(pin.id)}
              className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                isSelected
                  ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <span className="font-mono text-[0.68rem] opacity-80">#{idx + 1}</span>
              <span>{pin.label}</span>
              {isVisited && <Check className="h-3 w-3 text-[var(--accent-amber)]" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      {activePin && (
        <div
          role="region"
          aria-live="polite"
          className="riddle-parchment rounded-xl border border-[var(--accent-amber)]/45 p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[0.68rem] font-bold tracking-widest text-[var(--accent-amber)] uppercase">
                Vestígio Inspecionado • {evidence.code}
              </p>
              <h3 className="mt-0.5 text-lg font-bold text-[var(--text-primary)]">
                {activePin.label}
              </h3>
            </div>
            <NoteActionButton
              snippet={
                activePin.note_snippet ??
                `[${evidence.code} — ${activePin.label}] ${activePin.detail}`
              }
              onAppendNote={onAppendNote}
            />
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
            {activePin.detail}
          </p>
        </div>
      )}

      {view.footer_context && (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
          <strong className="font-mono tracking-wider text-[var(--accent-amber)] uppercase">
            Nota complementar dos autos:{' '}
          </strong>
          {view.footer_context}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   2. ARTEFATO FÍSICO FRENTE & VERSO (GIRO 3D)
   ============================================================================ */
const SURFACE_CLASSES: Record<
  Extract<InteractiveEvidenceViewDTO, { kind: 'flippable_artifact' }>['surface'],
  { card: string; text: string; muted: string; accent: string; border: string; stamp: string }
> = {
  parchment_folio: {
    card: 'bg-gradient-to-br from-[#f2e4c4] via-[#e9d5ac] to-[#d6ba84] border-[#8b5e34] shadow-[inset_0_0_32px_rgba(92,58,24,0.28)]',
    text: 'text-[#23150a]',
    muted: 'text-[#5b3d20]',
    accent: 'text-[#7c1d18]',
    border: 'border-[#96703c]/60',
    stamp: 'border-[#7c1d18] text-[#7c1d18] bg-[#7c1d18]/10',
  },
  wax_letter: {
    card: 'bg-gradient-to-br from-[#efe1c6] via-[#e4cfa9] to-[#cfb383] border-[#7c1d18]/75 shadow-[inset_0_0_30px_rgba(124,29,24,0.18)]',
    text: 'text-[#24140b]',
    muted: 'text-[#593a1f]',
    accent: 'text-[#7c1d18]',
    border: 'border-[#7c1d18]/45',
    stamp: 'border-[#7c1d18] text-[#7c1d18] bg-[#7c1d18]/10',
  },
  thermal_fax: {
    card: 'bg-gradient-to-b from-[#edf3f0] via-[#e3ece8] to-[#d5e2dd] border-[#64748b] font-mono shadow-inner',
    text: 'text-[#0f172a]',
    muted: 'text-[#334155]',
    accent: 'text-[#0f4c5c]',
    border: 'border-[#64748b]/50',
    stamp: 'border-[#b91c1c] text-[#b91c1c] bg-[#b91c1c]/10',
  },
  receipt_stub: {
    card: 'bg-gradient-to-b from-[#faf6e8] to-[#ede6cf] border-dashed border-2 border-[#78716c] font-mono shadow-inner',
    text: 'text-[#1c1917]',
    muted: 'text-[#57534e]',
    accent: 'text-[#9a3412]',
    border: 'border-[#a8a29e]',
    stamp: 'border-[#9a3412] text-[#9a3412] bg-[#9a3412]/10',
  },
  carbon_copy: {
    card: 'bg-gradient-to-br from-[#eceef8] via-[#e1e5f5] to-[#d3daf0] border-[#4338ca]/55 font-mono shadow-inner',
    text: 'text-[#1e1b4b]',
    muted: 'text-[#3730a3]/80',
    accent: 'text-[#312e81]',
    border: 'border-[#6366f1]/45',
    stamp: 'border-[#991b1b] text-[#991b1b] bg-[#991b1b]/10',
  },
};

function FlippableArtifactView({
  evidence,
  view,
  onAppendNote,
}: {
  evidence: EvidenceDTO;
  view: Extract<InteractiveEvidenceViewDTO, { kind: 'flippable_artifact' }>;
  onAppendNote: (snippet: string) => void;
}) {
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    setFlipped(false);
  }, [evidence.id]);

  const theme = SURFACE_CLASSES[view.surface];
  const isMedievalFont = view.surface === 'parchment_folio' || view.surface === 'wax_letter';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <FlipHorizontal2 className="h-4 w-4 text-[var(--accent-amber)]" aria-hidden="true" />
          <span>
            Lado atual:{' '}
            <strong className="text-[var(--accent-amber)]">
              {flipped ? view.back_label : view.front_label}
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <NoteActionButton
            snippet={
              view.note_snippet ??
              `[${evidence.code} — ${flipped ? view.back_heading : view.front_heading}] ${(flipped ? view.back_paragraphs : view.front_paragraphs)[0] ?? ''}`
            }
            onAppendNote={onAppendNote}
          />
          <button
            type="button"
            onClick={() => setFlipped((prev) => !prev)}
            aria-pressed={flipped}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-amber)] px-4 py-2 text-xs font-bold text-slate-950 transition hover:brightness-110"
          >
            <FlipHorizontal2 className="h-4 w-4" aria-hidden="true" />
            {flipped ? `Virar para ${view.front_label}` : `Virar para ${view.back_label}`}
          </button>
        </div>
      </div>

      {/* Palco 3D Frente & Verso */}
      <div className="flip-scene mx-auto max-w-3xl py-1">
        <div
          data-flipped={flipped ? 'true' : 'false'}
          className="flip-card grid"
        >
          {/* FRENTE */}
          <div
            aria-hidden={flipped}
            className={`flip-face flip-face--front col-start-1 row-start-1 rounded-2xl border-2 p-6 sm:p-8 ${theme.card} ${isMedievalFont ? 'font-editorial' : ''}`}
          >
            <div className={`flex flex-wrap items-start justify-between gap-3 border-b pb-4 ${theme.border}`}>
              <div>
                <p className={`text-xs font-bold tracking-[0.16em] uppercase ${theme.accent}`}>
                  {evidence.code} • {view.front_label}
                </p>
                <h3 className={`mt-1 text-xl font-bold sm:text-2xl ${theme.text}`}>
                  {view.front_heading}
                </h3>
              </div>
              {view.front_stamp && (
                <span
                  className={`inline-block -rotate-2 rounded border-2 px-3 py-1 font-mono text-xs font-extrabold tracking-widest uppercase ${theme.stamp}`}
                >
                  {view.front_stamp}
                </span>
              )}
            </div>

            {view.front_meta && view.front_meta.length > 0 && (
              <dl className={`mt-4 grid gap-2.5 border-b pb-4 text-xs sm:grid-cols-2 ${theme.border}`}>
                {view.front_meta.map((item) => (
                  <div key={item.label}>
                    <dt className={`font-bold uppercase opacity-80 ${theme.muted}`}>{item.label}</dt>
                    <dd className={`mt-0.5 font-semibold ${theme.text}`}>{item.value}</dd>
                  </div>
                ))}
              </dl>
            )}

            <div className={`mt-4 space-y-3 text-sm leading-relaxed sm:text-[0.96rem] ${theme.text}`}>
              {view.front_paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>

            <div className={`mt-6 flex justify-end border-t pt-4 ${theme.border}`}>
              <button
                type="button"
                onClick={() => setFlipped(true)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-bold transition hover:opacity-80 ${theme.stamp}`}
              >
                <FlipHorizontal2 className="h-3.5 w-3.5" aria-hidden="true" />
                Examinar o verso ({view.back_label}) →
              </button>
            </div>
          </div>

          {/* VERSO */}
          <div
            aria-hidden={!flipped}
            className={`flip-face flip-face--back col-start-1 row-start-1 rounded-2xl border-2 p-6 sm:p-8 ${theme.card} ${isMedievalFont ? 'font-editorial' : ''}`}
          >
            <div className={`flex flex-wrap items-start justify-between gap-3 border-b pb-4 ${theme.border}`}>
              <div>
                <p className={`text-xs font-bold tracking-[0.16em] uppercase ${theme.accent}`}>
                  {evidence.code} • {view.back_label}
                </p>
                <h3 className={`mt-1 text-xl font-bold sm:text-2xl ${theme.text}`}>
                  {view.back_heading}
                </h3>
              </div>
              <span
                className={`inline-block rounded border px-2.5 py-1 font-mono text-[0.68rem] font-bold tracking-widest uppercase ${theme.stamp}`}
              >
                VERSO DO ARTEFATO
              </span>
            </div>

            <div className={`mt-5 space-y-3.5 text-sm leading-relaxed sm:text-[0.96rem] ${theme.text}`}>
              {view.back_paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>

            {view.back_footnote && (
              <p className={`mt-5 border-t pt-3.5 text-xs italic ${theme.border} ${theme.muted}`}>
                {view.back_footnote}
              </p>
            )}

            <div className={`mt-6 flex justify-start border-t pt-4 ${theme.border}`}>
              <button
                type="button"
                onClick={() => setFlipped(false)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-bold transition hover:opacity-80 ${theme.stamp}`}
              >
                ← Voltar para {view.front_label}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   3. MESA DE AUDITORIA INTERATIVA / TERMINAL CRT / LÁPIDES DE PEDRA
   ============================================================================ */
type AuditRowStatus = 'unchecked' | 'ok' | 'flagged';

function ManualHelperWidget({
  helperTool,
}: {
  helperTool: Extract<InteractiveEvidenceViewDTO, { kind: 'interactive_ledger' }>['helper_tool'];
}) {
  const [ozInput, setOzInput] = useState('');
  const [drExtraInput, setDrExtraInput] = useState('');
  const [crInput, setCrInput] = useState('');

  if (helperTool === 'none') return null;

  if (helperTool === 'oz_to_dr') {
    const oz = Number.parseFloat(ozInput.replace(',', '.')) || 0;
    const dr = Number.parseFloat(drExtraInput.replace(',', '.')) || 0;
    const totalDr = oz * 8 + dr;
    return (
      <div className="rounded-xl border border-[var(--accent-amber)]/45 bg-[var(--surface-inset)] p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold tracking-wider text-[var(--accent-amber)] uppercase">
          <Calculator className="h-4 w-4" aria-hidden="true" />
          Balança Auxiliar da Botica (1 onça = 8 dracmas)
        </div>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <label className="text-xs text-[var(--text-secondary)]">
            Onças
            <input
              type="number"
              inputMode="decimal"
              value={ozInput}
              onChange={(e) => setOzInput(e.target.value)}
              placeholder="Ex.: 2"
              className="mt-1 block min-h-10 w-28 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-panel)] px-3 font-mono text-sm text-[var(--text-primary)]"
            />
          </label>
          <label className="text-xs text-[var(--text-secondary)]">
            + Dracmas extras
            <input
              type="number"
              inputMode="decimal"
              value={drExtraInput}
              onChange={(e) => setDrExtraInput(e.target.value)}
              placeholder="Ex.: 0"
              className="mt-1 block min-h-10 w-28 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-panel)] px-3 font-mono text-sm text-[var(--text-primary)]"
            />
          </label>
          <div className="rounded-lg border border-[var(--accent-amber)]/50 bg-[var(--accent-amber-soft)] px-4 py-2 font-mono text-sm font-bold text-[var(--accent-amber)]">
            = {Number.isFinite(totalDr) ? totalDr : 0} dracmas
          </div>
        </div>
      </div>
    );
  }

  if (helperTool === 'cr_to_brl') {
    const cleaned = crInput.replaceAll('.', '').replace(',', '.');
    const cr = Number.parseFloat(cleaned) || 0;
    const brl = cr / 2750;
    return (
      <div className="rounded-xl border border-emerald-500/45 bg-[#091210] p-4 font-mono">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold tracking-wider text-emerald-300 uppercase">
          <Calculator className="h-4 w-4" aria-hidden="true" />
          Calculadora Plano Real 1994 (CR$ ÷ 2.750 = R$)
        </div>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <label className="text-xs text-emerald-200/80">
            Valor em Cruzeiros Reais (CR$)
            <input
              type="text"
              inputMode="numeric"
              value={crInput}
              onChange={(e) => setCrInput(e.target.value)}
              placeholder="Ex.: 11000"
              className="mt-1 block min-h-10 w-44 rounded-lg border border-emerald-500/50 bg-[#050b09] px-3 text-sm text-emerald-200"
            />
          </label>
          <div className="rounded-lg border border-emerald-400/55 bg-emerald-950/70 px-4 py-2 text-sm font-bold text-emerald-300">
            = R$ {brl.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>
      </div>
    );
  }

  // roman_ref
  return (
    <div className="rounded-xl border border-[var(--accent-amber)]/40 bg-[var(--surface-inset)] p-3.5 text-xs">
      <p className="font-mono font-bold tracking-wider text-[var(--accent-amber)] uppercase">
        Tábua de Algarismos Romanos (Referência)
      </p>
      <div className="mt-2 flex flex-wrap gap-2 font-mono">
        {[
          ['I', '1'],
          ['V', '5'],
          ['X', '10'],
          ['L', '50'],
          ['C', '100'],
          ['D', '500'],
          ['M', '1000'],
        ].map(([sym, val]) => (
          <span
            key={sym}
            className="rounded border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1 text-[var(--text-primary)]"
          >
            <strong className="text-[var(--accent-amber)]">{sym}</strong> = {val}
          </span>
        ))}
      </div>
    </div>
  );
}

function InteractiveLedgerView({
  evidence,
  view,
  onAppendNote,
}: {
  evidence: EvidenceDTO;
  view: Extract<InteractiveEvidenceViewDTO, { kind: 'interactive_ledger' }>;
  onAppendNote: (snippet: string) => void;
}) {
  const storageKey = `agencia_ledger_${evidence.id}`;
  const [statuses, setStatuses] = useState<Record<string, AuditRowStatus>>(() =>
    readLocalJson<Record<string, AuditRowStatus>>(storageKey, {}),
  );
  const [query, setQuery] = useState('');
  const [selectedTabletId, setSelectedTabletId] = useState<string>(view.rows[0]?.id ?? '');

  useEffect(() => {
    setStatuses(readLocalJson<Record<string, AuditRowStatus>>(storageKey, {}));
    setQuery('');
    setSelectedTabletId(view.rows[0]?.id ?? '');
  }, [evidence.id, storageKey, view.rows]);

  function cycleRowStatus(rowId: string) {
    setStatuses((prev) => {
      const cur = prev[rowId] ?? 'unchecked';
      const next: AuditRowStatus =
        cur === 'unchecked' ? 'ok' : cur === 'ok' ? 'flagged' : 'unchecked';
      const updated = { ...prev, [rowId]: next };
      writeLocalJson(storageKey, updated);
      return updated;
    });
  }

  const normalizedQuery = query.trim().toLowerCase();
  const filteredRows = normalizedQuery
    ? view.rows.filter(
        (r) =>
          r.cells.some((c) => c.toLowerCase().includes(normalizedQuery)) ||
          (r.detail_note?.toLowerCase().includes(normalizedQuery) ?? false),
      )
    : view.rows;

  const isCrt = view.style === 'crt_terminal';
  const isStoneTablets = view.style === 'stone_tablets';

  return (
    <div className="space-y-4">
      <div
        className={`rounded-2xl border p-5 ${
          isCrt
            ? 'crt-scanlines border-emerald-500/50 bg-[#06110e] font-mono text-emerald-100 shadow-[inset_0_0_32px_rgba(16,185,129,0.12)]'
            : 'riddle-parchment border-[var(--border-strong)]'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-current/15 pb-3.5">
          <div>
            <p
              className={`font-mono text-[0.7rem] font-bold tracking-[0.18em] uppercase ${
                isCrt ? 'text-emerald-400' : 'text-[var(--accent-amber)]'
              }`}
            >
              {evidence.code} • {isCrt ? 'TERMINAL CRT ATIVO' : 'MESA DE AUDITORIA INTERATIVA'}
            </p>
            <h3 className="mt-1 text-lg font-bold sm:text-xl">{view.banner_title}</h3>
            <p className={`mt-0.5 text-xs ${isCrt ? 'text-emerald-200/75' : 'text-[var(--text-muted)]'}`}>
              {view.banner_subtitle}
            </p>
          </div>

          {!isStoneTablets && (
            <label className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 opacity-60"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filtrar linha ou hora..."
                aria-label="Filtrar registros na tabela"
                className={`min-h-9 w-48 rounded-lg border py-1.5 pr-3 pl-8 text-xs ${
                  isCrt
                    ? 'border-emerald-500/45 bg-[#040a08] text-emerald-200 placeholder:text-emerald-500/60'
                    : 'border-[var(--border-strong)] bg-[var(--surface-inset)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]'
                }`}
              />
            </label>
          )}
        </div>

        {view.meta_badges && view.meta_badges.length > 0 && (
          <dl className="mt-3.5 grid gap-2 text-xs sm:grid-cols-2">
            {view.meta_badges.map((b) => (
              <div
                key={b.label}
                className={`rounded-lg border px-3 py-2 ${
                  isCrt
                    ? 'border-emerald-500/25 bg-emerald-950/35'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-inset)]/80'
                }`}
              >
                <dt className="text-[0.65rem] font-bold tracking-wider uppercase opacity-75">
                  {b.label}
                </dt>
                <dd className="mt-0.5 font-semibold">{b.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {view.context_note && (
          <p
            className={`mt-3.5 rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed ${
              isCrt
                ? 'border-emerald-500/30 bg-emerald-950/25 text-emerald-200/90'
                : 'border-[var(--accent-amber)]/35 bg-[var(--accent-amber-soft)]/50 text-[var(--text-secondary)]'
            }`}
          >
            {view.context_note}
          </p>
        )}

        {/* MODO LÁPIDES DE PEDRA CLICÁVEIS (Caso #001 DOC-10) */}
        {isStoneTablets ? (
          <div className="mt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-5">
              {view.rows.map((row) => {
                const isSelected = row.id === selectedTabletId;
                const status = statuses[row.id] ?? 'unchecked';
                return (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => setSelectedTabletId(row.id)}
                    aria-pressed={isSelected}
                    className={`flex cursor-pointer flex-col items-center rounded-t-3xl rounded-b-lg border-2 px-3 py-4 text-center transition ${
                      isSelected
                        ? 'border-[var(--accent-amber)] bg-gradient-to-b from-[#30241c] to-[#1a130f] shadow-[0_0_24px_rgba(222,162,61,0.22)]'
                        : 'border-[#57453a] bg-gradient-to-b from-[#241c17] to-[#140f0c] hover:border-[var(--accent-amber)]/65'
                    }`}
                  >
                    <span className="font-mono text-[0.66rem] font-bold tracking-widest text-[var(--accent-amber)] uppercase">
                      {row.cells[0]}
                    </span>
                    <span className="font-editorial mt-1.5 text-sm font-bold text-[var(--text-primary)]">
                      {row.cells[1]}
                    </span>
                    <span className="mt-2 rounded bg-black/40 px-2 py-0.5 font-mono text-[0.7rem] text-[var(--text-secondary)]">
                      {row.cells[3] ?? row.cells[2]}
                    </span>
                    {status === 'flagged' && (
                      <span className="mt-1.5 text-[0.65rem] font-bold text-amber-300">
                        ⚠ Marcada
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {(() => {
              const activeTablet =
                view.rows.find((r) => r.id === selectedTabletId) ?? view.rows[0];
              if (!activeTablet) return null;
              const status = statuses[activeTablet.id] ?? 'unchecked';
              return (
                <div className="rounded-xl border border-[var(--accent-amber)]/45 bg-[var(--surface-inset)] p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-[0.68rem] font-bold tracking-widest text-[var(--accent-amber)] uppercase">
                        {activeTablet.cells[0]} • {activeTablet.cells[2]}
                      </p>
                      <h4 className="font-editorial mt-0.5 text-lg font-bold text-[var(--text-primary)]">
                        {activeTablet.cells[1]} — <span className="font-mono text-base text-[var(--accent-amber)]">{activeTablet.cells[3]}</span>
                      </h4>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => cycleRowStatus(activeTablet.id)}
                        className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
                      >
                        {status === 'flagged' ? '⚠ Lápide Marcada' : 'Marcar Lápide'}
                      </button>
                      <NoteActionButton
                        snippet={`[${evidence.code} — ${activeTablet.cells[0]} ${activeTablet.cells[1]}] ${activeTablet.detail_note ?? activeTablet.cells.join(' | ')}`}
                        onAppendNote={onAppendNote}
                      />
                    </div>
                  </div>
                  {activeTablet.detail_note && (
                    <p className="font-editorial mt-3 text-sm leading-relaxed italic text-[var(--text-secondary)]">
                      {activeTablet.detail_note}
                    </p>
                  )}
                </div>
              );
            })()}
          </div>
        ) : (
          /* TABELA INTERATIVA COM CHECKBOX DE AUDITORIA E BARRAS DE DURAÇÃO */
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-current/20 text-[0.68rem] tracking-wider uppercase opacity-75">
                  <th className="py-2 pr-2">Conferir</th>
                  {view.columns.map((col) => (
                    <th key={col} className="px-2 py-2">
                      {col}
                    </th>
                  ))}
                  <th className="py-2 pl-2 text-right">Diário</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-current/10">
                {filteredRows.map((row) => {
                  const st = statuses[row.id] ?? 'unchecked';
                  return (
                    <tr
                      key={row.id}
                      className={`transition-colors ${
                        st === 'flagged'
                          ? isCrt
                            ? 'bg-amber-500/20 text-amber-100'
                            : 'bg-amber-500/15 text-[var(--text-primary)]'
                          : st === 'ok'
                            ? 'opacity-60'
                            : ''
                      }`}
                    >
                      <td className="py-2.5 pr-2 align-middle">
                        <button
                          type="button"
                          onClick={() => cycleRowStatus(row.id)}
                          title="Alternar conferência: Pendente → Bate ✓ → Anomalia ⚠"
                          className={`inline-flex min-h-8 min-w-22 cursor-pointer items-center justify-center gap-1 rounded-md border px-2 py-1 font-mono text-[0.68rem] font-bold transition ${
                            st === 'flagged'
                              ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                              : st === 'ok'
                                ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-300'
                                : 'border-current/25 bg-black/20 opacity-85 hover:opacity-100'
                          }`}
                        >
                          {st === 'flagged' ? (
                            <>
                              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                              Anomalia
                            </>
                          ) : st === 'ok' ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              Confere
                            </>
                          ) : (
                            'Marcar'
                          )}
                        </button>
                      </td>

                      {row.cells.map((cell, idx) => (
                        <td
                          key={idx}
                          className={`px-2 py-2.5 align-middle ${
                            idx === row.cells.length - 1 ? 'font-mono font-bold whitespace-nowrap' : ''
                          }`}
                        >
                          <div>{cell}</div>
                          {idx === 1 && row.duration_bar_percent !== undefined && (
                            <div className="mt-1.5 h-1.5 w-full max-w-52 overflow-hidden rounded-full bg-emerald-950">
                              <div
                                style={{ width: `${Math.max(4, row.duration_bar_percent)}%` }}
                                className="h-full rounded-full bg-emerald-400"
                              />
                            </div>
                          )}
                        </td>
                      ))}

                      <td className="py-2.5 pl-2 text-right align-middle">
                        <button
                          type="button"
                          onClick={() =>
                            onAppendNote(`[${evidence.code}] ${row.cells.join(' | ')}`)
                          }
                          title="Enviar esta linha para o Diário"
                          className="inline-flex min-h-8 cursor-pointer items-center rounded-md border border-current/25 px-2 py-1 font-mono text-[0.68rem] opacity-80 hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)] hover:opacity-100"
                        >
                          + Nota
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Auxiliar manual (Onça->Dracma, CR$->R$, Romanos) */}
      <ManualHelperWidget helperTool={view.helper_tool} />
    </div>
  );
}

/* ============================================================================
   4. BANCADA TÁTIL DE TIRAS / FICHAS VHS REORDENÁVEIS (ZERO SPOILER!)
   ============================================================================ */
function ReorderableStripsView({
  evidence,
  view,
  onAppendNote,
}: {
  evidence: EvidenceDTO;
  view: Extract<InteractiveEvidenceViewDTO, { kind: 'reorderable_strips' }>;
  onAppendNote: (snippet: string) => void;
}) {
  const storageKey = `agencia_strips_${evidence.id}`;
  const defaultIds = view.items.map((item) => item.id);

  const [orderIds, setOrderIds] = useState<string[]>(() => {
    const saved = readLocalJson<string[]>(storageKey, defaultIds);
    const valid =
      saved.length === defaultIds.length && defaultIds.every((id) => saved.includes(id));
    return valid ? saved : defaultIds;
  });
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  useEffect(() => {
    const dIds = view.items.map((i) => i.id);
    const saved = readLocalJson<string[]>(storageKey, dIds);
    const valid = saved.length === dIds.length && dIds.every((id) => saved.includes(id));
    setOrderIds(valid ? saved : dIds);
  }, [evidence.id, storageKey, view.items]);

  const itemMap = new Map(view.items.map((item) => [item.id, item]));
  const orderedItems = orderIds
    .map((id) => itemMap.get(id))
    .filter((item): item is NonNullable<typeof item> => item !== undefined);

  function updateOrder(next: string[]) {
    setOrderIds(next);
    writeLocalJson(storageKey, next);
  }

  function moveItem(from: number, to: number) {
    if (to < 0 || to >= orderIds.length || from === to) return;
    const copy = [...orderIds];
    const [moved] = copy.splice(from, 1);
    if (!moved) return;
    copy.splice(to, 0, moved);
    updateOrder(copy);
  }

  const currentInitials = orderedItems.map((i) => i.initial_char.toUpperCase()).join('');
  const isParchment = view.style === 'parchment_strips';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-4 py-3">
        <div>
          <p className="font-mono text-[0.68rem] font-bold tracking-widest text-[var(--accent-amber)] uppercase">
            Bancada Tátil de Reordenação • {evidence.code}
          </p>
          <h3 className="text-base font-bold text-[var(--text-primary)]">{view.heading}</h3>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">{view.instruction}</p>
        </div>
        <button
          type="button"
          onClick={() => updateOrder(defaultIds)}
          className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Restaurar ordem
        </button>
      </div>

      {/* Lista de Tiras / Fichas Reordenáveis */}
      <ol className="space-y-2.5">
        {orderedItems.map((item, idx) => (
          <li
            key={item.id}
            draggable
            onDragStart={() => setDragIndex(idx)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (dragIndex !== null) {
                moveItem(dragIndex, idx);
                setDragIndex(null);
              }
            }}
            onDragEnd={() => setDragIndex(null)}
            className={`flex items-center gap-3 rounded-xl border-2 px-3.5 py-3 transition ${
              isParchment
                ? 'border-[#8b5e34]/75 bg-gradient-to-r from-[#2c1e14] via-[#241811] to-[#1b120d] shadow-md'
                : 'border-sky-500/40 bg-gradient-to-r from-[#111927] to-[#0b1019] shadow-md'
            } ${dragIndex === idx ? 'opacity-60 ring-2 ring-[var(--accent-amber)]' : ''}`}
          >
            <span
              aria-hidden="true"
              className="hidden cursor-grab text-[var(--text-muted)] sm:inline-flex"
            >
              <GripVertical className="h-4 w-4" />
            </span>

            {/* Coluna vertical alinhada de capitular / inicial */}
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 text-xl font-extrabold ${
                isParchment
                  ? 'font-editorial border-[#9b7236] bg-[#7c1d18]/30 text-[#f5d38c]'
                  : 'font-mono border-[var(--accent-amber)]/75 bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
              }`}
            >
              {item.initial_char}
            </span>

            <div className="min-w-0 flex-1">
              <p
                className={`text-sm leading-snug text-[var(--text-primary)] ${
                  isParchment ? 'font-editorial italic' : 'font-semibold'
                }`}
              >
                {item.primary_text}
              </p>
              {item.secondary_tag && (
                <p className="mt-1 font-mono text-[0.7rem] text-[var(--accent-amber)]/90">
                  {item.secondary_tag}
                </p>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => moveItem(idx, idx - 1)}
                aria-label={`Subir item ${idx + 1}`}
                className="flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:border-[var(--accent-amber)] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={idx === orderedItems.length - 1}
                onClick={() => moveItem(idx, idx + 1)}
                aria-label={`Descer item ${idx + 1}`}
                className="flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:border-[var(--accent-amber)] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </li>
        ))}
      </ol>

      {/* Visor Neutro da Sequência Atual Montada pelo Jogador */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--accent-amber)]/45 bg-[var(--accent-amber-soft)] px-4 py-3">
        <div>
          <p className="font-mono text-[0.68rem] font-bold tracking-widest text-[var(--accent-amber)] uppercase">
            Leitura Vertical das Iniciais (Sua Ordem Atual)
          </p>
          <p className="mt-1 font-mono text-2xl font-extrabold tracking-[0.28em] text-[var(--text-primary)]">
            {currentInitials}
          </p>
        </div>
        <NoteActionButton
          snippet={`[${evidence.code}] Sequência montada na bancada: ${currentInitials}`}
          onAppendNote={onAppendNote}
        />
      </div>
    </div>
  );
}

/* ============================================================================
   5. JORNAL / EDITAL INTERATIVO COM COLUNAS CLICÁVEIS & MARCA-TEXTO
   ============================================================================ */
function InteractiveClippingView({
  evidence,
  view,
  onAppendNote,
}: {
  evidence: EvidenceDTO;
  view: Extract<InteractiveEvidenceViewDTO, { kind: 'interactive_clipping' }>;
  onAppendNote: (snippet: string) => void;
}) {
  const storageKey = `agencia_clipping_${evidence.id}`;
  const [highlightedIds, setHighlightedIds] = useState<string[]>(() =>
    readLocalJson<string[]>(storageKey, []),
  );

  useEffect(() => {
    setHighlightedIds(readLocalJson<string[]>(storageKey, []));
  }, [evidence.id, storageKey]);

  function toggleHighlight(blockId: string) {
    setHighlightedIds((prev) => {
      const next = prev.includes(blockId)
        ? prev.filter((id) => id !== blockId)
        : [...prev, blockId];
      writeLocalJson(storageKey, next);
      return next;
    });
  }

  const isMedieval = view.style === 'medieval_chronicle';

  return (
    <div
      className={`rounded-2xl border-2 p-5 sm:p-7 ${
        isMedieval
          ? 'font-editorial border-[#8b5e34] bg-gradient-to-br from-[#f1e3c4] via-[#e7d4ab] to-[#d4b882] text-[#22140a]'
          : 'border-[#94a3b8] bg-[#f3efe4] text-[#111827]'
      }`}
    >
      {/* Cabeçalho de Jornal / Edital */}
      <header className="border-y-4 border-double border-current/60 py-3 text-center">
        <p className="font-mono text-xs font-bold tracking-[0.22em] uppercase opacity-80">
          {view.masthead}
        </p>
        <p className="mt-1 font-mono text-[0.72rem] opacity-70">{view.edition_meta}</p>
      </header>

      <div className="mt-4 border-b border-current/25 pb-4 text-center">
        <h3 className="text-2xl font-black tracking-tight sm:text-3xl">{view.main_headline}</h3>
        <p className="mt-1.5 text-sm italic opacity-80">{view.subheadline}</p>
      </div>

      {/* Blocos / Colunas clicáveis com Marca-Texto */}
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {view.blocks.map((block) => {
          const isHighlighted = highlightedIds.includes(block.id);
          return (
            <article
              key={block.id}
              className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                isHighlighted
                  ? 'border-amber-600 bg-amber-300/45 shadow-md ring-2 ring-amber-500/50'
                  : 'border-current/20 bg-black/[0.03] hover:border-current/45'
              }`}
            >
              <div>
                <p className="font-mono text-[0.66rem] font-extrabold tracking-widest uppercase opacity-75">
                  {block.kicker}
                </p>
                <h4 className="mt-1 text-base font-extrabold leading-snug">{block.headline}</h4>
                <div className="mt-2.5 space-y-2 text-sm leading-relaxed">
                  {block.paragraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-current/15 pt-3">
                <button
                  type="button"
                  onClick={() => toggleHighlight(block.id)}
                  aria-pressed={isHighlighted}
                  className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[0.7rem] font-bold transition ${
                    isHighlighted
                      ? 'border-amber-700 bg-amber-500 text-slate-950'
                      : 'border-current/30 bg-white/50 text-current hover:bg-amber-200/70'
                  }`}
                >
                  <Highlighter className="h-3.5 w-3.5" aria-hidden="true" />
                  {isHighlighted ? 'Destacado' : 'Marca-texto'}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onAppendNote(
                      block.note_snippet ??
                        `[${evidence.code} — ${block.headline}] ${block.paragraphs[0] ?? ''}`,
                    )
                  }
                  className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border border-current/30 bg-white/50 px-2.5 py-1 font-mono text-[0.7rem] font-bold hover:bg-black/10"
                >
                  <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
                  + Diário
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
   ROTEADOR PRINCIPAL
   ============================================================================ */
export function InteractiveEvidenceRenderer({
  evidence,
  view,
  onAppendNote,
  onOpenLightbox,
}: InteractiveEvidenceRendererProps) {
  switch (view.kind) {
    case 'scene_hotspots':
      return (
        <SceneHotspotsView
          evidence={evidence}
          view={view}
          onAppendNote={onAppendNote}
          onOpenLightbox={onOpenLightbox}
        />
      );
    case 'flippable_artifact':
      return (
        <FlippableArtifactView
          evidence={evidence}
          view={view}
          onAppendNote={onAppendNote}
        />
      );
    case 'interactive_ledger':
      return (
        <InteractiveLedgerView
          evidence={evidence}
          view={view}
          onAppendNote={onAppendNote}
        />
      );
    case 'reorderable_strips':
      return (
        <ReorderableStripsView
          evidence={evidence}
          view={view}
          onAppendNote={onAppendNote}
        />
      );
    case 'interactive_clipping':
      return (
        <InteractiveClippingView
          evidence={evidence}
          view={view}
          onAppendNote={onAppendNote}
        />
      );
  }
}
