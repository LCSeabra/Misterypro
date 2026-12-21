'use client';

import { useId, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Gavel, ShieldAlert, X } from 'lucide-react';
import type {
  SubmitVerdictResponse,
  TerminalStateDTO,
} from '@/lib/contracts/terminal-dto.schema';
import type { CasePresentation } from '@/lib/presentation/era-presets';
import { useNativeModalDialog } from '@/components/terminal/useDialogControl';

interface VerdictDialogProps {
  sessionId: string;
  isOpen: boolean;
  presentation: CasePresentation;
  verdictAttempts: number;
  maxVerdictAttempts: number;
  options: TerminalStateDTO['verdict_options'];
  onClose: () => void;
  onAttemptFailed: (attemptsUsed: number) => void;
}

export function VerdictDialog({
  sessionId,
  isOpen,
  presentation,
  verdictAttempts,
  maxVerdictAttempts,
  options,
  onClose,
  onAttemptFailed,
}: VerdictDialogProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const suspectSelectId = useId();
  const motiveSelectId = useId();
  const evidenceSelectId = useId();

  const [suspectId, setSuspectId] = useState('');
  const [motiveId, setMotiveId] = useState('');
  const [evidenceId, setEvidenceId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  useNativeModalDialog(dialogRef, isOpen, () => {
    setFeedbackError(null);
    onClose();
  });

  const attemptsRemaining = Math.max(0, maxVerdictAttempts - verdictAttempts);
  const useRadioSuspects = options.suspects.length <= 5;
  const useRadioMotives = options.motives.length <= 5;
  const useRadioEvidences = options.eligible_evidences.length <= 5;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedbackError(null);

    if (!suspectId || !motiveId || !evidenceId) {
      setFeedbackError('Selecione o culpado, o motivo e a prova que derruba o álibi.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/sessions/${sessionId}/verdict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          suspect_id: suspectId,
          motive_id: motiveId,
          evidence_id: evidenceId,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setFeedbackError(payload?.error?.message ?? 'Erro ao submeter o veredito.');
        return;
      }

      const data = payload as SubmitVerdictResponse;
      if (data.resolved) {
        dialogRef.current?.close();
        router.push(data.redirect_to);
        router.refresh();
      } else {
        onAttemptFailed(data.attempts_used);
        setFeedbackError(
          `Inconsistência no relatório: ${data.matched_count} de 3 elementos procedem. Restam ${data.attempts_remaining} tentativa(s).`,
        );
      }
    } catch {
      setFeedbackError('Falha de conexão com o servidor ao enviar o veredito.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-400">
              <Gavel className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 id={titleId} className="text-lg font-bold text-slate-100">
                {presentation.verdict_dialog_title}
              </h1>
              <p className="text-xs text-slate-400">
                Tentativas restantes:{' '}
                <strong className="font-mono text-amber-300">
                  {attemptsRemaining} de {maxVerdictAttempts}
                </strong>{' '}
                (-150 pts por erro)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Fechar janela de veredito"
            className="flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-[#191d2b] hover:text-slate-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5" noValidate>
          {/* 1. Culpado */}
          {useRadioSuspects ? (
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-slate-100">
                {presentation.verdict_culprit_question}{' '}
                <span aria-hidden="true" className="text-amber-400">*</span>
              </legend>
              <div className="space-y-2">
                {options.suspects.map((s) => (
                  <label
                    key={s.id}
                    className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm transition ${
                      suspectId === s.id
                        ? 'border-amber-500 bg-amber-500/15 text-amber-100'
                        : 'border-[#2a3045] bg-[#0b0d14] text-slate-200 hover:border-[#404968]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="suspect_id"
                      value={s.id}
                      checked={suspectId === s.id}
                      onChange={() => setSuspectId(s.id)}
                      required
                    />
                    <span>
                      <strong className="block font-semibold">{s.name}</strong>
                      <span className="text-xs text-slate-400">{s.role}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : (
            <div className="space-y-1.5">
              <label htmlFor={suspectSelectId} className="block text-sm font-semibold text-slate-100">
                {presentation.verdict_culprit_question}{' '}
                <span aria-hidden="true" className="text-amber-400">*</span>
              </label>
              <select
                id={suspectSelectId}
                name="suspect_id"
                required
                value={suspectId}
                onChange={(e) => setSuspectId(e.target.value)}
                className="min-h-12 w-full rounded-lg border border-[#3a425e] bg-[#0b0d14] px-3.5 py-2 text-slate-100"
              >
                <option value="">Selecione um suspeito...</option>
                {options.suspects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {s.role}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 2. Motivo */}
          {useRadioMotives ? (
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-slate-100">
                {presentation.verdict_motive_question}{' '}
                <span aria-hidden="true" className="text-amber-400">*</span>
              </legend>
              <div className="space-y-2">
                {options.motives.map((m) => (
                  <label
                    key={m.id}
                    className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm transition ${
                      motiveId === m.id
                        ? 'border-amber-500 bg-amber-500/15 text-amber-100'
                        : 'border-[#2a3045] bg-[#0b0d14] text-slate-200 hover:border-[#404968]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="motive_id"
                      value={m.id}
                      checked={motiveId === m.id}
                      onChange={() => setMotiveId(m.id)}
                      required
                    />
                    <span>{m.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : (
            <div className="space-y-1.5">
              <label htmlFor={motiveSelectId} className="block text-sm font-semibold text-slate-100">
                {presentation.verdict_motive_question}{' '}
                <span aria-hidden="true" className="text-amber-400">*</span>
              </label>
              <select
                id={motiveSelectId}
                name="motive_id"
                required
                value={motiveId}
                onChange={(e) => setMotiveId(e.target.value)}
                className="min-h-12 w-full rounded-lg border border-[#3a425e] bg-[#0b0d14] px-3.5 py-2 text-slate-100"
              >
                <option value="">Selecione o motivo...</option>
                {options.motives.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 3. Prova-chave (apenas provas já desbloqueadas pelo jogador) */}
          {useRadioEvidences ? (
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-slate-100">
                {presentation.verdict_evidence_question}{' '}
                <span aria-hidden="true" className="text-amber-400">*</span>
              </legend>
              <div className="space-y-2">
                {options.eligible_evidences.map((ev) => (
                  <label
                    key={ev.id}
                    className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm transition ${
                      evidenceId === ev.id
                        ? 'border-amber-500 bg-amber-500/15 text-amber-100'
                        : 'border-[#2a3045] bg-[#0b0d14] text-slate-200 hover:border-[#404968]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="evidence_id"
                      value={ev.id}
                      checked={evidenceId === ev.id}
                      onChange={() => setEvidenceId(ev.id)}
                      required
                    />
                    <span>
                      <strong className="font-mono text-xs text-amber-300">{ev.code}</strong> —{' '}
                      {ev.title}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : (
            <div className="space-y-1.5">
              <label htmlFor={evidenceSelectId} className="block text-sm font-semibold text-slate-100">
                {presentation.verdict_evidence_question}{' '}
                <span aria-hidden="true" className="text-amber-400">*</span>
              </label>
              <select
                id={evidenceSelectId}
                name="evidence_id"
                required
                value={evidenceId}
                onChange={(e) => setEvidenceId(e.target.value)}
                className="min-h-12 w-full rounded-lg border border-[#3a425e] bg-[#0b0d14] px-3.5 py-2 text-slate-100"
              >
                <option value="">Selecione a evidência decisiva...</option>
                {options.eligible_evidences.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.code} — {ev.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {feedbackError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-500/40 bg-red-950/50 px-4 py-3 text-sm text-red-200"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
              <span>{feedbackError}</span>
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-3 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="min-h-11 cursor-pointer rounded-lg border border-[#3a425e] px-4 py-2 text-sm font-medium text-slate-300 hover:bg-[#191d2b]"
            >
              Revisar pistas
            </button>
            <button
              type="submit"
              disabled={isSubmitting || attemptsRemaining === 0}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-amber-500 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Gavel className="h-4 w-4" aria-hidden="true" />
              {isSubmitting ? 'Registrando...' : presentation.verdict_submit_label}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
