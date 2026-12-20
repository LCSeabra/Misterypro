---
description: Regras inegociáveis de segurança anti-spoiler, isolamento server-only, RLS default-deny e Storage privado.
---

# Regra de Segurança Anti-Spoiler (Inegociável)

Aplica-se a toda alteração em `src/`, `supabase/`, `scripts/` e `tests/`.

## 1. Isolamento Físico de Segredos e Bundle
- `src/lib/supabase/admin.ts` **DEVE** manter `import 'server-only';` na primeira linha. Jamais importar `admin.ts` em arquivos com `'use client'` ou utilitários compartilhados com o cliente.
- Nenhum arquivo dentro de `src/**` pode importar arquivos de `cases-data/**` (bloqueado por ESLint `no-restricted-imports`).
- `cases-data/**` nunca pode ficar dentro de `public/`.
- Nunca expor `SUPABASE_SERVICE_ROLE_KEY`, `KIWIFY_WEBHOOK_SECRET`, senhas de caso ou soluções em variáveis `NEXT_PUBLIC_*`.

## 2. Banco de Dados e RLS Default-Deny
- **100% das tabelas** em `public` devem ter `ENABLE ROW LEVEL SECURITY`.
- A tabela `public.case_blueprints` **NUNCA** pode ter policies de `SELECT`, `INSERT`, `UPDATE` ou `DELETE` para `anon` ou `authenticated`. Acesso exclusivo via `service_role` no servidor.
- Nenhuma tabela transacional (`entitlements`, `investigation_sessions`, `session_events`, `profiles`, `case_community_stats`) pode permitir `INSERT`/`UPDATE`/`DELETE` direto do cliente; apenas leitura restrita ao próprio usuário quando previsto em `docs/CONTRACTS.md`.

## 3. Projeção por Lista Branca (`TerminalStateDTO`)
- Todo endpoint que retorna estado do caso ao cliente **DEVE** passar pela função pura `projectTerminalState()` em `src/lib/engine/terminal-projector.ts`.
- Pastas trancadas: omitir `unlock_answers` e retornar `evidences: []`. Se `hidden_until_unlocked === true`, omitir a pasta inteira.
- Dicas não reveladas: retornar `text: null`.
- Bloco `solution`: retornar `resolution: null` enquanto `session.status === 'active'`.
- Qualquer alteração no projector exige manter verde o teste canário `tests/engine/terminal-projector.anti-spoiler.test.ts`.

## 4. Storage Privado e Signed URLs
- O bucket `case-assets` **DEVE** permanecer com `public = false` e sem policies para `anon`/`authenticated`.
- O servidor só gera Signed URLs (`TTL = 3600s`, ou `900s` para o PDF imprimível inicial) após verificar autenticação, posse da sessão (`owner_user_id === user.id`), `entitlement.status === 'active'` e desbloqueio da pasta daquela evidência.

## 5. Anti-Força-Bruta e Anti-Oráculo
- `POST /api/sessions/[sessionId]/unlock`: bloquear com `429 RATE_LIMITED` após 5 tentativas falhas em 60 segundos na mesma sessão (consultando `session_events`).
- `POST /api/sessions/[sessionId]/verdict`: em tentativas erradas (1 e 2 de 3), retornar apenas `matched_count` agregado (`0`, `1` ou `2`) — **nunca** indicar qual campo individual (suspeito, motivo ou prova) acertou ou errou.
- Nunca gravar respostas corretas ou textos secretos em `session_events.payload` nem em mensagens de erro HTTP.
