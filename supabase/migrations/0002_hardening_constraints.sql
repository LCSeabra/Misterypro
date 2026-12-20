-- ============================================================================
-- 0002_hardening_constraints.sql
-- Invariantes adicionais de integridade no Postgres (Auditoria Pré-Git)
-- ============================================================================

-- 1. Garante que profiles.email esteja sempre normalizado em minúsculas e sem espaços
alter table public.profiles
  add constraint profiles_email_normalized_chk
  check (email = lower(trim(email)));

-- 2. Invariante da máquina de estados de investigation_sessions:
--    - 'active'  => completed_at IS NULL e final_score IS NULL
--    - 'solved'  => completed_at IS NOT NULL e final_score > 0
--    - 'closed'  => completed_at IS NOT NULL e final_score = 0
alter table public.investigation_sessions
  add constraint investigation_sessions_lifecycle_chk
  check (
    (status = 'active' and completed_at is null and final_score is null)
    or (status = 'solved' and completed_at is not null and final_score is not null and final_score > 0)
    or (status = 'closed' and completed_at is not null and final_score = 0)
  );
