'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, KeyRound, Mail, MailCheck, ShieldCheck, Tv } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

interface LoginFormProps {
  nextPath: string;
  initialAuthError?: string | null;
}

// Ativado quando o SMTP customizado (Resend) incluir {{ .Token }} nos templates do Supabase Auth
const IS_OTP_CODE_ENABLED = process.env.NEXT_PUBLIC_AUTH_OTP_CODE_ENABLED === 'true';

export function LoginForm({ nextPath, initialAuthError = null }: LoginFormProps) {
  const router = useRouter();
  const emailId = useId();
  const emailHintId = useId();
  const otpId = useId();
  const otpHintId = useId();
  const otpInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<'email' | 'sent'>('email');
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    initialAuthError === 'link_invalido'
      ? 'O link de acesso expirou ou já foi utilizado. Solicite um novo acesso abaixo.'
      : null,
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  useEffect(() => {
    if (step === 'sent' && IS_OTP_CODE_ENABLED) {
      otpInputRef.current?.focus();
    }
  }, [step]);

  async function requestMagicAccess(targetEmail: string) {
    const normalizedEmail = targetEmail.trim().toLowerCase();
    const supabase = createSupabaseBrowserClient();
    const callbackUrl = new URL('/auth/callback', window.location.origin);
    if (nextPath && nextPath !== '/agencia') {
      callbackUrl.searchParams.set('next', nextPath);
    }

    const { error } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: {
        emailRedirectTo: callbackUrl.toString(),
        shouldCreateUser: true,
      },
    });

    if (error) {
      throw error;
    }
  }

  async function handleRequestSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setErrorMessage('Informe um endereço de e-mail válido.');
      return;
    }

    setIsSubmitting(true);
    try {
      await requestMagicAccess(trimmed);
      setEmail(trimmed);
      setStep('sent');
      setCooldownSeconds(60);
      setStatusMessage(
        IS_OTP_CODE_ENABLED
          ? 'Código de 6 dígitos e link de acesso enviados. Verifique sua caixa de entrada ou spam.'
          : 'Link de acesso enviado. Abra o e-mail neste mesmo navegador para entrar.',
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Não foi possível enviar o acesso agora. Tente novamente em instantes.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleVerifyOtp(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);

    const cleanedCode = otpCode.replace(/\D/g, '');
    if (cleanedCode.length !== 6) {
      setErrorMessage('Digite exatamente os 6 números recebidos por e-mail.');
      otpInputRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.verifyOtp({
        email,
        token: cleanedCode,
        type: 'email',
      });

      if (error) {
        setErrorMessage('Código inválido ou expirado. Confira os 6 dígitos ou solicite outro.');
        otpInputRef.current?.focus();
        return;
      }

      router.replace(nextPath);
      router.refresh();
    } catch {
      setErrorMessage('Falha ao validar o código. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResend() {
    if (cooldownSeconds > 0 || isSubmitting) return;
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await requestMagicAccess(email);
      setCooldownSeconds(60);
      setStatusMessage(
        IS_OTP_CODE_ENABLED
          ? 'Novo código de 6 dígitos e link enviados para o seu e-mail.'
          : 'Novo link de acesso enviado para o seu e-mail.',
      );
    } catch {
      setErrorMessage('Não foi possível reenviar agora. Aguarde alguns instantes.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-panel)]/95 p-6 shadow-2xl backdrop-blur sm:p-8">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-500/35 bg-amber-500/12 text-amber-400">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <p className="font-mono text-xs font-semibold tracking-[0.2em] text-amber-400 uppercase">
            Credencial do Arquivo
          </p>
          <h2 className="font-editorial text-xl font-bold text-slate-100">
            Entrar na Agência
          </h2>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-red-500/40 bg-red-950/50 px-4 py-3 text-sm text-red-200"
        >
          {errorMessage}
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="mb-5 rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-200"
        >
          {statusMessage}
        </div>
      )}

      {step === 'email' ? (
        <form onSubmit={handleRequestSubmit} className="space-y-5" noValidate>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={emailId} className="text-sm font-medium text-slate-200">
              E-mail do comprador <span aria-hidden="true" className="text-amber-400">*</span>
            </label>
            <p id={emailHintId} className="text-xs text-slate-400">
              Use o mesmo e-mail cadastrado na compra para liberar seu dossiê automaticamente.
            </p>
            <div className="relative mt-1">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id={emailId}
                name="email"
                type="email"
                required
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                aria-describedby={emailHintId}
                aria-invalid={errorMessage ? 'true' : undefined}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="detetive@exemplo.com"
                className="min-h-12 w-full rounded-lg border border-[#3a425e] bg-[#0b0d14] py-3 pr-4 pl-11 text-slate-100 placeholder:text-slate-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-12 w-full cursor-pointer rounded-lg bg-amber-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting
              ? 'Enviando acesso...'
              : IS_OTP_CODE_ENABLED
                ? 'Receber código de acesso'
                : 'Enviar link de acesso'}
          </button>

          <div className="flex items-start gap-2.5 rounded-lg border border-[#2a3045] bg-[#0b0d14] p-3.5 text-xs text-slate-400">
            <Tv className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            {IS_OTP_CODE_ENABLED ? (
              <p>
                <strong className="text-slate-200">Ideal para Modo Sala/TV:</strong> você recebe um{' '}
                <span className="text-slate-200">código de 6 dígitos</span> para digitar aqui na TV
                ou um <span className="text-slate-200">link direto</span> para entrar com um toque.
              </p>
            ) : (
              <p>
                <strong className="text-slate-200">Acesso sem senha:</strong> enviaremos um link
                seguro de uso único para o seu e-mail. Basta clicar para entrar diretamente.
              </p>
            )}
          </div>
        </form>
      ) : IS_OTP_CODE_ENABLED ? (
        <form onSubmit={handleVerifyOtp} className="space-y-5" noValidate>
          <div className="rounded-lg border border-[#2a3045] bg-[#0b0d14] px-4 py-3 text-sm text-slate-300">
            E-mail selecionado: <strong className="text-slate-100">{email}</strong>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={otpId} className="text-sm font-medium text-slate-200">
              Código OTP de 6 dígitos <span aria-hidden="true" className="text-amber-400">*</span>
            </label>
            <p id={otpHintId} className="text-xs text-slate-400">
              Digite os 6 números enviados ao seu e-mail (ou clique no link direto no mesmo dispositivo).
            </p>
            <div className="relative mt-1">
              <KeyRound
                className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                ref={otpInputRef}
                id={otpId}
                name="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="done"
                maxLength={6}
                pattern="[0-9]{6}"
                required
                aria-describedby={otpHintId}
                aria-invalid={errorMessage ? 'true' : undefined}
                value={otpCode}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 6);
                  setOtpCode(digitsOnly);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="000000"
                className="min-h-13 w-full rounded-lg border border-[#3a425e] bg-[#0b0d14] py-3 pr-4 pl-11 font-mono text-2xl tracking-[0.45em] text-amber-300 placeholder:text-slate-600"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-12 w-full cursor-pointer rounded-lg bg-amber-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Validando credencial...' : 'Entrar no Terminal da Agência'}
          </button>

          <div className="flex items-center justify-between gap-3 pt-1 text-sm">
            <button
              type="button"
              onClick={() => {
                setStep('email');
                setOtpCode('');
                setErrorMessage(null);
                setStatusMessage(null);
              }}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-slate-400 hover:text-slate-100"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Trocar e-mail
            </button>

            <button
              type="button"
              disabled={cooldownSeconds > 0 || isSubmitting}
              onClick={handleResend}
              className="min-h-11 cursor-pointer font-medium text-amber-400 hover:text-amber-300 disabled:cursor-not-allowed disabled:text-slate-500"
            >
              {cooldownSeconds > 0 ? `Reenviar em ${cooldownSeconds}s` : 'Reenviar código'}
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-lg border border-amber-500/35 bg-amber-500/10 p-4">
            <MailCheck className="mt-0.5 h-6 w-6 shrink-0 text-amber-400" aria-hidden="true" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold text-slate-100">Verifique sua caixa de entrada</p>
              <p className="text-slate-300">
                Enviamos um link de acesso direto para{' '}
                <strong className="text-amber-200">{email}</strong>. Clique no link do e-mail para
                entrar automaticamente na Agência.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1 text-sm">
            <button
              type="button"
              onClick={() => {
                setStep('email');
                setErrorMessage(null);
                setStatusMessage(null);
              }}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-slate-400 hover:text-slate-100"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Trocar e-mail
            </button>

            <button
              type="button"
              disabled={cooldownSeconds > 0 || isSubmitting}
              onClick={handleResend}
              className="min-h-11 cursor-pointer font-medium text-amber-400 hover:text-amber-300 disabled:cursor-not-allowed disabled:text-slate-500"
            >
              {cooldownSeconds > 0 ? `Reenviar em ${cooldownSeconds}s` : 'Reenviar link'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
