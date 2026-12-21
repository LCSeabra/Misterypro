-- ============================================================================
-- 0004_track_a2_analytics_leaderboard_media.sql
-- Trilha A.2: Triagem de Evidências, Replay Modo Sala, Ranking Oficial Imutável
-- e Telemetria Comunitária Expandida (Histograma, Recorde, Motivos e Gargalos)
-- ============================================================================

-- 1. Triagem forense e controle de Replay em public.investigation_sessions
alter table public.investigation_sessions
  add column if not exists evidence_marks jsonb not null default '{}'::jsonb
    check (jsonb_typeof(evidence_marks) = 'object'),
  add column if not exists is_replay boolean not null default false,
  add column if not exists replay_count int not null default 0
    check (replay_count >= 0);

-- 2. Tabela imutável da 1ª Resolução Oficial por Jogador e Caso (Base do Ranking Justo)
create table if not exists public.case_official_results (
  case_id uuid not null references public.cases(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null check (status in ('solved', 'closed')),
  final_score int not null check (final_score >= 0),
  duration_seconds int not null check (duration_seconds >= 60),
  verdict_attempts int not null check (verdict_attempts >= 1),
  hints_used_count int not null default 0 check (hints_used_count >= 0),
  wrong_unlock_attempts int not null default 0 check (wrong_unlock_attempts >= 0),
  unlocked_folders_count int not null default 1 check (unlocked_folders_count >= 1),
  earned_badges text[] not null default '{}',
  completed_at timestamptz not null default now(),
  primary key (case_id, user_id)
);

create index if not exists idx_case_official_results_user_id
  on public.case_official_results (user_id);

create index if not exists idx_case_official_results_leaderboard
  on public.case_official_results (case_id, final_score desc, duration_seconds asc, completed_at asc)
  where status = 'solved';

alter table public.case_official_results enable row level security;

revoke insert, update, delete on table public.case_official_results from anon, authenticated;

drop policy if exists "official_results_select_own" on public.case_official_results;
create policy "official_results_select_own"
  on public.case_official_results
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Backfill idempotente de sessões já concluídas antes desta migração
insert into public.case_official_results (
  case_id,
  user_id,
  status,
  final_score,
  duration_seconds,
  verdict_attempts,
  hints_used_count,
  wrong_unlock_attempts,
  unlocked_folders_count,
  earned_badges,
  completed_at
)
select
  s.case_id,
  s.owner_user_id,
  s.status,
  coalesce(s.final_score, 0),
  greatest(60, coalesce(extract(epoch from (s.completed_at - s.started_at))::int, 60)),
  greatest(1, s.verdict_attempts),
  coalesce(cardinality(s.revealed_hint_ids), 0),
  s.wrong_unlock_attempts,
  greatest(1, coalesce(cardinality(s.unlocked_folder_ids), 1)),
  s.earned_badges,
  coalesce(s.completed_at, now())
from public.investigation_sessions s
where s.mode = 'investigator'
  and s.status in ('solved', 'closed')
on conflict (case_id, user_id) do nothing;

-- 3. Índice para Quadro Geral de Honra da Agência em public.profiles
create index if not exists idx_profiles_honor_roll
  on public.profiles (total_score desc, cases_solved_count desc, created_at asc)
  where cases_solved_count > 0;

-- 4. Métricas comunitárias expandidas em public.case_community_stats
alter table public.case_community_stats
  add column if not exists fastest_solve_seconds int
    check (fastest_solve_seconds is null or fastest_solve_seconds >= 60),
  add column if not exists total_hints_used bigint not null default 0
    check (total_hints_used >= 0),
  add column if not exists total_wrong_unlocks bigint not null default 0
    check (total_wrong_unlocks >= 0),
  add column if not exists perfect_score_solves int not null default 0
    check (perfect_score_solves >= 0),
  add column if not exists score_bucket_counts jsonb not null default '{}'::jsonb
    check (jsonb_typeof(score_bucket_counts) = 'object'),
  add column if not exists first_attempt_motive_counts jsonb not null default '{}'::jsonb
    check (jsonb_typeof(first_attempt_motive_counts) = 'object'),
  add column if not exists folder_wrong_attempt_counts jsonb not null default '{}'::jsonb
    check (jsonb_typeof(folder_wrong_attempt_counts) = 'object');

-- 5. RPCs Atômicas Atualizadas (SECURITY DEFINER + search_path = '' + REVOKE EXECUTE)
drop function if exists public.record_first_verdict_stat(uuid, text);
create or replace function public.record_first_verdict_stat(
  p_case_id uuid,
  p_accused_suspect_id text,
  p_accused_motive_id text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.case_community_stats (
    case_id,
    first_attempt_suspect_counts,
    first_attempt_motive_counts
  )
  values (
    p_case_id,
    jsonb_build_object(p_accused_suspect_id, 1),
    case
      when p_accused_motive_id is not null and p_accused_motive_id <> ''
      then jsonb_build_object(p_accused_motive_id, 1)
      else '{}'::jsonb
    end
  )
  on conflict (case_id) do update
  set first_attempt_suspect_counts = jsonb_set(
        coalesce(public.case_community_stats.first_attempt_suspect_counts, '{}'::jsonb),
        array[p_accused_suspect_id],
        to_jsonb(
          coalesce((public.case_community_stats.first_attempt_suspect_counts->>p_accused_suspect_id)::int, 0) + 1
        )
      ),
      first_attempt_motive_counts = case
        when p_accused_motive_id is not null and p_accused_motive_id <> ''
        then jsonb_set(
          coalesce(public.case_community_stats.first_attempt_motive_counts, '{}'::jsonb),
          array[p_accused_motive_id],
          to_jsonb(
            coalesce((public.case_community_stats.first_attempt_motive_counts->>p_accused_motive_id)::int, 0) + 1
          )
        )
        else public.case_community_stats.first_attempt_motive_counts
      end,
      updated_at = now();
end;
$$;

revoke execute on function public.record_first_verdict_stat(uuid, text, text) from public, anon, authenticated;
grant execute on function public.record_first_verdict_stat(uuid, text, text) to service_role;

create or replace function public.record_folder_unlock_fail_stat(
  p_case_id uuid,
  p_folder_id text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.case_community_stats (
    case_id,
    folder_wrong_attempt_counts
  )
  values (
    p_case_id,
    jsonb_build_object(p_folder_id, 1)
  )
  on conflict (case_id) do update
  set folder_wrong_attempt_counts = jsonb_set(
        coalesce(public.case_community_stats.folder_wrong_attempt_counts, '{}'::jsonb),
        array[p_folder_id],
        to_jsonb(
          coalesce((public.case_community_stats.folder_wrong_attempt_counts->>p_folder_id)::int, 0) + 1
        )
      ),
      updated_at = now();
end;
$$;

revoke execute on function public.record_folder_unlock_fail_stat(uuid, text) from public, anon, authenticated;
grant execute on function public.record_folder_unlock_fail_stat(uuid, text) to service_role;

drop function if exists public.record_case_completion_stat(uuid, boolean, boolean, boolean, bigint);
create or replace function public.record_case_completion_stat(
  p_case_id uuid,
  p_is_solved boolean,
  p_is_first_try boolean,
  p_is_no_hints boolean,
  p_duration_seconds bigint,
  p_final_score int default 0,
  p_hints_used_count int default 0,
  p_wrong_unlocks_count int default 0,
  p_is_perfect_score boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bucket text;
  v_clamped_duration int;
begin
  v_clamped_duration := greatest(p_duration_seconds::int, 60);
  v_bucket := case
    when not p_is_solved or p_final_score <= 0 then '0'
    when p_final_score >= 1000 then '1000'
    when p_final_score >= 800 then '800_999'
    when p_final_score >= 600 then '600_799'
    else '100_599'
  end;

  insert into public.case_community_stats (
    case_id,
    total_finished,
    total_solved,
    first_try_solves,
    no_hint_solves,
    total_solve_duration_seconds,
    fastest_solve_seconds,
    total_hints_used,
    total_wrong_unlocks,
    perfect_score_solves,
    score_bucket_counts
  )
  values (
    p_case_id,
    1,
    case when p_is_solved then 1 else 0 end,
    case when p_is_solved and p_is_first_try then 1 else 0 end,
    case when p_is_solved and p_is_no_hints then 1 else 0 end,
    case when p_is_solved then v_clamped_duration else 0 end,
    case when p_is_solved then v_clamped_duration else null end,
    greatest(p_hints_used_count, 0),
    greatest(p_wrong_unlocks_count, 0),
    case when p_is_solved and p_is_perfect_score then 1 else 0 end,
    jsonb_build_object(v_bucket, 1)
  )
  on conflict (case_id) do update
  set total_finished = public.case_community_stats.total_finished + 1,
      total_solved = public.case_community_stats.total_solved + (case when p_is_solved then 1 else 0 end),
      first_try_solves = public.case_community_stats.first_try_solves + (case when p_is_solved and p_is_first_try then 1 else 0 end),
      no_hint_solves = public.case_community_stats.no_hint_solves + (case when p_is_solved and p_is_no_hints then 1 else 0 end),
      total_solve_duration_seconds = public.case_community_stats.total_solve_duration_seconds + (case when p_is_solved then v_clamped_duration else 0 end),
      fastest_solve_seconds = case
        when not p_is_solved then public.case_community_stats.fastest_solve_seconds
        when public.case_community_stats.fastest_solve_seconds is null then v_clamped_duration
        else least(public.case_community_stats.fastest_solve_seconds, v_clamped_duration)
      end,
      total_hints_used = public.case_community_stats.total_hints_used + greatest(p_hints_used_count, 0),
      total_wrong_unlocks = public.case_community_stats.total_wrong_unlocks + greatest(p_wrong_unlocks_count, 0),
      perfect_score_solves = public.case_community_stats.perfect_score_solves + (case when p_is_solved and p_is_perfect_score then 1 else 0 end),
      score_bucket_counts = jsonb_set(
        coalesce(public.case_community_stats.score_bucket_counts, '{}'::jsonb),
        array[v_bucket],
        to_jsonb(
          coalesce((public.case_community_stats.score_bucket_counts->>v_bucket)::int, 0) + 1
        )
      ),
      updated_at = now();
end;
$$;

revoke execute on function public.record_case_completion_stat(uuid, boolean, boolean, boolean, bigint, int, int, int, boolean)
  from public, anon, authenticated;
grant execute on function public.record_case_completion_stat(uuid, boolean, boolean, boolean, bigint, int, int, int, boolean)
  to service_role;
