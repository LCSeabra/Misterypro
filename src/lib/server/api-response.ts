import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

/**
 * Formato canônico de erro HTTP conforme docs/CONTRACTS.md:
 * { "error": { "code": "ERROR_CODE", "message": "Mensagem clara em PT-BR" } }
 */
export function apiError(status: number, code: string, message: string) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
      },
    },
    { status },
  );
}

export function apiValidationError(err: ZodError) {
  const firstIssue = err.issues[0];
  const detail = firstIssue ? firstIssue.message : 'Dados inválidos na requisição.';
  return apiError(400, 'INVALID_PAYLOAD', detail);
}

export class ApiServiceError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiServiceError';
    this.status = status;
    this.code = code;
  }
}

/**
 * Defesa anti-CSRF para rotas mutáveis autenticadas via cookies (`POST /api/sessions/*`, `/auth/signout`).
 * Rejeita requisições cross-origin quando o cabeçalho `Origin` não coincide com o host de destino.
 */
export function assertSameOrigin(request: Request): void {
  const originHeader = request.headers.get('origin');
  if (!originHeader) {
    return;
  }

  let originHost: string;
  try {
    originHost = new URL(originHeader).host.toLowerCase();
  } catch {
    throw new ApiServiceError(
      403,
      'CSRF_ORIGIN_MISMATCH',
      'Origem da requisição inválida.',
    );
  }

  const expectedHost = (
    request.headers.get('x-forwarded-host') ??
    request.headers.get('host') ??
    new URL(request.url).host
  )
    .split(',')[0]
    ?.trim()
    .toLowerCase();

  if (!expectedHost || originHost !== expectedHost) {
    throw new ApiServiceError(
      403,
      'CSRF_ORIGIN_MISMATCH',
      'Requisição cross-origin bloqueada por política de segurança.',
    );
  }
}

export function handleRouteError(err: unknown) {
  if (err instanceof ApiServiceError) {
    return apiError(err.status, err.code, err.message);
  }
  if (err instanceof ZodError) {
    return apiValidationError(err);
  }
  console.error('[API_ERROR]', err);
  return apiError(500, 'INTERNAL_SERVER_ERROR', 'Erro interno ao processar a solicitação.');
}
