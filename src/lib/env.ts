import { z } from 'zod';

const PublicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url('NEXT_PUBLIC_SUPABASE_URL deve ser uma URL válida.'),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1, 'NEXT_PUBLIC_SUPABASE_ANON_KEY é obrigatório.'),
  NEXT_PUBLIC_APP_URL: z.string().url().default('http://localhost:3000'),
  NEXT_PUBLIC_AUTH_OTP_CODE_ENABLED: z.enum(['true', 'false']).default('false'),
});

const ServerEnvSchema = PublicEnvSchema.extend({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, 'SUPABASE_SERVICE_ROLE_KEY é obrigatório no servidor.'),
  KIWIFY_WEBHOOK_SECRET: z.string().min(1).optional(),
  PAYMENT_PRODUCT_CASE_MAP: z.string().default('{}'),
});

export type PublicEnv = z.infer<typeof PublicEnvSchema>;
export type ServerEnv = z.infer<typeof ServerEnvSchema>;

export function getPublicEnv(): PublicEnv {
  return PublicEnvSchema.parse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
    NEXT_PUBLIC_AUTH_OTP_CODE_ENABLED:
      process.env.NEXT_PUBLIC_AUTH_OTP_CODE_ENABLED === 'true' ? 'true' : 'false',
  });
}

export function getServerEnv(): ServerEnv {
  if (typeof window !== 'undefined') {
    throw new Error('ANTI-SPOILER VIOLATION: getServerEnv() jamais pode ser executado no navegador.');
  }

  return ServerEnvSchema.parse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
    NEXT_PUBLIC_AUTH_OTP_CODE_ENABLED:
      process.env.NEXT_PUBLIC_AUTH_OTP_CODE_ENABLED === 'true' ? 'true' : 'false',
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    KIWIFY_WEBHOOK_SECRET: process.env.KIWIFY_WEBHOOK_SECRET,
    PAYMENT_PRODUCT_CASE_MAP: process.env.PAYMENT_PRODUCT_CASE_MAP ?? '{}',
  });
}
