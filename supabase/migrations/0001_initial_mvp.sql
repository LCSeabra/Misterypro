-- ============================================================================
-- 0001_initial_mvp.sql
-- Agência de Investigação Criminal Interativa — Schema MVP + Hooks Futuros
-- ============================================================================
-- Regras de segurança aplicadas:
--   1. RLS ativado em 100% das tabelas em public.
--   2. public.case_blueprints sem policies + REVOKE ALL para anon/authenticated.
--   3. Todas as policies usam `(select auth.uid())` e cláusula `to authenticated|anon`.
--   4. Todas as FKs indexadas.
--   5. Funções SECURITY DEFINER com `set search_path = ''` e EXECUTE revogado de PUBLIC/anon/authenticated.
--   6. Bucket privado `case-assets` (`public = false`) sem policies públicas.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PERFIS & CARTEIRA DE DETETIVE
-- ----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  rank text not null default 'recruta'
    check (rank in ('recruta', 'investigador', 'detetive_senior', 'inspetor')),
  cases_solved_count int not null default 0 check (cases_solved_count >= 0),
  total_score int not null default 0 check (total_score >= 0),
  badges text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_profiles_email on public.profiles (email);

-- ----------------------------------------------------------------------------
-- 2. CATÁLOGO PÚBLICO DE CASOS (Zero segredos aqui)
-- ----------------------------------------------------------------------------
create table public.cases (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  code text not null unique,
  title text not null,
  subtitle text not null,
  synopsis text not null,
  difficulty text not null check (difficulty in ('facil', 'medio', 'dificil')),
  estimated_minutes int not null default 90 check (estimated_minutes > 0),
  cover_image_url text,
  status text not null default 'draft'
    check (status in ('draft', 'published', 'coming_soon')),
  season_number int not null default 1 check (season_number >= 1), -- [HOOK FUTURO: Temporadas]
  order_index int not null default 1 check (order_index >= 1),     -- [HOOK FUTURO: Catálogo]
  has_gm_mode boolean not null default false,                      -- [HOOK FUTURO: Modo Mestre RPG]
  created_at timestamptz not null default now()
);

create index idx_cases_status_order on public.cases (status, season_number, order_index);

-- ----------------------------------------------------------------------------
-- 3. BLUEPRINTS SECRETOS DOS CASOS (ACESSO EXCLUSIVO SERVICE_ROLE)
-- ----------------------------------------------------------------------------
create table public.case_blueprints (
  case_id uuid primary key references public.cases(id) on delete cascade,
  version int not null default 1 check (version >= 1),
  blueprint jsonb not null,
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 4. DIREITOS DE ACESSO / COMPRAS (Suporta compra ANTES do primeiro login)
-- ----------------------------------------------------------------------------
create table public.entitlements (
  id uuid primary key default gen_random_uuid(),
  buyer_email text not null check (buyer_email = lower(trim(buyer_email))),
  user_id uuid references auth.users(id) on delete set null,
  case_id uuid not null references public.cases(id) on delete cascade,
  access_tier text not null default 'investigator'                  -- [HOOK FUTURO: 'gm' | 'bundle']
    check (access_tier in ('investigator', 'gm', 'bundle')),
  bundle_code text,                                                -- [HOOK FUTURO: Passe de Temporada]
  status text not null default 'active'
    check (status in ('active', 'revoked')),
  source_provider text not null,                                   -- 'kiwify' | 'lemon_squeezy' | 'manual_seed'
  external_order_id text not null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique (source_provider, external_order_id, case_id)
);

create index idx_entitlements_user_id on public.entitlements (user_id);
create index idx_entitlements_buyer_email on public.entitlements (buyer_email);
create index idx_entitlements_case_id on public.entitlements (case_id);

-- ----------------------------------------------------------------------------
-- 5. SESSÕES DE INVESTIGAÇÃO (Progresso do Jogador/Grupo)
-- ----------------------------------------------------------------------------
create table public.investigation_sessions (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null default 'investigator'                        -- [HOOK FUTURO: 'gm']
    check (mode in ('investigator', 'gm')),
  room_code char(6) unique,                                        -- [HOOK FUTURO: Multi-tela QR Code]
  room_sync_enabled boolean not null default false,                -- [HOOK FUTURO: Multi-tela Realtime]
  status text not null default 'active'
    check (status in ('active', 'solved', 'closed')),
  unlocked_folder_ids text[] not null default '{}',
  revealed_hint_ids text[] not null default '{}',
  wrong_unlock_attempts int not null default 0 check (wrong_unlock_attempts >= 0),
  verdict_attempts int not null default 0 check (verdict_attempts >= 0),
  final_score int check (final_score is null or final_score >= 0),
  earned_badges text[] not null default '{}',
  final_verdict jsonb,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (owner_user_id, case_id, mode)
);

create index idx_investigation_sessions_owner_user_id on public.investigation_sessions (owner_user_id);
create index idx_investigation_sessions_case_id on public.investigation_sessions (case_id);

-- ----------------------------------------------------------------------------
-- 6. LOG IMUTÁVEL DE EVENTOS (Rate-limit anti-força-bruta + Auditoria)
-- ----------------------------------------------------------------------------
create table public.session_events (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.investigation_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null
    check (event_type in ('session_started', 'folder_unlock_attempt', 'hint_revealed', 'verdict_submitted')),
  is_success boolean not null default true,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index idx_session_events_rate_limit
  on public.session_events (session_id, event_type, created_at desc);
create index idx_session_events_user_id
  on public.session_events (user_id);

-- ----------------------------------------------------------------------------
-- 7. ESTATÍSTICAS COMUNITÁRIAS AGREGADAS POR CASO
-- ----------------------------------------------------------------------------
create table public.case_community_stats (
  case_id uuid primary key references public.cases(id) on delete cascade,
  total_finished int not null default 0 check (total_finished >= 0),
  total_solved int not null default 0 check (total_solved >= 0),
  first_try_solves int not null default 0 check (first_try_solves >= 0),
  no_hint_solves int not null default 0 check (no_hint_solves >= 0),
  total_solve_duration_seconds bigint not null default 0 check (total_solve_duration_seconds >= 0),
  first_attempt_suspect_counts jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- TRIGGER: Novo usuário Auth -> cria Profile e vincula compras prévias por e-mail
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized_email text;
begin
  normalized_email := lower(trim(coalesce(new.email, '')));

  insert into public.profiles (id, email)
  values (new.id, normalized_email)
  on conflict (id) do nothing;

  if normalized_email <> '' then
    update public.entitlements
    set user_id = new.id
    where buyer_email = normalized_email
      and user_id is null;
  end if;

  return new;
end;
$$;

revoke execute on function public.handle_new_auth_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- ----------------------------------------------------------------------------
-- RPCs ATÔMICAS DE ESTATÍSTICAS (USO EXCLUSIVO SERVICE_ROLE)
-- ----------------------------------------------------------------------------
create or replace function public.record_first_verdict_stat(
  p_case_id uuid,
  p_accused_suspect_id text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.case_community_stats (case_id, first_attempt_suspect_counts)
  values (p_case_id, jsonb_build_object(p_accused_suspect_id, 1))
  on conflict (case_id) do update
  set first_attempt_suspect_counts = jsonb_set(
        coalesce(public.case_community_stats.first_attempt_suspect_counts, '{}'::jsonb),
        array[p_accused_suspect_id],
        to_jsonb(
          coalesce((public.case_community_stats.first_attempt_suspect_counts->>p_accused_suspect_id)::int, 0) + 1
        )
      ),
      updated_at = now();
end;
$$;

revoke execute on function public.record_first_verdict_stat(uuid, text) from public, anon, authenticated;
grant execute on function public.record_first_verdict_stat(uuid, text) to service_role;

create or replace function public.record_case_completion_stat(
  p_case_id uuid,
  p_is_solved boolean,
  p_is_first_try boolean,
  p_is_no_hints boolean,
  p_duration_seconds bigint
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.case_community_stats (
    case_id,
    total_finished,
    total_solved,
    first_try_solves,
    no_hint_solves,
    total_solve_duration_seconds
  )
  values (
    p_case_id,
    1,
    case when p_is_solved then 1 else 0 end,
    case when p_is_solved and p_is_first_try then 1 else 0 end,
    case when p_is_solved and p_is_no_hints then 1 else 0 end,
    case when p_is_solved then greatest(p_duration_seconds, 60) else 0 end
  )
  on conflict (case_id) do update
  set total_finished = public.case_community_stats.total_finished + 1,
      total_solved = public.case_community_stats.total_solved + (case when p_is_solved then 1 else 0 end),
      first_try_solves = public.case_community_stats.first_try_solves + (case when p_is_solved and p_is_first_try then 1 else 0 end),
      no_hint_solves = public.case_community_stats.no_hint_solves + (case when p_is_solved and p_is_no_hints then 1 else 0 end),
      total_solve_duration_seconds = public.case_community_stats.total_solve_duration_seconds + (case when p_is_solved then greatest(p_duration_seconds, 60) else 0 end),
      updated_at = now();
end;
$$;

revoke execute on function public.record_case_completion_stat(uuid, boolean, boolean, boolean, bigint)
  from public, anon, authenticated;
grant execute on function public.record_case_completion_stat(uuid, boolean, boolean, boolean, bigint)
  to service_role;

-- ----------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) + DEFESA EM PROFUNDIDADE
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.cases enable row level security;
alter table public.case_blueprints enable row level security;
alter table public.entitlements enable row level security;
alter table public.investigation_sessions enable row level security;
alter table public.session_events enable row level security;
alter table public.case_community_stats enable row level security;

-- Bloqueio duplo em case_blueprints: RLS ON (0 policies) + REVOKE ALL para clientes
revoke all on table public.case_blueprints from anon, authenticated;

-- Nenhuma tabela transacional permite INSERT/UPDATE/DELETE direto do cliente
revoke insert, update, delete on table
  public.profiles,
  public.cases,
  public.entitlements,
  public.investigation_sessions,
  public.session_events,
  public.case_community_stats
from anon, authenticated;

-- Policies somente de leitura estritamente escopadas (usando `(select auth.uid())`)
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "cases_select_visible"
  on public.cases
  for select
  to anon, authenticated
  using (status in ('published', 'coming_soon'));

create policy "entitlements_select_own"
  on public.entitlements
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or buyer_email = lower(coalesce((select auth.jwt())->>'email', ''))
  );

create policy "sessions_select_own"
  on public.investigation_sessions
  for select
  to authenticated
  using (owner_user_id = (select auth.uid()));

create policy "stats_select_authenticated"
  on public.case_community_stats
  for select
  to authenticated
  using (true);

-- ----------------------------------------------------------------------------
-- STORAGE PRIVADO: case-assets (public = false, sem policies públicas)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('case-assets', 'case-assets', false)
on conflict (id) do update set public = false;
