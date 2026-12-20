import crypto from 'node:crypto';
import {
  KiwifyRawWebhookPayloadSchema,
  PaymentWebhookEventSchema,
  type PaymentAction,
  type PaymentWebhookEvent,
} from '@/lib/contracts/payment-webhook.schema';
import type {
  PaymentWebhookAdapter,
  VerifyWebhookInput,
} from '@/lib/payments/types';

export function computeKiwifySignature(rawBody: string, secret: string): string {
  return crypto.createHmac('sha1', secret).update(rawBody, 'utf8').digest('hex');
}

function resolveKiwifyAction(
  orderStatus: string,
  webhookEventType?: string,
): PaymentAction {
  const status = orderStatus.trim().toLowerCase();
  const eventType = (webhookEventType ?? '').trim().toLowerCase();

  if (
    eventType === 'order_refunded' ||
    eventType === 'chargeback' ||
    eventType === 'chargedback' ||
    eventType === 'subscription_canceled' ||
    status === 'refunded' ||
    status === 'chargedback'
  ) {
    return 'revoked';
  }

  if (eventType === 'order_approved' || status === 'paid') {
    return 'granted';
  }

  return 'ignored';
}

export const kiwifyWebhookAdapter: PaymentWebhookAdapter = {
  provider: 'kiwify',

  verifySignature({ rawBody, signature, secret }: VerifyWebhookInput): boolean {
    if (!signature || !secret) {
      return false;
    }

    const normalizedSig = signature.trim().toLowerCase();
    // HMAC-SHA1 em hexadecimal possui sempre exatamente 40 caracteres [0-9a-f]
    if (!/^[0-9a-f]{40}$/.test(normalizedSig)) {
      return false;
    }

    const expected = computeKiwifySignature(rawBody, secret);
    const sigBuf = Buffer.from(normalizedSig, 'hex');
    const expBuf = Buffer.from(expected, 'hex');

    if (sigBuf.length !== expBuf.length) {
      return false;
    }

    return crypto.timingSafeEqual(sigBuf, expBuf);
  },

  parseEvent(rawBody: string): PaymentWebhookEvent {
    const rawJson = JSON.parse(rawBody);
    const kiwify = KiwifyRawWebhookPayloadSchema.parse(rawJson);

    return PaymentWebhookEventSchema.parse({
      provider: 'kiwify',
      action: resolveKiwifyAction(kiwify.order_status, kiwify.webhook_event_type),
      external_order_id: kiwify.order_id,
      external_product_id: kiwify.Product.product_id,
      buyer_email: kiwify.Customer.email,
      access_tier: 'investigator',
      bundle_code: null,
    });
  },
};
