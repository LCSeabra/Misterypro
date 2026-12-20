import { describe, expect, it } from 'vitest';
import {
  computeKiwifySignature,
  kiwifyWebhookAdapter,
} from '@/lib/payments/verify-kiwify';
import {
  processPaymentWebhook,
  type PaymentRepository,
} from '@/lib/server/payment-service';

interface EntitlementRow {
  buyer_email: string;
  user_id: string | null;
  case_id: string;
  access_tier: 'investigator' | 'gm' | 'bundle';
  bundle_code: string | null;
  status: 'active' | 'revoked';
  source_provider: string;
  external_order_id: string;
  revoked_at: string | null;
}

function createInMemoryPaymentRepo() {
  const caseMap = new Map<string, string>([
    ['fixture-dev', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'],
  ]);
  const profilesByEmail = new Map<string, string>([
    ['existente@agencia.test', '99999999-9999-4999-8999-999999999999'],
  ]);
  const entitlements: EntitlementRow[] = [];

  const repo: PaymentRepository = {
    async findCaseIdBySlug(slug) {
      return caseMap.get(slug) ?? null;
    },
    async findUserIdByEmail(email) {
      return profilesByEmail.get(email) ?? null;
    },
    async upsertActiveEntitlement(input) {
      const idx = entitlements.findIndex(
        (row) =>
          row.source_provider === input.source_provider &&
          row.external_order_id === input.external_order_id &&
          row.case_id === input.case_id,
      );
      const nextRow: EntitlementRow = {
        ...input,
        status: 'active',
        revoked_at: null,
      };
      if (idx >= 0) {
        entitlements[idx] = nextRow;
      } else {
        entitlements.push(nextRow);
      }
    },
    async revokeEntitlement(input) {
      for (const row of entitlements) {
        if (
          row.source_provider === input.source_provider &&
          row.external_order_id === input.external_order_id &&
          row.case_id === input.case_id
        ) {
          row.status = 'revoked';
          row.revoked_at = input.revoked_at;
        }
      }
    },
  };

  return { repo, entitlements };
}

describe('Marco 6 — Webhook Kiwify HMAC-SHA1, Idempotência, Pré-Login e Reembolso', () => {
  const SECRET = 'kiwify_secret_test_token_123';
  const PRODUCT_MAP = { prod_kiwify_caso_01: 'fixture-dev' };

  it('rejeita assinatura inválida ou adulterada com 401 sem tocar no banco', async () => {
    const { repo, entitlements } = createInMemoryPaymentRepo();
    const rawBody = JSON.stringify({
      order_id: 'kw_001',
      order_status: 'paid',
      webhook_event_type: 'order_approved',
      Product: { product_id: 'prod_kiwify_caso_01' },
      Customer: { email: 'novo@cliente.test' },
    });

    await expect(
      processPaymentWebhook({
        repo,
        adapter: kiwifyWebhookAdapter,
        rawBody,
        signature: '0000000000000000000000000000000000000000',
        webhookSecret: SECRET,
        productCaseMap: PRODUCT_MAP,
      }),
    ).rejects.toMatchObject({ status: 401, code: 'INVALID_SIGNATURE' });

    expect(entitlements).toHaveLength(0);
  });

  it('concede acesso para comprador pré-login (user_id null), é idempotente em reenvios e revoga em reembolso', async () => {
    const { repo, entitlements } = createInMemoryPaymentRepo();

    const approvedBody = JSON.stringify({
      order_id: 'kw_order_777',
      order_status: 'paid',
      webhook_event_type: 'order_approved',
      Product: { product_id: 'prod_kiwify_caso_01', product_name: 'Caso 01' },
      Customer: { email: '  Novo-Cliente@Teste.COM  ' },
    });
    const approvedSig = computeKiwifySignature(approvedBody, SECRET);

    const first = await processPaymentWebhook({
      repo,
      adapter: kiwifyWebhookAdapter,
      rawBody: approvedBody,
      signature: approvedSig,
      webhookSecret: SECRET,
      productCaseMap: PRODUCT_MAP,
    });
    expect(first).toEqual({ received: true, action: 'granted' });
    expect(entitlements).toHaveLength(1);
    expect(entitlements[0]).toMatchObject({
      buyer_email: 'novo-cliente@teste.com',
      user_id: null,
      status: 'active',
      source_provider: 'kiwify',
      external_order_id: 'kw_order_777',
    });

    // Reenvio duplicado (idempotência): continua com apenas 1 registro
    const duplicate = await processPaymentWebhook({
      repo,
      adapter: kiwifyWebhookAdapter,
      rawBody: approvedBody,
      signature: approvedSig,
      webhookSecret: SECRET,
      productCaseMap: PRODUCT_MAP,
    });
    expect(duplicate).toEqual({ received: true, action: 'granted' });
    expect(entitlements).toHaveLength(1);

    // Reembolso: marca status = 'revoked'
    const refundBody = JSON.stringify({
      order_id: 'kw_order_777',
      order_status: 'refunded',
      webhook_event_type: 'order_refunded',
      Product: { product_id: 'prod_kiwify_caso_01' },
      Customer: { email: 'novo-cliente@teste.com' },
    });
    const refundSig = computeKiwifySignature(refundBody, SECRET);

    const refunded = await processPaymentWebhook({
      repo,
      adapter: kiwifyWebhookAdapter,
      rawBody: refundBody,
      signature: refundSig,
      webhookSecret: SECRET,
      productCaseMap: PRODUCT_MAP,
      nowIso: '2026-12-20T15:00:00.000Z',
    });
    expect(refunded).toEqual({ received: true, action: 'revoked' });
    expect(entitlements[0]?.status).toBe('revoked');
    expect(entitlements[0]?.revoked_at).toBe('2026-12-20T15:00:00.000Z');
  });

  it('vincula user_id imediatamente quando o comprador já possui perfil cadastrado', async () => {
    const { repo, entitlements } = createInMemoryPaymentRepo();
    const body = JSON.stringify({
      order_id: 'kw_order_888',
      order_status: 'paid',
      webhook_event_type: 'order_approved',
      Product: { product_id: 'prod_kiwify_caso_01' },
      Customer: { email: 'existente@agencia.test' },
    });

    const res = await processPaymentWebhook({
      repo,
      adapter: kiwifyWebhookAdapter,
      rawBody: body,
      signature: computeKiwifySignature(body, SECRET),
      webhookSecret: SECRET,
      productCaseMap: PRODUCT_MAP,
    });

    expect(res).toEqual({ received: true, action: 'granted' });
    expect(entitlements[0]?.user_id).toBe('99999999-9999-4999-8999-999999999999');
  });

  it('ignora eventos pendentes (waiting_payment) e produtos não mapeados sem erro', async () => {
    const { repo, entitlements } = createInMemoryPaymentRepo();

    const pendingBody = JSON.stringify({
      order_id: 'kw_pending_1',
      order_status: 'waiting_payment',
      webhook_event_type: 'pix_created',
      Product: { product_id: 'prod_kiwify_caso_01' },
      Customer: { email: 'aguardando@teste.com' },
    });

    const pendingRes = await processPaymentWebhook({
      repo,
      adapter: kiwifyWebhookAdapter,
      rawBody: pendingBody,
      signature: computeKiwifySignature(pendingBody, SECRET),
      webhookSecret: SECRET,
      productCaseMap: PRODUCT_MAP,
    });
    expect(pendingRes).toEqual({ received: true, action: 'ignored' });

    const otherProdBody = JSON.stringify({
      order_id: 'kw_other_2',
      order_status: 'paid',
      webhook_event_type: 'order_approved',
      Product: { product_id: 'prod_outro_produto' },
      Customer: { email: 'cliente@teste.com' },
    });

    const otherRes = await processPaymentWebhook({
      repo,
      adapter: kiwifyWebhookAdapter,
      rawBody: otherProdBody,
      signature: computeKiwifySignature(otherProdBody, SECRET),
      webhookSecret: SECRET,
      productCaseMap: PRODUCT_MAP,
    });
    expect(otherRes).toEqual({ received: true, action: 'ignored' });
    expect(entitlements).toHaveLength(0);
  });
});
