import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { validateCaseDirectory } from './validate-case.ts';

function inferContentType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.pdf') return 'application/pdf';
  if (ext === '.mp3') return 'audio/mpeg';
  if (ext === '.mp4') return 'video/mp4';
  if (ext === '.webm') return 'video/webm';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  return 'application/octet-stream';
}

function loadDotEnvLocal() {
  const envPath = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const rawVal = trimmed.slice(eqIndex + 1).trim();
    const unquoted = rawVal.replace(/^["']|["']$/g, '');
    if (!process.env[key]) {
      process.env[key] = unquoted;
    }
  }
}

async function main() {
  loadDotEnvLocal();

  const slug = process.argv[2];
  if (!slug) {
    console.error('Uso: npm run seed:case -- <slug>');
    process.exit(1);
  }

  const validated = validateCaseDirectory(slug);
  if (!validated.ok) {
    console.error(`❌ Abortado: validação falhou para '${slug}':`);
    for (const err of validated.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error(
      '❌ Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em .env.local antes de rodar seed:case.',
    );
    process.exit(1);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1. Garante bucket privado `case-assets`
  const { data: buckets } = await admin.storage.listBuckets();
  const hasBucket = buckets?.some((b) => b.id === 'case-assets');
  if (!hasBucket) {
    const { error: bucketError } = await admin.storage.createBucket('case-assets', {
      public: false,
    });
    if (bucketError) {
      throw new Error(`Falha ao criar bucket privado case-assets: ${bucketError.message}`);
    }
  }

  // 2. Upload dos ativos para o bucket privado
  for (const asset of validated.assetFiles) {
    const fileBuffer = fs.readFileSync(asset.localPath);
    const { error: uploadError } = await admin.storage
      .from('case-assets')
      .upload(asset.storagePath, fileBuffer, {
        contentType: inferContentType(asset.localPath),
        upsert: true,
      });

    if (uploadError) {
      throw new Error(`Falha no upload de '${asset.storagePath}': ${uploadError.message}`);
    }
    console.log(`  ↑ Enviado para case-assets/${asset.storagePath}`);
  }

  // 3. Upsert dos metadados públicos em public.cases
  const { data: caseRow, error: caseError } = await admin
    .from('cases')
    .upsert(validated.meta, { onConflict: 'slug' })
    .select('id, slug')
    .single();

  if (caseError || !caseRow) {
    throw new Error(`Falha ao gravar public.cases: ${caseError?.message ?? 'sem retorno'}`);
  }

  // 4. Upsert do Blueprint secreto em public.case_blueprints
  const { error: bpError } = await admin.from('case_blueprints').upsert(
    {
      case_id: caseRow.id,
      version: validated.blueprint.schema_version,
      blueprint: validated.blueprint,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'case_id' },
  );

  if (bpError) {
    throw new Error(`Falha ao gravar public.case_blueprints: ${bpError.message}`);
  }

  console.log(`✅ Seed completo para '${slug}' (case_id=${caseRow.id}).`);
}

main().catch((err) => {
  console.error('❌ Erro no seed:', err);
  process.exit(1);
});
