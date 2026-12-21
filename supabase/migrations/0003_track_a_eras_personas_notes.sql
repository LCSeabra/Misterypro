-- ============================================================================
-- 0003_track_a_eras_personas_notes.sql
-- Trilha A: Era ativa, Identidade/Avatar por Era, Era no catálogo e Caderno de Notas
-- ============================================================================
-- Regras mantidas:
--   1. Nenhuma tabela nova sem RLS; privilégios REVOKE INSERT/UPDATE/DELETE intactos.
--   2. Todas as mutações continuam 100% via Route Handlers (service_role + Zod).
--   3. Constraints estritas de integridade e tamanho no Postgres.
-- ============================================================================

-- 1. Preferência de era e identidades de detetive por era em public.profiles
alter table public.profiles
  add column if not exists selected_era text
    check (selected_era is null or selected_era in ('antiquity', 'medieval', 'contemporary')),
  add column if not exists base_avatar jsonb
    check (base_avatar is null or jsonb_typeof(base_avatar) = 'object'),
  add column if not exists era_personas jsonb not null default '{}'::jsonb
    check (jsonb_typeof(era_personas) = 'object');

-- 2. Coluna pública `era` no catálogo de casos (zero segredos; espelha blueprint.era)
alter table public.cases
  add column if not exists era text not null default 'contemporary'
    check (era in ('antiquity', 'medieval', 'contemporary'));

create index if not exists idx_cases_era_status_order
  on public.cases (era, status, season_number, order_index);

-- 3. Caderno de anotações do investigador persistido por sessão (máx. 12.000 chars)
alter table public.investigation_sessions
  add column if not exists investigator_notes text not null default ''
    check (char_length(investigator_notes) <= 12000);
