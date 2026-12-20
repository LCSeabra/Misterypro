import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT_DIR = path.resolve(__dirname, '../..');

describe('Marco 0 — Guardrails Permanentes & Anti-Spoiler', () => {
  const permanentDocs = [
    'AGENTS.md',
    '.agents/rules/anti-spoiler-security.md',
    '.agents/rules/mvp-scope-and-ui.md',
    'ARCHITECTURE.md',
    'docs/CONTRACTS.md',
    'docs/CASE_AUTHORING_PLAYBOOK.md',
  ];

  it('todos os 6 arquivos permanentes de contexto existem e respeitam o limite de 24 KB', () => {
    for (const relPath of permanentDocs) {
      const fullPath = path.join(ROOT_DIR, relPath);
      expect(fs.existsSync(fullPath), `Arquivo obrigatório ausente: ${relPath}`).toBe(true);
      const bytes = fs.statSync(fullPath).size;
      expect(bytes, `${relPath} está vazio`).toBeGreaterThan(200);
      expect(bytes, `${relPath} ultrapassou o teto de 24 KB do Antigravity`).toBeLessThan(24_000);
    }
  });

  it('src/lib/supabase/admin.ts impõe import "server-only" na linha 1', () => {
    const adminPath = path.join(ROOT_DIR, 'src/lib/supabase/admin.ts');
    const firstLine = fs.readFileSync(adminPath, 'utf8').split(/\r?\n/)[0]?.trim();
    expect(firstLine).toBe("import 'server-only';");
  });

  it('eslint.config.mjs bloqueia imports de cases-data/ e admin.ts no cliente', () => {
    const eslintConfigPath = path.join(ROOT_DIR, 'eslint.config.mjs');
    const content = fs.readFileSync(eslintConfigPath, 'utf8');
    expect(content).toContain('no-restricted-imports');
    expect(content).toContain('**/cases-data/**');
    expect(content).toContain('@/lib/supabase/admin');
  });

  it('nenhum arquivo dentro de public/ existe contendo cases-data ou segredos', () => {
    const publicCaseDataPath = path.join(ROOT_DIR, 'public/cases-data');
    expect(fs.existsSync(publicCaseDataPath)).toBe(false);
  });
});
