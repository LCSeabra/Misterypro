import { z } from 'zod';

/**
 * Contrato agnóstico de eventos de pagamento.
 * MVP Brasil: Kiwify (HMAC-SHA1).
 * Fase 2 Global (hook): Lemon Squeezy (Merchant of Record).
 */

export const PaymentProviderSchema = z.enum(['kiwify', 'lemon_squeezy']);
export const PaymentActionSchema = z.enum(['granted', 'revoked', 'ignored']);
export const AccessTierSchema = z.enum(['investigator', 'gm', 'bundle']);

export const PaymentWebhookEventSchema = z
  .object({
    provider: PaymentProviderSchema,
    action: PaymentActionSchema,
    external_order_id: z.string().min(1),
    external_product_id: z.string().min(1),
    buyer_email: z
      .string()
      .trim()
      .toLowerCase()
      .email('buyer_email inválido no evento de pagamento.'),
    access_tier: AccessTierSchema.default('investigator'),
    bundle_code: z.string().min(1).nullable().default(null),
  })
  .strict();

export const PaymentWebhookResponseSchema = z
  .object({
    received: z.literal(true),
    action: PaymentActionSchema,
  })
  .strict();

/**
 * Payload oficial simplificado enviado pelo Webhook da Kiwify.
 * Campos extras desconhecidos enviados pela Kiwify são tolerados (passthrough).
 */
export const KiwifyRawWebhookPayloadSchema = z
  .object({
    order_id: z.string().min(1),
    order_status: z.string().min(1),
    webhook_event_type: z.string().min(1).optional(),
    Product: z.object({
      product_id: z.string().min(1),
      product_name: z.string().optional(),
    }),
    Customer: z.object({
      email: z.string().trim().toLowerCase().email(),
      full_name: z.string().optional(),
    }),
  })
  .passthrough();

export type PaymentProvider = z.infer<typeof PaymentProviderSchema>;
export type PaymentAction = z.infer<typeof PaymentActionSchema>;
export type AccessTier = z.infer<typeof AccessTierSchema>;
export type PaymentWebhookEvent = z.infer<typeof PaymentWebhookEventSchema>;
export type PaymentWebhookResponse = z.infer<typeof PaymentWebhookResponseSchema>;
export type KiwifyRawWebhookPayload = z.infer<typeof KiwifyRawWebhookPayloadSchema>;
