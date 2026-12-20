import { z } from 'zod';
import type {
  PaymentProvider,
  PaymentWebhookEvent,
} from '@/lib/contracts/payment-webhook.schema';

export interface VerifyWebhookInput {
  rawBody: string;
  signature: string | null;
  secret: string;
}

/**
 * Interface agnóstica de gateway de pagamento.
 * MVP Brasil: Kiwify (`verify-kiwify.ts`).
 * Fase 2 Global: Lemon Squeezy (implementa esta mesma interface sem alterar o motor de entitlements).
 */
export interface PaymentWebhookAdapter {
  readonly provider: PaymentProvider;
  verifySignature(input: VerifyWebhookInput): boolean;
  parseEvent(rawBody: string): PaymentWebhookEvent;
}

const ProductCaseMapSchema = z.record(z.string().min(1), z.string().min(1));

export function parseProductCaseMap(rawJson: string): Record<string, string> {
  try {
    const parsed = JSON.parse(rawJson);
    return ProductCaseMapSchema.parse(parsed);
  } catch {
    return {};
  }
}
