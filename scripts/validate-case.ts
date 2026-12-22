import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { CaseBlueprintSchema } from '../src/lib/contracts/case-blueprint.schema.ts';
import { normalizeAnswer } from '../src/lib/engine/normalize-answer.ts';
import { CaseDocumentsSpecSchema } from './pdf-templates/schema.ts';

const SLUG_REGEX = /^[a-z0-9-]+$/;

const CaseMetaSchema = z.object({
  slug: z
    .string()
    .min(3)
    .regex(/^[a-z0-9-]+$/),
  code: z.string().min(1),
  era: z.enum(['contemporary', 'medieval', 'antiquity']).default('contemporary'),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  synopsis: z.string().min(1),
  difficulty: z.enum(['facil', 'medio', 'dificil']),
  estimated_minutes: z.number().int().positive(),
  cover_image_url: z.string().nullable(),
  status: z.enum(['draft', 'published', 'coming_soon']),
  season_number: z.number().int().min(1),
  order_index: z.number().int().min(1),
  has_gm_mode: z.boolean(),
});

export function validateCaseDirectory(slug: string) {
  if (!SLUG_REGEX.test(slug)) {
    return {
      ok: false as const,
      errors: [`Slug inválido '${slug}': use apenas letras minúsculas, números e hífens.`],
    };
  }

  const rootDir = process.cwd();
  const caseDir = path.join(rootDir, 'cases-data', slug);
  const metaPath = path.join(caseDir, 'case.meta.json');
  const manifestPath = path.join(caseDir, 'case.manifest.json');
  const docsSpecPath = path.join(caseDir, 'documents.json');
  const assetsRoot = path.resolve(caseDir, 'assets');

  const errors: string[] = [];

  if (!fs.existsSync(metaPath)) {
    errors.push(`Arquivo ausente: ${metaPath}`);
  }
  if (!fs.existsSync(manifestPath)) {
    errors.push(`Arquivo ausente: ${manifestPath}`);
  }

  if (errors.length > 0) {
    return { ok: false as const, errors };
  }

  const metaRaw = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  const manifestRaw = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  const metaParsed = CaseMetaSchema.safeParse(metaRaw);
  if (!metaParsed.success) {
    for (const issue of metaParsed.error.issues) {
      errors.push(`case.meta.json [${issue.path.join('.')}]: ${issue.message}`);
    }
  }

  const bpParsed = CaseBlueprintSchema.safeParse(manifestRaw);
  if (!bpParsed.success) {
    for (const issue of bpParsed.error.issues) {
      errors.push(`case.manifest.json [${issue.path.join('.')}]: ${issue.message}`);
    }
  }

  if (!metaParsed.success || !bpParsed.success) {
    return { ok: false as const, errors };
  }

  const meta = metaParsed.data;
  const blueprint = bpParsed.data;

  if (meta.slug !== slug || blueprint.slug !== slug) {
    errors.push(
      `Slug inconsistente: diretório='${slug}', meta='${meta.slug}', manifest='${blueprint.slug}'.`,
    );
  }

  if (meta.era !== blueprint.era) {
    errors.push(
      `Era inconsistente entre catálogo e blueprint: meta.era='${meta.era}', manifest.era='${blueprint.era}'.`,
    );
  }

  // Valida que toda senha de pasta trancada normaliza para string não-vazia
  for (const folder of blueprint.folders) {
    if (!folder.is_initial) {
      for (const ans of folder.unlock_answers) {
        if (normalizeAnswer(ans).length === 0) {
          errors.push(
            `Pasta '${folder.id}' possui senha inválida após normalização: '${ans}'.`,
          );
        }
      }
    }
  }

  // Coleta e valida existência local de todos os storage_paths
  const referencedPaths = new Set<string>();
  referencedPaths.add(blueprint.printable_dossier_storage_path);
  if (blueprint.preamble?.video_storage_path) {
    referencedPaths.add(blueprint.preamble.video_storage_path);
  }
  if (blueprint.preamble?.poster_storage_path) {
    referencedPaths.add(blueprint.preamble.poster_storage_path);
  }
  for (const suspect of blueprint.suspects) {
    referencedPaths.add(suspect.avatar_storage_path);
  }
  for (const folder of blueprint.folders) {
    for (const ev of folder.evidences) {
      referencedPaths.add(ev.storage_path);
      if (ev.poster_storage_path) {
        referencedPaths.add(ev.poster_storage_path);
      }
      if (ev.testimony_scenes) {
        for (const scene of ev.testimony_scenes) {
          referencedPaths.add(scene.image_storage_path);
        }
      }
      if (ev.interactive_view?.kind === 'scene_hotspots' && ev.interactive_view.image_storage_path) {
        referencedPaths.add(ev.interactive_view.image_storage_path);
      }
    }
  }
  if (blueprint.gm_layer?.guide_pdf_storage_path) {
    referencedPaths.add(blueprint.gm_layer.guide_pdf_storage_path);
  }

  const expectedPrefix = `${slug}/`;
  const assetFiles: Array<{ storagePath: string; localPath: string }> = [];

  for (const storagePath of referencedPaths) {
    if (!storagePath.startsWith(expectedPrefix)) {
      errors.push(
        `storage_path '${storagePath}' deve iniciar com o prefixo '${expectedPrefix}'.`,
      );
      continue;
    }
    const relativeAsset = storagePath.slice(expectedPrefix.length);
    const localPath = path.resolve(assetsRoot, relativeAsset);
    if (!localPath.startsWith(assetsRoot + path.sep)) {
      errors.push(`Path traversal bloqueado em storage_path '${storagePath}'.`);
      continue;
    }
    if (!fs.existsSync(localPath)) {
      errors.push(`Ativo local ausente para '${storagePath}': esperado em ${localPath}`);
    } else {
      assetFiles.push({ storagePath, localPath });
    }
  }

  if (fs.existsSync(docsSpecPath)) {
    const docsRaw = JSON.parse(fs.readFileSync(docsSpecPath, 'utf8'));
    const docsParsed = CaseDocumentsSpecSchema.safeParse(docsRaw);
    if (!docsParsed.success) {
      for (const issue of docsParsed.error.issues) {
        errors.push(`documents.json [${issue.path.join('.')}]: ${issue.message}`);
      }
    }
  }

  if (errors.length > 0) {
    return { ok: false as const, errors };
  }

  return {
    ok: true as const,
    meta,
    blueprint,
    assetFiles,
  };
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('validate-case.ts')) {
  const slug = process.argv[2];
  if (!slug) {
    console.error('Uso: npm run validate:case -- <slug>');
    process.exit(1);
  }

  const result = validateCaseDirectory(slug);
  if (!result.ok) {
    console.error(`❌ Falha na validação de '${slug}':`);
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `✅ Caso '${slug}' validado com sucesso (${result.blueprint.folders.length} pastas, ${result.assetFiles.length} ativos privados verificados).`,
  );
}
