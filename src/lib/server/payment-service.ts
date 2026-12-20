import type {
  AccessTier,
  PaymentProvider,
  PaymentWebhookResponse,
} from '@/lib/contracts/payment-webhook.schema';
import type { PaymentWebhookAdapter } from '@/lib/payments/types';
import { ApiServiceError } from '@/lib/server/api-response';

export interface PaymentRepository {
  findCaseIdBySlug(slug: string): Promise<string | null>;
  findUserIdByEmail(normalizedEmail: string): Promise<string | null>;
  upsertActiveEntitlement(input: {
    buyer_email: string;
    user_id: string | null;
    case_id: string;
    access_tier: AccessTier;
    bundle_code: string | null;
    source_provider: PaymentProvider;
    external_order_id: string;
  }): Promise<void>;
  revokeEntitlement(input: {
    source_provider: PaymentProvider;
    external_order_id: string;
    case_id: string;
    revoked_at: string;
  }): Promise<void>;
}

export async function processPaymentWebhook(params: {
  repo: PaymentRepository;
  adapter: PaymentWebhookAdapter;
  rawBody: string;
  signature: string | null;
  webhookSecret: string;
  productCaseMap: Readonly<Record<string, string>>;
  nowIso?: string;
}): Promise<PaymentWebhookResponse> {
  const {
    repo,
    adapter,
    rawBody,
    signature,
    webhookSecret,
    productCaseMap,
    nowIso = new Date().toISOString(),
  } = params;

  const isSignatureValid = adapter.verifySignature({
    rawBody,
    signature,
    secret: webhookSecret,
  });

  if (!isSignatureValid) {
    throw new ApiServiceError(
      401,
      'INVALID_SIGNATURE',
      'Assinatura do webhook inválida ou ausente.',
    );
  }

  let event;
  try {
    event = adapter.parseEvent(rawBody);
  } catch {
    throw new ApiServiceError(
      400,
      'INVALID_PAYLOAD',
      'Payload do webhook fora do contrato esperado.',
    );
  }

  if (event.action === 'ignored') {
    return { received: true, action: 'ignored' };
  }

  const caseSlug = productCaseMap[event.external_product_id];
  if (!caseSlug) {
    // Produto de outro funil/checkout não mapeado neste servidor -> ignora sem erro 500
    return { received: true, action: 'ignored' };
  }

  const caseId = await repo.findCaseIdBySlug(caseSlug);
  if (!caseId) {
    throw new ApiServiceError(
      404,
      'CASE_NOT_FOUND',
      `Caso '${caseSlug}' mapeado para o produto não encontrado no banco.`,
    );
  }

  if (event.action === 'granted') {
    const existingUserId = await repo.findUserIdByEmail(event.buyer_email);

    await repo.upsertActiveEntitlement({
      buyer_email: event.buyer_email,
      user_id: existingUserId,
      case_id: caseId,
      access_tier: event.access_tier,
      bundle_code: event.bundle_code,
      source_provider: event.provider,
      external_order_id: event.external_order_id,
    });

    return { received: true, action: 'granted' };
  }

  await repo.revokeEntitlement({
    source_provider: event.provider,
    external_order_id: event.external_order_id,
    case_id: caseId,
    revoked_at: nowIso,
  });

  return { received: true, action: 'revoked' };
}
