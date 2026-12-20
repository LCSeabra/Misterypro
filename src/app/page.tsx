import { LoginForm } from '@/components/auth/LoginForm';
import { sanitizeNextPath } from '@/lib/security/safe-redirect';

interface HomePageProps {
  searchParams: Promise<{ next?: string; auth_error?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const safeNext = sanitizeNextPath(params.next, '/agencia');

  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col items-center justify-center gap-10 px-6 py-12 lg:flex-row lg:gap-16">
      <section className="max-w-lg text-center lg:text-left">
        <p className="text-xs font-semibold tracking-[0.28em] text-amber-400 uppercase">
          Arquivo Central • Acesso Criptografado
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-100 sm:text-5xl">
          Agência de Investigação Criminal
        </h1>
        <p className="mt-4 text-base text-slate-300">
          Examine laudos, escute gravações originais, quebre álibis e submeta seu veredito oficial
          no Terminal da Delegacia — otimizado para computador, celular ou Modo Sala/TV.
        </p>
        <ul className="mt-6 space-y-2 text-sm text-slate-400">
          <li>• Progressão por pastas sigilosas com validação exclusiva no servidor</li>
          <li>• Dossiê inicial imprimível em PDF e player de áudio com transcrição</li>
          <li>• Carteira de Detetive com patentes, selos e estatísticas comunitárias</li>
        </ul>
      </section>

      <LoginForm nextPath={safeNext} initialAuthError={params.auth_error ?? null} />
    </main>
  );
}
