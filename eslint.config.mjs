import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FlatCompat } from '@eslint/eslintrc';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  {
    ignores: ['.next/**', 'node_modules/**', 'coverage/**', 'next-env.d.ts'],
  },
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      // Anti-Spoiler Guardrail: src/ MUST NEVER import offline case files from cases-data/
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/cases-data/**', '../cases-data/**', '../../cases-data/**', 'cases-data/**'],
              message:
                'ANTI-SPOILER VIOLATION: Arquivos em src/ nunca podem importar de cases-data/. Os casos devem ser lidos exclusivamente do Supabase via server-only.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/components/**/*.{ts,tsx}'],
    rules: {
      // Anti-Spoiler Guardrail: Client UI components MUST NEVER import server-only admin client or secret blueprint schema
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '**/cases-data/**',
                '@/lib/supabase/admin',
                '**/lib/supabase/admin',
                '@/lib/contracts/case-blueprint.schema',
                '**/case-blueprint.schema',
                '@/lib/engine/**',
                '**/lib/engine/**',
              ],
              message:
                'ANTI-SPOILER VIOLATION: Componentes de UI nunca podem importar admin.ts, case-blueprint.schema, src/lib/engine/ ou cases-data/. Consuma apenas TerminalStateDTO.',
            },
          ],
        },
      ],
    },
  },
];

export default eslintConfig;
