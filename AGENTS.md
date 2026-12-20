# AGENTS.md — Constituição do Projeto (Agência de Investigação)

Leia este arquivo antes de qualquer alteração. Ele define as travas arquiteturais inegociáveis para execução determinística por qualquer agente.

## Stack Travada (Não Substituir Nem Adicionar Bibliotecas Concorrentes)
- **Framework:** Next.js 15 (App Router, `src/`, TypeScript `strict`, runtime Node.js para Route Handlers).
- **Estilo & UI:** Tailwind CSS v4 + elementos HTML nativos (`<dialog>`, `<audio>`) + `lucide-react`. Não instalar MUI, Chakra, AntD ou bibliotecas pesadas de componentes.
- **Validação:** `zod` (todos os inputs de API, env vars e manifestos de caso).
- **Backend / Auth / Storage:** Supabase (`@supabase/supabase-js` + `@supabase/ssr`). Auth passwordless duplo: **Código OTP de 6 dígitos** (prioritário para TV/Sala) + **Magic Link** (`/auth/callback`).
- **Gateway de Pagamento:** **Kiwify** (MVP Brasil, HMAC-SHA1) por trás de interface agnóstica preparada para **Lemon Squeezy** (Fase 2 Global).
- **Testes:** `vitest`.

## As 3 Leis Inegociáveis
1. **Proteção Anti-Spoiler no Servidor:** Senhas de desbloqueio, evidências de pastas trancadas, textos de dicas não reveladas, respostas de veredito e URLs de mídia **nunca** trafegam para o navegador antes da liberação autorizada no servidor. Veja `.agents/rules/anti-spoiler-security.md`.
2. **Mutações 100% via Route Handlers:** O navegador nunca executa `INSERT`/`UPDATE`/`DELETE` diretos no Supabase. Toda alteração de sessão, desbloqueio, dica, veredito, pontuação ou entitlement acontece em `src/app/api/**` usando o motor puro em `src/lib/engine/`.
3. **Freeze de Escopo MVP:** Construir somente a arquitetura comum e o Modo Investigador (usando fixture técnica sintética nos Marcos 0–6). Catálogo multi-casos, Modo Mestre (RPG) e Sincronização Multi-Tela via QR Code existem apenas como hooks de schema. Veja `.agents/rules/mvp-scope-and-ui.md`.

## Documentação Canônica (Ler Antes de Implementar)
- Arquitetura, fronteira de confiança e máquina de estados: `ARCHITECTURE.md`
- Schemas SQL, JSON (`CaseBlueprint` vs `TerminalStateDTO`), Endpoints HTTP e Fórmulas: `docs/CONTRACTS.md`
- Regras futuras de autoria de casos (fora dos Marcos 0–6): `docs/CASE_AUTHORING_PLAYBOOK.md`

## Comandos Oficiais de Verificação
Antes de encerrar qualquer tarefa ou marco, todos os comandos abaixo devem sair com código `0`:
- `npm run typecheck` — Checagem estrita TypeScript (`tsc --noEmit`)
- `npm run lint` — ESLint (inclui bloqueio de imports de `cases-data/**` dentro de `src/**`)
- `npm run test` — Suíte Vitest (inclui teste canário anti-spoiler obrigatório)
- `npm run build` — Build de produção Next.js (valida fronteira `server-only`)
