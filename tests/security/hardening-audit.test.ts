import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CaseBlueprintSchema } from '@/lib/contracts/case-blueprint.schema';
import { sanitizeNextPath } from '@/lib/security/safe-redirect';
import { assertSameOrigin } from '@/lib/server/api-response';
import { validateCaseDirectory } from '../../scripts/validate-case.ts';

const ROOT_DIR = path.resolve(__dirname, '../..');

describe('Auditoria de Segurança Pré-Git (Hardening)', () => {
  it('sanitizeNextPath bloqueia open-redirects (//, /\\, protocolos externos e CRLF) e preserva rotas internas', () => {
    expect(sanitizeNextPath(null)).toBe('/agencia');
    expect(sanitizeNextPath('')).toBe('/agencia');
    expect(sanitizeNextPath('//evil.com')).toBe('/agencia');
    expect(sanitizeNextPath('/\\evil.com')).toBe('/agencia');
    expect(sanitizeNextPath('https://evil.com/agencia')).toBe('/agencia');
    expect(sanitizeNextPath('javascript:alert(1)')).toBe('/agencia');
    expect(sanitizeNextPath('/agencia\r\nSet-Cookie: hacked=1')).toBe('/agencia');

    expect(sanitizeNextPath('/terminal/caso-01')).toBe('/terminal/caso-01');
    expect(sanitizeNextPath('/terminal/caso-01?view=suspects')).toBe(
      '/terminal/caso-01?view=suspects',
    );
  });

  it('assertSameOrigin bloqueia POST cross-origin (CSRF) e aceita mesma origem / x-forwarded-host', () => {
    const validReq = new Request('http://localhost:3000/api/sessions/start', {
      method: 'POST',
      headers: {
        origin: 'http://localhost:3000',
        host: 'localhost:3000',
      },
    });
    expect(() => assertSameOrigin(validReq)).not.toThrow();

    const proxiedReq = new Request('http://internal:3000/api/sessions/start', {
      method: 'POST',
      headers: {
        origin: 'https://agencia.vercel.app',
        'x-forwarded-host': 'agencia.vercel.app',
      },
    });
    expect(() => assertSameOrigin(proxiedReq)).not.toThrow();

    const csrfAttackReq = new Request('http://localhost:3000/api/sessions/start', {
      method: 'POST',
      headers: {
        origin: 'https://attacker.evil',
        host: 'localhost:3000',
      },
    });
    expect(() => assertSameOrigin(csrfAttackReq)).toThrowError(/cross-origin/i);
  });

  it('elimina interpolação bruta .or(...) em repositórios Supabase (prevenção de PostgREST filter injection)', () => {
    const repoSource = fs.readFileSync(
      path.join(ROOT_DIR, 'src/lib/server/supabase-session-repository.ts'),
      'utf8',
    );
    const codeWithoutComments = repoSource.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
    expect(codeWithoutComments).not.toContain('.or(`');
    expect(codeWithoutComments).not.toContain('.or(');
  });

  it('bloqueia path traversal em storage_path, slugs CLI inválidos e lacunas na ordem de dicas', () => {
    const traversalSlug = validateCaseDirectory('../secret');
    expect(traversalSlug.ok).toBe(false);

    const rawFixture = JSON.parse(
      fs.readFileSync(
        path.join(ROOT_DIR, 'cases-data/fixture-dev/case.manifest.json'),
        'utf8',
      ),
    );

    const withTraversalPath = structuredClone(rawFixture);
    withTraversalPath.printable_dossier_storage_path = 'fixture-dev/../../.env.local';
    expect(CaseBlueprintSchema.safeParse(withTraversalPath).success).toBe(false);

    const withHintGap = structuredClone(rawFixture);
    withHintGap.hints[1].order = 3; // Lacuna: 1 -> 3 (ausente 2)
    expect(CaseBlueprintSchema.safeParse(withHintGap).success).toBe(false);
  });
});
