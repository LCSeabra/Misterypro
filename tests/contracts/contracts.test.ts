import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CaseBlueprintSchema, type CaseBlueprint } from '@/lib/contracts/case-blueprint.schema';
import { TerminalStateDTOSchema } from '@/lib/contracts/terminal-dto.schema';
import {
  KiwifyRawWebhookPayloadSchema,
  PaymentWebhookEventSchema,
} from '@/lib/contracts/payment-webhook.schema';
import {
  ERA_PRESENTATION_PRESETS,
  resolveCasePresentation,
} from '@/lib/presentation/era-presets';

const ROOT_DIR = path.resolve(__dirname, '../..');
const MIGRATION_PATH = path.join(ROOT_DIR, 'supabase/migrations/0001_initial_mvp.sql');

function makeValidBlueprint(): CaseBlueprint {
  return {
    schema_version: 1,
    slug: 'fixture-dev-01',
    era: 'contemporary',
    printable_dossier_storage_path: 'fixture-dev-01/dossie-inicial.pdf',
    scoring: {
      base_points: 1000,
      wrong_verdict_penalty: 150,
      min_solved_points: 100,
      max_verdict_attempts: 3,
    },
    suspects: [
      {
        id: 'susp_a',
        name: 'Suspeito Alfa',
        role: 'Contador',
        avatar_storage_path: 'fixture-dev-01/fotos/alfa.webp',
        short_bio: 'Responsável pelos balancetes.',
      },
      {
        id: 'susp_b',
        name: 'Suspeito Beta',
        role: 'Sócio',
        avatar_storage_path: 'fixture-dev-01/fotos/beta.webp',
        short_bio: 'Cofundador da empresa.',
      },
    ],
    motives: [
      { id: 'mot_fraude', label: 'Encobrir fraude contábil' },
      { id: 'mot_heranca', label: 'Disputa societária' },
    ],
    folders: [
      {
        id: 'folder_01',
        code: 'PASTA 01',
        title: 'Registro Inicial',
        is_initial: true,
        hidden_until_unlocked: false,
        lock_prompt: null,
        unlock_answers: [],
        unlock_success_message: null,
        evidences: [
          {
            id: 'ev_doc_01',
            code: 'DOC-01',
            title: 'Boletim Técnico',
            type: 'document',
            mime_type: 'application/pdf',
            storage_path: 'fixture-dev-01/pasta-01/bo.pdf',
            summary: 'Resumo inicial.',
            transcript: null,
            is_alibi_breaker_candidate: true,
          },
        ],
      },
      {
        id: 'folder_02',
        code: 'PASTA 02',
        title: 'Cofre Trancado',
        is_initial: false,
        hidden_until_unlocked: false,
        lock_prompt: 'Digite o código de 4 dígitos:',
        unlock_answers: ['4821'],
        unlock_success_message: 'Cofre liberado.',
        evidences: [
          {
            id: 'ev_audio_02',
            code: 'AUD-01',
            title: 'Gravação Telefônica',
            type: 'audio',
            mime_type: 'audio/mpeg',
            storage_path: 'fixture-dev-01/pasta-02/audio.mp3',
            duration_seconds: 45,
            summary: 'Áudio gravado no ramal.',
            transcript: 'Transcrição de teste.',
            is_alibi_breaker_candidate: true,
          },
        ],
      },
    ],
    hints: [
      {
        id: 'hint_01',
        folder_id: 'folder_01',
        order: 1,
        title: 'Dica 1',
        penalty_points: 50,
        text: 'Olhe o rodapé do documento.',
      },
    ],
    solution: {
      culprit_suspect_id: 'susp_a',
      motive_id: 'mot_fraude',
      key_evidence_id: 'ev_audio_02',
      debriefing_title: 'Fechamento Técnico',
      debriefing_markdown: 'A gravação derruba o álibi.',
      timeline: [{ time: '22:00', event: 'Ligação realizada.' }],
    },
    gm_layer: null,
  };
}

describe('Marco 1 — Auditoria SQL & RLS Anti-Spoiler', () => {
  const sql = fs.readFileSync(MIGRATION_PATH, 'utf8');

  it('habilita RLS em 100% das 7 tabelas de public', () => {
    const tables = [
      'profiles',
      'cases',
      'case_blueprints',
      'entitlements',
      'investigation_sessions',
      'session_events',
      'case_community_stats',
    ];
    for (const table of tables) {
      expect(sql).toContain(`alter table public.${table} enable row level security;`);
    }
  });

  it('bloqueia public.case_blueprints sem nenhuma policy e com REVOKE ALL para clientes', () => {
    expect(sql).not.toMatch(/create policy[\s\S]*?on public\.case_blueprints/i);
    expect(sql).toContain('revoke all on table public.case_blueprints from anon, authenticated;');
  });

  it('revoga mutações diretas de clientes e usa (select auth.uid()) nas policies', () => {
    expect(sql).toContain('revoke insert, update, delete on table');
    expect(sql).toContain('(select auth.uid())');
    expect(sql).not.toMatch(/using\s*\(\s*auth\.uid\(\)/i);
    expect(sql).not.toContain('auth.role()');
  });

  it('protege funções SECURITY DEFINER com search_path vazio e REVOKE EXECUTE de public/anon/authenticated', () => {
    expect(sql).toContain("set search_path = ''");
    expect(sql).toContain(
      'revoke execute on function public.handle_new_auth_user() from public, anon, authenticated;',
    );
    expect(sql).toContain(
      'revoke execute on function public.record_first_verdict_stat(uuid, text) from public, anon, authenticated;',
    );
    expect(sql).toContain(
      'revoke execute on function public.record_case_completion_stat(uuid, boolean, boolean, boolean, bigint)',
    );
  });

  it('cria o bucket de mídia case-assets como estritamente privado (public = false)', () => {
    expect(sql).toContain("values ('case-assets', 'case-assets', false)");
  });
});

describe('Marco 1 — Contratos Zod (CaseBlueprint, TerminalStateDTO, PaymentWebhook)', () => {
  it('valida um CaseBlueprint íntegro com sucesso', () => {
    const parsed = CaseBlueprintSchema.safeParse(makeValidBlueprint());
    expect(parsed.success).toBe(true);
  });

  it('rejeita CaseBlueprint com pasta trancada sem unlock_answers ou lock_prompt', () => {
    const bp = makeValidBlueprint();
    bp.folders[1]!.unlock_answers = [];
    bp.folders[1]!.lock_prompt = null;
    const parsed = CaseBlueprintSchema.safeParse(bp);
    expect(parsed.success).toBe(false);
  });

  it('rejeita CaseBlueprint com culprit_suspect_id ou key_evidence_id inexistente ou não-elegível', () => {
    const bp = makeValidBlueprint();
    bp.solution.culprit_suspect_id = 'susp_fantasma';
    bp.folders[1]!.evidences[0]!.is_alibi_breaker_candidate = false;
    const parsed = CaseBlueprintSchema.safeParse(bp);
    expect(parsed.success).toBe(false);
  });

  it('TerminalStateDTOSchema rejeita vazamento de campos secretos, evidências em pasta trancada ou resolution em sessão ativa', () => {
    const baseDto = {
      session_id: '11111111-1111-4111-8111-111111111111',
      case_slug: 'fixture-dev-01',
      case_code: 'CASO #001',
      case_title: 'Fixture',
      presentation: resolveCasePresentation('contemporary'),
      status: 'active' as const,
      is_replay: false,
      replay_count: 0,
      verdict_attempts: 0,
      max_verdict_attempts: 3,
      projected_max_score: 1000,
      has_printable_dossier: true,
      investigator_notes: '',
      evidence_marks: {},
      folders: [
        {
          id: 'folder_02',
          code: 'PASTA 02',
          title: 'Trancada',
          is_unlocked: false,
          lock_prompt: 'Código?',
          evidences: [],
        },
      ],
      hints: [
        {
          id: 'hint_01',
          folder_id: 'folder_01',
          order: 1,
          title: 'Dica 1',
          penalty_points: 50,
          is_revealed: false,
          can_reveal: true,
          text: null,
        },
      ],
      verdict_options: {
        suspects: [],
        motives: [],
        eligible_evidences: [],
      },
      resolution: null,
    };

    expect(TerminalStateDTOSchema.safeParse(baseDto).success).toBe(true);

    // Tentativa de contrabandear unlock_answers em folder (bloqueada por .strict())
    const leakedFolder = {
      ...baseDto,
      folders: [{ ...baseDto.folders[0], unlock_answers: ['4821'] }],
    };
    expect(TerminalStateDTOSchema.safeParse(leakedFolder).success).toBe(false);

    // Tentativa de vazar texto de dica não revelada
    const leakedHint = {
      ...baseDto,
      hints: [{ ...baseDto.hints[0], text: 'TEXTO_SECRETO' }],
    };
    expect(TerminalStateDTOSchema.safeParse(leakedHint).success).toBe(false);

    // Tentativa de vazar resolution em sessão ainda ativa
    const leakedResolution = {
      ...baseDto,
      resolution: {
        final_score: 1000,
        earned_badges: ['sem_dicas'],
        solution: makeValidBlueprint().solution,
        community_stats: {
          total_finished: 1,
          solve_rate_percent: 100,
          first_try_rate_percent: 100,
          no_hint_rate_percent: 100,
          perfect_score_rate_percent: 100,
          avg_solve_minutes: 30,
          fastest_solve_minutes: 30,
          avg_hints_used: 0,
          avg_wrong_unlocks: 0,
          score_distribution: [],
          first_attempt_suspect_breakdown: [],
          first_attempt_motive_breakdown: [],
          hardest_folder: null,
        },
      },
    };
    expect(TerminalStateDTOSchema.safeParse(leakedResolution).success).toBe(false);
  });

  it('normaliza buyer_email no PaymentWebhookEventSchema e valida payload bruto Kiwify', () => {
    const rawKiwify = KiwifyRawWebhookPayloadSchema.parse({
      order_id: 'ord_9981',
      order_status: 'paid',
      webhook_event_type: 'order_approved',
      Product: { product_id: 'prod_caso_01', product_name: 'Caso 01' },
      Customer: { email: '  COMPRADOR@Exemplo.COM  ', full_name: 'Detetive Teste' },
      extra_kiwify_field: true,
    });
    expect(rawKiwify.Customer.email).toBe('comprador@exemplo.com');

    const normalized = PaymentWebhookEventSchema.parse({
      provider: 'kiwify',
      action: 'granted',
      external_order_id: rawKiwify.order_id,
      external_product_id: rawKiwify.Product.product_id,
      buyer_email: rawKiwify.Customer.email,
    });
    expect(normalized.access_tier).toBe('investigator');
    expect(normalized.buyer_email).toBe('comprador@exemplo.com');
  });

  it('resolve presets de era (contemporary, medieval, antiquity) e mescla overrides personalizados', () => {
    const medieval = resolveCasePresentation('medieval');
    expect(medieval.rank_labels.recruta).toBe('Noviço');
    expect(medieval.verdict_button_label).toBe('Proferir Sentença');

    const antiquity = resolveCasePresentation('antiquity', {
      workspace_label: 'Tabularium de Roma',
      rank_labels: { investigador: 'Decurião' },
    });
    expect(antiquity.workspace_label).toBe('Tabularium de Roma');
    expect(antiquity.rank_labels.investigador).toBe('Decurião');
    expect(antiquity.rank_labels.inspetor).toBe(ERA_PRESENTATION_PRESETS.antiquity.rank_labels.inspetor);
  });
});
