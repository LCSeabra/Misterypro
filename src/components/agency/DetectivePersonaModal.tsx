'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Dices, ShieldCheck, Sparkles, UserCheck, X } from 'lucide-react';
import type { ProfileSummaryDTO } from '@/lib/contracts/terminal-dto.schema';
import {
  ERA_ACCESSORY_CATALOG,
  ERA_CODENAME_SUGGESTIONS,
  ERA_OUTFIT_CATALOG,
  EYES_OPTIONS,
  FACE_SHAPE_OPTIONS,
  FACIAL_FEATURE_OPTIONS,
  HAIR_COLOR_PALETTE,
  HAIR_STYLE_OPTIONS,
  SKIN_TONE_PALETTE,
  resolveInitialPersonaDraft,
  type AvatarHairColor,
  type AvatarSkinTone,
  type DetectiveAvatar as DetectiveAvatarConfig,
} from '@/lib/presentation/detective-avatar';
import { ERA_PRESENTATION_PRESETS, type CaseEra } from '@/lib/presentation/era-presets';
import { DetectiveAvatar } from '@/components/agency/DetectiveAvatar';
import { useNativeModalDialog } from '@/components/terminal/useDialogControl';

interface DetectivePersonaModalProps {
  era: CaseEra;
  profile: ProfileSummaryDTO;
  isOpen: boolean;
  onClose: () => void;
  onSaved: (updatedProfile: ProfileSummaryDTO) => void;
}

const SKIN_TONES = Object.keys(SKIN_TONE_PALETTE) as AvatarSkinTone[];
const HAIR_COLORS = Object.keys(HAIR_COLOR_PALETTE) as AvatarHairColor[];

export function DetectivePersonaModal({
  era,
  profile,
  isOpen,
  onClose,
  onSaved,
}: DetectivePersonaModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const codenameInputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const codenameId = useId();

  const existingPersona = profile.era_personas[era];
  const [codename, setCodename] = useState('');
  const [avatar, setAvatar] = useState<DetectiveAvatarConfig>(
    () => resolveInitialPersonaDraft(era, existingPersona, profile.base_avatar).avatar,
  );
  const [inheritedBaseTraits, setInheritedBaseTraits] = useState(false);
  const [suggestionIndex, setSuggestionIndex] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useNativeModalDialog(dialogRef, isOpen, onClose);

  useEffect(() => {
    if (!isOpen) return;
    const draft = resolveInitialPersonaDraft(era, profile.era_personas[era], profile.base_avatar);
    setCodename(draft.codename);
    setAvatar(draft.avatar);
    setInheritedBaseTraits(draft.inheritedBaseTraits);
    setErrorMessage(null);
    window.setTimeout(() => codenameInputRef.current?.focus(), 20);
  }, [isOpen, era, profile.era_personas, profile.base_avatar]);

  const presentation = ERA_PRESENTATION_PRESETS[era];
  const outfits = ERA_OUTFIT_CATALOG[era];
  const accessories = ERA_ACCESSORY_CATALOG[era];
  const suggestions = ERA_CODENAME_SUGGESTIONS[era];

  function handleSuggestCodename() {
    const nextName = suggestions[suggestionIndex % suggestions.length] ?? suggestions[0] ?? '';
    setCodename(nextName);
    setSuggestionIndex((prev) => prev + 1);
    if (errorMessage) setErrorMessage(null);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);

    const trimmed = codename.trim();
    if (trimmed.length < 2) {
      setErrorMessage('Escolha um nome ou codinome com pelo menos 2 caracteres.');
      codenameInputRef.current?.focus();
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch('/api/profile/persona', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          era,
          codename: trimmed,
          avatar,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setErrorMessage(payload?.error?.message ?? 'Não foi possível salvar sua identidade.');
        return;
      }

      onSaved(payload.profile as ProfileSummaryDTO);
      dialogRef.current?.close();
    } catch {
      setErrorMessage('Falha de conexão ao gravar sua identidade. Tente novamente.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      data-era={era}
      aria-labelledby={titleId}
      className="dialog-wide"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="flex max-h-[90dvh] flex-col bg-[var(--surface-panel)] text-[var(--text-primary)]">
        {/* Cabeçalho */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--surface-header)] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-500/40 bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]">
              <UserCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-mono text-xs tracking-[0.2em] text-[var(--accent-amber)] uppercase">
                {presentation.era_badge_label} • {presentation.rank_card_heading}
              </p>
              <h1 id={titleId} className="text-xl font-bold text-[var(--text-primary)]">
                {existingPersona ? 'Editar Identidade do Investigador' : 'Forjar Identidade nesta Era'}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Fechar criador de identidade"
            className="flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Corpo rolável com preview fixo à esquerda */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col overflow-hidden" noValidate>
          <div className="grid min-h-0 flex-1 gap-6 overflow-y-auto p-6 lg:grid-cols-[260px_minmax(0,1fr)]">
            {/* Coluna Preview */}
            <div className="flex flex-col items-center gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-5 text-center lg:sticky lg:top-0 lg:self-start">
              <DetectiveAvatar
                era={era}
                avatar={avatar}
                codename={codename || 'Investigador'}
                size="lg"
              />

              <div className="w-full space-y-1 border-t border-[var(--border-subtle)] pt-3">
                <p className="font-mono text-[0.68rem] tracking-[0.2em] text-[var(--accent-amber)] uppercase">
                  {presentation.rank_labels[profile.rank]}
                </p>
                <p className="truncate text-lg font-bold text-[var(--text-primary)]">
                  {codename.trim() || 'Sem codinome ainda'}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  {outfits.find((o) => o.id === avatar.outfit)?.label}
                </p>
              </div>

              {inheritedBaseTraits && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-500/35 bg-[var(--accent-amber-soft)] p-3 text-left text-xs text-[var(--text-secondary)]">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-amber)]" aria-hidden="true" />
                  <span>
                    Reaproveitamos seus traços físicos de outra era. Escolha apenas o codinome e o
                    traje de <strong>{presentation.era_short_label}</strong> (ou ajuste tudo como
                    preferir).
                  </span>
                </div>
              )}
            </div>

            {/* Coluna Controles */}
            <div className="space-y-6">
              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-500/40 bg-red-950/50 px-4 py-3 text-sm text-red-200"
                >
                  {errorMessage}
                </div>
              )}

              {/* 1. Nome / Codinome */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor={codenameId} className="text-sm font-semibold text-[var(--text-primary)]">
                    Nome ou Codinome na Era <span aria-hidden="true" className="text-[var(--accent-amber)]">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleSuggestCodename}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
                  >
                    <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                    Sugerir nome de época
                  </button>
                </div>
                <input
                  ref={codenameInputRef}
                  id={codenameId}
                  name="codename"
                  type="text"
                  maxLength={36}
                  required
                  value={codename}
                  onChange={(e) => {
                    setCodename(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder={`Ex.: ${suggestions[0]}`}
                  className="min-h-12 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-inset)] px-4 py-2.5 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
              </div>

              {/* 2. Tom de Pele */}
              <fieldset className="space-y-2.5">
                <legend className="text-sm font-semibold text-[var(--text-primary)]">
                  Tom de Pele
                </legend>
                <div className="flex flex-wrap gap-2.5">
                  {SKIN_TONES.map((tone) => {
                    const swatch = SKIN_TONE_PALETTE[tone];
                    const selected = avatar.skin_tone === tone;
                    return (
                      <button
                        key={tone}
                        type="button"
                        onClick={() => setAvatar((prev) => ({ ...prev, skin_tone: tone }))}
                        aria-pressed={selected}
                        className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                          selected
                            ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--text-primary)]'
                            : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="h-5 w-5 rounded-full border border-black/50"
                          style={{ backgroundColor: swatch.base }}
                        />
                        {swatch.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* 3. Rosto & Olhar */}
              <div className="grid gap-5 sm:grid-cols-2">
                <fieldset className="space-y-2">
                  <legend className="text-sm font-semibold text-[var(--text-primary)]">
                    Formato de Rosto
                  </legend>
                  <div className="grid grid-cols-3 gap-2">
                    {FACE_SHAPE_OPTIONS.map((opt) => {
                      const selected = avatar.face_shape === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setAvatar((prev) => ({ ...prev, face_shape: opt.id }))}
                          aria-pressed={selected}
                          className={`min-h-10 cursor-pointer rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                            selected
                              ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--text-primary)]'
                              : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <fieldset className="space-y-2">
                  <legend className="text-sm font-semibold text-[var(--text-primary)]">
                    Olhar / Expressão
                  </legend>
                  <div className="grid grid-cols-3 gap-2">
                    {EYES_OPTIONS.map((opt) => {
                      const selected = avatar.eyes === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setAvatar((prev) => ({ ...prev, eyes: opt.id }))}
                          aria-pressed={selected}
                          className={`min-h-10 cursor-pointer rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                            selected
                              ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--text-primary)]'
                              : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              </div>

              {/* 4. Cabelo (Estilo + Cor) */}
              <div className="space-y-4">
                <fieldset className="space-y-2">
                  <legend className="text-sm font-semibold text-[var(--text-primary)]">
                    Estilo de Cabelo
                  </legend>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {HAIR_STYLE_OPTIONS.map((opt) => {
                      const selected = avatar.hair_style === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setAvatar((prev) => ({ ...prev, hair_style: opt.id }))}
                          aria-pressed={selected}
                          className={`min-h-10 cursor-pointer rounded-lg border px-2 py-2 text-xs font-medium transition ${
                            selected
                              ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--text-primary)]'
                              : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <fieldset className="space-y-2">
                  <legend className="text-sm font-semibold text-[var(--text-primary)]">
                    Cor do Cabelo
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {HAIR_COLORS.map((colorKey) => {
                      const swatch = HAIR_COLOR_PALETTE[colorKey];
                      const selected = avatar.hair_color === colorKey;
                      return (
                        <button
                          key={colorKey}
                          type="button"
                          onClick={() => setAvatar((prev) => ({ ...prev, hair_color: colorKey }))}
                          aria-pressed={selected}
                          className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                            selected
                              ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--text-primary)]'
                              : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="h-4 w-4 rounded-full border border-white/20"
                            style={{ backgroundColor: swatch.base }}
                          />
                          {swatch.label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              </div>

              {/* 5. Marca Física */}
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold text-[var(--text-primary)]">
                  Marca Física
                </legend>
                <div className="flex flex-wrap gap-2">
                  {FACIAL_FEATURE_OPTIONS.map((opt) => {
                    const selected = avatar.facial_feature === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAvatar((prev) => ({ ...prev, facial_feature: opt.id }))}
                        aria-pressed={selected}
                        className={`min-h-10 cursor-pointer rounded-lg border px-3 py-2 text-xs font-medium transition ${
                          selected
                            ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--text-primary)]'
                            : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* 6. Traje da Era */}
              <fieldset className="space-y-2.5">
                <legend className="text-sm font-semibold text-[var(--text-primary)]">
                  Traje de {presentation.era_short_label}
                </legend>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {outfits.map((outfit) => {
                    const selected = avatar.outfit === outfit.id;
                    return (
                      <button
                        key={outfit.id}
                        type="button"
                        onClick={() => setAvatar((prev) => ({ ...prev, outfit: outfit.id }))}
                        aria-pressed={selected}
                        className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                          selected
                            ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)]'
                            : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <span className="block text-sm font-semibold text-[var(--text-primary)]">
                          {outfit.label}
                        </span>
                        <span className="mt-0.5 block text-xs text-[var(--text-muted)]">
                          {outfit.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* 7. Acessório de Época */}
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold text-[var(--text-primary)]">
                  Acessório de Época
                </legend>
                <div className="flex flex-wrap gap-2">
                  {accessories.map((acc) => {
                    const selected = avatar.accessory === acc.id;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setAvatar((prev) => ({ ...prev, accessory: acc.id }))}
                        aria-pressed={selected}
                        className={`min-h-10 cursor-pointer rounded-lg border px-3.5 py-2 text-xs font-medium transition ${
                          selected
                            ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--text-primary)]'
                            : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        {acc.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </div>
          </div>

          {/* Rodapé fixo do modal */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--surface-header)] px-6 py-4">
            <p className="text-xs text-[var(--text-muted)]">
              Sua identidade desta era aparecerá na sua {presentation.rank_card_heading}, no Terminal e
              nos Relatórios Oficiais.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="min-h-11 cursor-pointer rounded-lg border border-[var(--border-strong)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
              >
                {existingPersona ? 'Cancelar' : 'Depois'}
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-amber)] px-5 py-2 text-sm font-semibold text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                {isSaving ? 'Salvando identidade...' : 'Confirmar Identidade'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </dialog>
  );
}
