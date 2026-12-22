# docs/CONTRACTS.md — Contratos Congelados (SQL, JSON, API e Fórmulas)

Este arquivo é a fonte única de verdade para nomes de tabelas, colunas, campos JSON, rotas HTTP e regras matemáticas. **Não alterar nomes sem aprovação explícita.**

---

## 1. Schema SQL Canônico (`supabase/migrations/0001_initial_mvp.sql`)

### Tabelas (Todas com `ENABLE ROW LEVEL SECURITY`)
1. `public.profiles`: `id (uuid PK -> auth.users)`, `email (text)`, `display_name (text)`, `rank ('recruta' | 'investigador' | 'detetive_senior' | 'inspetor')`, `cases_solved_count (int)`, `total_score (int)`, `badges (text[])`, `selected_era ('antiquity' | 'medieval' | 'contemporary' nullable)`, `base_avatar (jsonb nullable)`, `era_personas (jsonb default '{}')`, `created_at`, `updated_at`.
2. `public.cases`: `id (uuid PK)`, `slug (text unique)`, `code (text unique)`, `era ('antiquity' | 'medieval' | 'contemporary' default 'contemporary')`, `title`, `subtitle`, `synopsis`, `difficulty ('facil' | 'medio' | 'dificil')`, `estimated_minutes (int)`, `cover_image_url`, `status ('draft' | 'published' | 'coming_soon')`, `season_number (int default 1)`, `order_index (int default 1)`, `has_gm_mode (bool default false)`, `created_at`.
3. `public.case_blueprints`: `case_id (uuid PK -> cases)`, `version (int)`, `blueprint (jsonb)`, `updated_at`. **ZERO policies RLS (exclusivo `service_role`).**
4. `public.entitlements`: `id (uuid PK)`, `buyer_email (text normalized)`, `user_id (uuid nullable -> auth.users)`, `case_id (uuid -> cases)`, `access_tier ('investigator' | 'gm' | 'bundle')`, `bundle_code (text nullable)`, `status ('active' | 'revoked')`, `source_provider (text)`, `external_order_id (text)`, `granted_at`, `revoked_at`. Unique `(source_provider, external_order_id, case_id)`.
5. `public.investigation_sessions`: `id (uuid PK)`, `case_id (uuid -> cases)`, `owner_user_id (uuid -> auth.users)`, `mode ('investigator' | 'gm')`, `room_code (char(6) unique nullable)`, `room_sync_enabled (bool default false)`, `status ('active' | 'solved' | 'closed')`, `is_replay (bool default false)`, `replay_count (int default 0)`, `unlocked_folder_ids (text[])`, `revealed_hint_ids (text[])`, `investigator_notes (text default '', <= 12000 chars)`, `evidence_marks (jsonb default '{}')`, `wrong_unlock_attempts (int)`, `verdict_attempts (int)`, `final_score (int nullable)`, `earned_badges (text[])`, `final_verdict (jsonb nullable)`, `started_at`, `completed_at`. Unique `(owner_user_id, case_id, mode)`.
6. `public.session_events`: `id (uuid PK)`, `session_id (uuid -> investigation_sessions)`, `user_id (uuid -> auth.users)`, `event_type ('session_started' | 'folder_unlock_attempt' | 'hint_revealed' | 'verdict_submitted')`, `is_success (bool)`, `payload (jsonb)`, `created_at`.
7. `public.case_community_stats`: `case_id (uuid PK -> cases)`, `total_finished (int)`, `total_solved (int)`, `first_try_solves (int)`, `no_hint_solves (int)`, `total_solve_duration_seconds (bigint)`, `fastest_solve_seconds (int nullable)`, `total_hints_used (bigint)`, `total_wrong_unlocks (bigint)`, `perfect_score_solves (int)`, `score_bucket_counts (jsonb)`, `first_attempt_suspect_counts (jsonb)`, `first_attempt_motive_counts (jsonb)`, `folder_wrong_attempt_counts (jsonb)`, `updated_at`.
8. `public.case_official_results`: `(case_id, user_id) PK`, `status ('solved' | 'closed')`, `final_score (int)`, `duration_seconds (int)`, `verdict_attempts (int)`, `hints_used_count (int)`, `wrong_unlock_attempts (int)`, `unlocked_folders_count (int)`, `earned_badges (text[])`, `completed_at`. Imutável (1ª resolução oficial do caso para Ranking Justo).

### Trigger & RPCs Atômicas
- `public.handle_new_auth_user()` — `AFTER INSERT ON auth.users`: cria `profiles` e vincula `entitlements.user_id` onde `buyer_email = lower(trim(new.email))`.
- `public.record_first_verdict_stat(p_case_id uuid, p_accused_suspect_id text)` — incrementa contagem do suspeito acusado na 1ª tentativa.
- `public.record_case_completion_stat(p_case_id uuid, p_is_solved bool, p_is_first_try bool, p_is_no_hints bool, p_duration_seconds bigint)` — atualiza totais ao finalizar sessão.

### Storage
- Bucket privado: `case-assets` (`public = false`, sem policies para `anon`/`authenticated`).

---

## 2. Contrato JSON — `CaseBlueprint` (Server-Only)

Validado por `src/lib/contracts/case-blueprint.schema.ts`:

```ts
export interface CaseBlueprint {
  schema_version: 1;
  slug: string;
  era: 'contemporary' | 'medieval' | 'antiquity'; // Controla terminologia e skin visual na UI/PDF
  presentation_overrides?: Partial<CasePresentation>; // Opcional: sobrescreve rótulos específicos do caso
  preamble?: {
    title: string;
    subtitle: string;
    commission_letter_markdown: string;
    video_storage_path?: string | null;
    poster_storage_path?: string | null;
    duration_seconds?: number | null;
    video_transcript?: string | null;
  } | null;
  printable_dossier_storage_path: string; // Apenas evidências is_initial
  scoring: {
    base_points: number;           // padrão: 1000
    wrong_verdict_penalty: number; // padrão: 150
    min_solved_points: number;     // padrão: 100
    max_verdict_attempts: number;  // padrão: 3
  };
  suspects: Array<{
    id: string;
    name: string;
    role: string;
    avatar_storage_path: string;
    short_bio: string;
    relationship_to_victim?: string | null;
    suspected_motive?: string | null;
    declared_alibi?: string | null;
    interrogation_notes?: string | null;
  }>;
  motives: Array<{
    id: string;
    label: string;
  }>;
  folders: Array<{
    id: string;
    code: string;                  // ex: "PASTA 01"
    title: string;
    is_initial: boolean;
    hidden_until_unlocked: boolean;
    lock_prompt: string | null;
    unlock_answers: string[];      // NUNCA enviar ao cliente
    unlock_success_message: string | null;
    evidences: Array<{
      id: string;
      code: string;                // ex: "DOC-01", "AUD-01", "VID-01", "REL-01"
      title: string;
      type: 'document' | 'photo' | 'audio' | 'video' | 'testimony' | 'record';
      mime_type: string;
      storage_path: string;        // Substituído por signed_url no DTO
      duration_seconds?: number | null;
      in_world_date?: string | null;
      origin_label?: string | null;
      poster_storage_path?: string | null;
      testimony_scenes?: Array<{ start_seconds: number; image_storage_path: string; caption: string }>;
      interactive_view?: InteractiveEvidenceView; // Opcional: 5 modos visuais interativos (server assina image_storage_path só qdo pasta aberta)
      summary: string;
      transcript: string | null;
      is_alibi_breaker_candidate: boolean;
    }>;
  }>;
  hints: Array<{
    id: string;
    folder_id: string;             // Pasta que precisa estar aberta para exibir esta dica
    order: number;                 // 1, 2, 3... (revelação sequencial por folder_id)
    title: string;
    penalty_points: number;        // ex: 50, 100, 150
    text: string;                  // NUNCA enviar antes de constar em revealed_hint_ids
  }>;
  solution: {                      // NUNCA enviar enquanto session.status === 'active'
    culprit_suspect_id: string;
    motive_id: string;
    key_evidence_id: string;
    debriefing_title: string;
    debriefing_markdown: string;
    timeline: Array<{ time: string; event: string }>;
  };
  gm_layer: null | {               // [HOOK FUTURO: Modo Mestre RPG]
    guide_pdf_storage_path: string;
  };
}
```

---

## 3. Contrato JSON — `TerminalStateDTO` (Seguro para o Browser)

Validado por `src/lib/contracts/terminal-dto.schema.ts`:

```ts
export interface TerminalStateDTO {
  session_id: string;
  case_slug: string;
  case_code: string;
  case_title: string;
  presentation: CasePresentation;  // Vocabulário e cargos adaptados à era do caso (nunca hardcodar jargão moderno na UI)
  status: 'active' | 'solved' | 'closed';
  verdict_attempts: number;
  max_verdict_attempts: number;
  projected_max_score: number;
  has_printable_dossier: boolean;
  investigator_notes: string;
  preamble?: {
    title: string;
    subtitle: string;
    commission_letter_markdown: string;
    video_signed_url: string | null;
    poster_signed_url: string | null;
    duration_seconds: number | null;
    video_transcript: string | null;
  } | null;
  folders: Array<{
    id: string;
    code: string;
    title: string;
    is_unlocked: boolean;
    lock_prompt: string | null;
    evidences: Array<{
      id: string;
      code: string;
      title: string;
      type: 'document' | 'photo' | 'audio' | 'video' | 'testimony' | 'record';
      mime_type: string;
      signed_url: string;
      duration_seconds?: number | null;
      in_world_date?: string | null;
      origin_label?: string | null;
      poster_signed_url?: string | null;
      testimony_scenes?: Array<{ start_seconds: number; image_signed_url: string; caption: string }>;
      interactive_view?: InteractiveEvidenceViewDTO | null; // Modo visual interativo com image_signed_url (sem storage_path privado)
      summary: string;
      transcript: string | null;
    }>;
  }>;
  hints: Array<{
    id: string;
    folder_id: string;
    order: number;
    title: string;
    penalty_points: number;
    is_revealed: boolean;
    can_reveal: boolean;
    text: string | null;           // null se is_revealed === false
  }>;
  verdict_options: {
    suspects: Array<{
      id: string;
      name: string;
      role: string;
      short_bio: string;
      relationship_to_victim?: string | null;
      suspected_motive?: string | null;
      declared_alibi?: string | null;
      interrogation_notes?: string | null;
      avatar_signed_url: string;
    }>;
    motives: Array<{ id: string; label: string }>;
    eligible_evidences: Array<{ id: string; code: string; title: string }>;
  };
  resolution: null | {
    final_score: number;
    earned_badges: string[];
    solution: CaseBlueprint['solution'];
    community_stats: CommunityStatsDTO;
  };
}

export interface CommunityStatsDTO {
  total_finished: number;
  solve_rate_percent: number;
  first_try_rate_percent: number;
  no_hint_rate_percent: number;
  avg_solve_minutes: number;
  first_attempt_suspect_breakdown: Array<{
    suspect_id: string;
    suspect_name: string;
    percent: number;
  }>;
}
```

---

## 4. Contratos HTTP (`src/app/api/**`)

Formato padrão de erro para qualquer status `4xx`/`5xx`:
```json
{ "error": { "code": "ERROR_CODE", "message": "Mensagem clara em PT-BR" } }
```

| Endpoint | Request | Resposta `200 OK` | Erros Esperados |
| :--- | :--- | :--- | :--- |
| `GET /api/cases` | — | `{ profile, cases: CaseSummaryDTO[] }` | `401 UNAUTHORIZED` |
| `GET /api/leaderboard` | — | `GlobalLeaderboardResponseDTO` | `401 UNAUTHORIZED` |
| `PATCH /api/profile/preferences` | `{ "selected_era": "antiquity" \| "medieval" \| "contemporary" }` | `{ "profile": ProfileSummaryDTO }` | `400`, `401`, `403` |
| `PUT /api/profile/persona` | `{ "era": CaseEra, "codename": string, "avatar": DetectiveAvatar }` | `{ "profile": ProfileSummaryDTO }` | `400`, `401`, `403` |
| `POST /api/sessions/start` | `{ "case_slug": string }` | `{ "session_id": string, "status": "active" \| "solved" \| "closed" }` | `400`, `401`, `403 NO_ENTITLEMENT`, `404 CASE_NOT_FOUND` |
| `GET /api/sessions/[sessionId]/state` | — | `TerminalStateDTO` | `401`, `403`, `404 SESSION_NOT_FOUND` |
| `PATCH /api/sessions/[sessionId]/notes` | `{ "notes": string (<= 12000) }` | `{ "saved": true, "length": number }` | `400`, `401`, `403`, `404` |
| `PATCH /api/sessions/[sessionId]/evidence-marks` | `{ "evidence_id": string, "mark": "reviewed" \| "starred" \| "ruled_out" \| null }` | `{ "saved": true, "evidence_marks": Record<string, EvidenceMark> }` | `400`, `401`, `403`, `404` |
| `POST /api/sessions/[sessionId]/replay` | `{ "clear_notes": boolean }` | `{ "session_id": string, "is_replay": true, "replay_count": number, "redirect_to": string }` | `400`, `401`, `403`, `409` |
| `POST /api/sessions/[sessionId]/unlock` | `{ "folder_id": string, "answer": string }` | Acerto: `{ "unlocked": true, "message": string, "state": TerminalStateDTO }`<br>Erro: `{ "unlocked": false, "attempts_left_in_window": number }` | `400`, `401`, `403`, `409 SESSION_NOT_ACTIVE`, `429 RATE_LIMITED` |
| `POST /api/sessions/[sessionId]/hints` | `{ "hint_id": string }` | `{ "hint_id": string, "text": string, "penalty_points": number, "projected_max_score": number }` | `400`, `401`, `403`, `409 HINT_PREREQUISITE_NOT_MET` |
| `POST /api/sessions/[sessionId]/verdict` | `{ "suspect_id": string, "motive_id": string, "evidence_id": string }` | Aberto: `{ "resolved": false, "correct": false, "matched_count": 0 \| 1 \| 2, "attempts_used": number, "attempts_remaining": number }`<br>Encerrado: `{ "resolved": true, "correct": boolean, "redirect_to": string }` | `400`, `401`, `403`, `409 SESSION_NOT_ACTIVE` |
| `GET /api/sessions/[sessionId]/dossier-pdf` | — | `{ "download_url": string, "expires_in_seconds": 900 }` | `401`, `403`, `404` |
| `POST /api/webhooks/payment` | Body bruto Kiwify + query/header de assinatura HMAC-SHA1 | `{ "received": true, "action": "granted" \| "revoked" \| "ignored" }` | `400 INVALID_PAYLOAD`, `401 INVALID_SIGNATURE` |

---

## 5. Fórmulas Determinísticas (`src/lib/engine/`)

1. **Normalização de senha (`normalizeAnswer`):** `NFD` -> remover diacríticos `[\u0300-\u036f]` -> `toLowerCase()` -> remover `[^a-z0-9]`.
2. **Pontuação final (`calculateFinalScore`):**
   - `status === 'closed'` -> `0`.
   - `status === 'solved'` -> `Math.max(min_solved_points, base_points - sum(hint_penalties) - (verdict_attempts - 1) * wrong_verdict_penalty)`.
3. **Selos/Medalhas (`computeEarnedBadges`):**
   - `'acerto_de_primeira'`: `status === 'solved' && verdict_attempts === 1`
   - `'sem_dicas'`: `status === 'solved' && revealed_hint_ids.length === 0`
   - `'olho_clinico'`: `status === 'solved' && wrong_unlock_attempts === 0`
4. **Patentes (`computeDetectiveRank(casesSolvedCount)`):**
   - `0` -> `'recruta'`
   - `1..2` -> `'investigador'`
   - `3..5` -> `'detetive_senior'`
   - `>= 6` -> `'inspetor'`
5. **Rate Limit de Desbloqueio:** Máximo de **5 falhas** (`event_type = 'folder_unlock_attempt'`, `is_success = false`) nos últimos **60 segundos** por `session_id`. A 6ª tentativa dentro da janela retorna `429 RATE_LIMITED`.
