import { NextResponse } from 'next/server';
import { getServerEnv } from '@/lib/env';
import { parseProductCaseMap } from '@/lib/payments/types';
import { kiwifyWebhookAdapter } from '@/lib/payments/verify-kiwify';
import { apiError, handleRouteError } from '@/lib/server/api-response';
import { processPaymentWebhook } from '@/lib/server/payment-service';
import { createSupabasePaymentRepository } from '@/lib/server/supabase-payment-repository';

export const runtime = 'nodejs';

const MAX_WEBHOOK_BODY_BYTES = 256 * 1024;

export async function POST(request: Request) {
  try {
    const env = getServerEnv();
    const webhookSecret = env.KIWIFY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return apiError(
        503,
        'WEBHOOK_NOT_CONFIGURED',
        'Segredo do webhook Kiwify não configurado no servidor.',
      );
    }

    const contentLength = Number(request.headers.get('content-length') ?? '0');
    if (contentLength > MAX_WEBHOOK_BODY_BYTES) {
      return apiError(413, 'PAYLOAD_TOO_LARGE', 'Payload do webhook excede o limite permitido.');
    }

    // OBRIGATÓRIO: ler corpo bruto exato antes de qualquer JSON.parse para validação HMAC-SHA1
    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, 'utf8') > MAX_WEBHOOK_BODY_BYTES) {
      return apiError(413, 'PAYLOAD_TOO_LARGE', 'Payload do webhook excede o limite permitido.');
    }
    const url = new URL(request.url);
    const signature =
      url.searchParams.get('signature') ?? request.headers.get('x-kiwify-signature');

    const productCaseMap = parseProductCaseMap(env.PAYMENT_PRODUCT_CASE_MAP);
    const repo = createSupabasePaymentRepository();

    const result = await processPaymentWebhook({
      repo,
      adapter: kiwifyWebhookAdapter,
      rawBody,
      signature,
      webhookSecret,
      productCaseMap,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return handleRouteError(err);
  }
}
