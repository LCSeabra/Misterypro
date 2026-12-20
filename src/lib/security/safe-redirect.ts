const SAFE_INTERNAL_BASE = 'http://agencia.internal';

/**
 * Sanitiza parâmetros de redirecionamento pós-login (`?next=...`) prevenindo
 * open-redirects clássicos (`//evil.com`, `/\evil.com`, caracteres de controle ou URLs absolutas).
 */
export function sanitizeNextPath(
  nextParam: string | null | undefined,
  fallback: string = '/agencia',
): string {
  if (!nextParam) {
    return fallback;
  }

  const trimmed = nextParam.trim();
  // Deve iniciar com '/' simples (nunca '//' nem '/\') e não conter caracteres de controle
  if (!/^\/(?![/\\])[^\u0000-\u001f\u007f]*$/.test(trimmed)) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, SAFE_INTERNAL_BASE);
    if (parsed.origin !== SAFE_INTERNAL_BASE) {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
