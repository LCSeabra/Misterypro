# ARCHITECTURE.md — Arquitetura do Sistema (MVP)

Este documento descreve a arquitetura comum da **Agência de Investigação Criminal Interativa**. Toda implementação dos Marcos 0–6 segue exatamente os limites abaixo.

## 1. Visão de Componentes e Fronteira de Confiança

```mermaid
flowchart LR
    subgraph Client["Navegador / Modo Sala TV (Não Confiável)"]
        Login["/ (OTP 6 dígitos + Magic Link)"]
        Agency["/agencia (Carteira + Acesso ao Caso)"]
        Terminal["/terminal/[caseSlug] (Pastas, Provas, Áudio, Dicas, Veredito)"]
        Report["/terminal/[caseSlug]/relatorio (Debriefing + Stats)"]
    end

    subgraph Server["Next.js 15 App Router (Node.js - Confiável)"]
        Middleware["src/middleware.ts (Session Refresh & Route Guard)"]
        ApiSessions["/api/cases & /api/sessions/*"]
        ApiWebhook["/api/webhooks/payment (Kiwify HMAC-SHA1)"]
        Engine["src/lib/engine/* (Funções Puras Testáveis)"]
    end

    subgraph Supabase["Supabase Cloud"]
        Auth["Supabase Auth (Email OTP + PKCE)"]
        DBPublic["Postgres RLS Usuário (profiles, cases, entitlements, investigation_sessions, session_events, case_community_stats)"]
        DBSecret["Postgres Bloqueado: case_blueprints (RLS ON, 0 Policies)"]
        Storage["Storage Privado: case-assets (public = false)"]
    end

    Login --> Auth
    Client --> Middleware
    Agency --> ApiSessions
    Terminal --> ApiSessions
    Report --> ApiSessions
    ApiSessions --> Engine
    ApiSessions --> DBPublic
    ApiSessions -->|"service_role (server-only)"| DBSecret
    ApiSessions -->|"createSignedUrl (somente desbloqueados)"| Storage
    ApiWebhook -->|"service_role (server-only)"| DBPublic
```

## 2. Responsabilidade por Diretório

- `supabase/migrations/` — DDL SQL versionado, RLS, triggers e RPCs atômicas.
- `cases-data/` — Fonte offline de casos e fixture técnica de desenvolvimento (`cases-data/fixture-dev/`). **Proibido importar em `src/`.**
- `scripts/` — Ferramentas CLI offline (`validate-case.ts`, `render-pdfs.ts`, `seed-case.ts`) que validam e enviam casos para o Supabase.
- `src/lib/contracts/` — Schemas Zod compartilhados:
  - `case-blueprint.schema.ts`: estrutura completa do caso (somente servidor e scripts).
  - `terminal-dto.schema.ts`: DTOs públicos projetados (consumidos pelo cliente).
  - `payment-webhook.schema.ts`: contrato normalizado de compra/reembolso.
- `src/lib/supabase/` — Clientes Supabase separados por privilégio:
  - `client.ts`: browser (`NEXT_PUBLIC_SUPABASE_ANON_KEY`).
  - `server.ts`: SSR / Route Handlers no contexto autenticado do usuário.
  - `admin.ts`: `import 'server-only';` usando `SUPABASE_SERVICE_ROLE_KEY`.
- `src/lib/engine/` — Lógica pura determinística (sem I/O), 100% coberta por Vitest:
  - `normalize-answer.ts`
  - `terminal-projector.ts`
  - `evaluate-verdict.ts`
  - `scoring.ts`
- `src/lib/payments/` — Verificadores de assinatura de webhook (`types.ts`, `verify-kiwify.ts`).
- `src/app/api/` — Route Handlers finos que orquestram Auth, Entitlement, Rate Limit, Engine e persistência.
- `src/components/` — Componentes React focados em visualização e acessibilidade (`terminal/` e `agency/`).

## 3. Fluxo Compra Pré-Login + Autenticação Dupla

Um comprador frequentemente paga na Kiwify **antes** de criar conta no Web App. O sistema resolve ambos os cenários sem condição de corrida:

1. **Webhook Kiwify (`order_approved`):**
   - Valida assinatura HMAC-SHA1.
   - Normaliza `buyer_email = lower(trim(email))`.
   - Procura em `public.profiles` se já existe um usuário com esse `email`.
   - Faz `upsert` idempotente em `public.entitlements` por `(source_provider, external_order_id, case_id)` com `status = 'active'` e `user_id` preenchido (se já existir) ou `null` (se ainda não fez login).
2. **Primeiro Login do Comprador (OTP 6 dígitos na TV ou Magic Link no celular):**
   - Ao inserir o registro em `auth.users`, a trigger `public.handle_new_auth_user()` cria automaticamente `public.profiles` (`rank = 'recruta'`) e vincula `entitlements.user_id = new.id` para todo registro com `buyer_email = lower(trim(new.email))`.
   - O comprador já cai em `/agencia` com o caso liberado.
3. **Reembolso / Chargeback (`order_refunded` / `chargedback`):**
   - O webhook marca `entitlements.status = 'revoked'` e `revoked_at = now()`.
   - Todas as chamadas futuras a `/api/sessions/*` validam `status = 'active'` e retornam `403 FORBIDDEN`.

## 4. Máquina de Estados da Sessão (`investigation_sessions.status`)

```mermaid
stateDiagram-v2
    [*] --> active: POST /api/sessions/start (pastas is_initial abertas)
    active --> active: POST /unlock (abre pasta) ou POST /hints (revela dica)
    active --> active: POST /verdict (errado, tentativas < 3 -> retorna matched_count)
    active --> solved: POST /verdict (3/3 corretos -> calcula score, selos, patente e stats)
    active --> closed: POST /verdict (3ª tentativa errada -> final_score = 0, libera debriefing e stats)
    solved --> [*]: Somente leitura (/relatorio)
    closed --> [*]: Somente leitura (/relatorio)
```

## 5. Hooks Estruturais Reservados (Sem UI/Lógica no MVP)

| Expansão Futura (Fase 2) | Hook Já Presente na Arquitetura |
| :--- | :--- |
| **Catálogo & Passes de Temporada** | `cases.season_number`, `cases.order_index`, `cases.status ('published' \| 'coming_soon')`, `entitlements.bundle_code`. |
| **Camada 2 — Modo Mestre (RPG)** | `cases.has_gm_mode`, `entitlements.access_tier ('investigator' \| 'gm' \| 'bundle')`, `investigation_sessions.mode`, `blueprint.gm_layer`. |
| **Sincronização Multi-Tela (QR / Jackbox)** | `investigation_sessions.room_code`, `investigation_sessions.room_sync_enabled` e persistência integral do estado da sala em Postgres (pronto para Supabase Realtime). |
| **Vitrine Global (Lemon Squeezy MoR)** | Interface `PaymentWebhookEvent` em `src/lib/payments/types.ts` desacoplada do handler `POST /api/webhooks/payment`. |
