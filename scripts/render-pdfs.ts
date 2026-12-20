import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { CaseBlueprintSchema } from '../src/lib/contracts/case-blueprint.schema.ts';
import { CaseDocumentsSpecSchema, type PdfDocumentSpec } from './pdf-templates/schema.ts';
import {
  renderSingleDocumentHtml,
  renderUnifiedDossierHtml,
} from './pdf-templates/render-html.ts';

function findHeadlessChromium(): string {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }

  const candidates = [
    // Windows
    path.join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Google\\Chrome\\Application\\chrome.exe'),
    path.join(process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)', 'Google\\Chrome\\Application\\chrome.exe'),
    path.join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Microsoft\\Edge\\Application\\msedge.exe'),
    path.join(process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)', 'Microsoft\\Edge\\Application\\msedge.exe'),
    // macOS
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    // Linux
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(
    'Nenhum executável Chrome/Edge encontrado para renderização PDF. Defina a variável CHROME_PATH.',
  );
}

function renderHtmlToPdf(chromiumPath: string, html: string, outputPdfPath: string) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agencia-pdf-'));
  const tmpHtmlPath = path.join(tmpDir, 'document.html');

  try {
    fs.mkdirSync(path.dirname(outputPdfPath), { recursive: true });
    fs.writeFileSync(tmpHtmlPath, html, 'utf8');

    const fileUrl = pathToFileURL(tmpHtmlPath).href;

    execFileSync(
      chromiumPath,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-sandbox',
        '--no-pdf-header-footer',
        `--print-to-pdf=${outputPdfPath}`,
        fileUrl,
      ],
      { stdio: 'pipe', timeout: 30_000 },
    );

    const header = fs.readFileSync(outputPdfPath).subarray(0, 5).toString('ascii');
    if (header !== '%PDF-') {
      throw new Error(`Arquivo gerado não é um PDF válido: ${outputPdfPath}`);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

/**
 * Filtra os documentos de `documents.json` garantindo proteção anti-spoiler física:
 * o Dossiê Inicial Imprimível recebe ESTRITAMENTE evidências de pastas `is_initial = true`.
 */
export function selectInitialPrintableDocuments(
  blueprint: ReturnType<typeof CaseBlueprintSchema.parse>,
  documents: readonly PdfDocumentSpec[],
): PdfDocumentSpec[] {
  const initialEvidenceIds = new Set<string>();
  for (const folder of blueprint.folders) {
    if (!folder.is_initial) continue;
    for (const ev of folder.evidences) {
      initialEvidenceIds.add(ev.id);
    }
  }

  return documents.filter((doc) => initialEvidenceIds.has(doc.evidence_id));
}

export function renderCasePdfs(slug: string) {
  if (!/^[a-z0-9-]+$/.test(slug)) {
    throw new Error(`Slug inválido '${slug}'.`);
  }

  const caseDir = path.join(process.cwd(), 'cases-data', slug);
  const manifestPath = path.join(caseDir, 'case.manifest.json');
  const metaPath = path.join(caseDir, 'case.meta.json');
  const docsPath = path.join(caseDir, 'documents.json');
  const assetsDir = path.resolve(caseDir, 'assets');

  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Manifesto não encontrado: ${manifestPath}`);
  }
  if (!fs.existsSync(docsPath)) {
    throw new Error(`Especificação de documentos não encontrada: ${docsPath}`);
  }

  const blueprint = CaseBlueprintSchema.parse(
    JSON.parse(fs.readFileSync(manifestPath, 'utf8')),
  );
  const meta = fs.existsSync(metaPath)
    ? (JSON.parse(fs.readFileSync(metaPath, 'utf8')) as { code?: string })
    : {};
  const docsSpec = CaseDocumentsSpecSchema.parse(
    JSON.parse(fs.readFileSync(docsPath, 'utf8')),
  );

  // Valida que todo evidence_id referenciado existe no manifesto do caso
  const allEvidenceIds = new Set(
    blueprint.folders.flatMap((folder) => folder.evidences.map((ev) => ev.id)),
  );
  for (const doc of docsSpec.documents) {
    if (!allEvidenceIds.has(doc.evidence_id)) {
      throw new Error(
        `documents.json referencia evidence_id '${doc.evidence_id}' inexistente em case.manifest.json.`,
      );
    }
  }

  const chromiumPath = findHeadlessChromium();
  const generatedFiles: string[] = [];

  // 1. Gera cada PDF individual
  for (const doc of docsSpec.documents) {
    const outPath = path.resolve(assetsDir, doc.output_relative_path);
    if (!outPath.startsWith(assetsDir + path.sep)) {
      throw new Error(`Path traversal bloqueado em output_relative_path: ${doc.output_relative_path}`);
    }
    const html = renderSingleDocumentHtml(doc, docsSpec.era);
    renderHtmlToPdf(chromiumPath, html, outPath);
    generatedFiles.push(outPath);
    console.log(`  📄 PDF gerado: cases-data/${slug}/assets/${doc.output_relative_path}`);
  }

  // 2. Compila o Dossiê Inicial Imprimível (ESTRITAMENTE pastas is_initial = true)
  const initialDocs = selectInitialPrintableDocuments(blueprint, docsSpec.documents);
  const expectedPrefix = `${slug}/`;
  if (!blueprint.printable_dossier_storage_path.startsWith(expectedPrefix)) {
    throw new Error(
      `printable_dossier_storage_path deve começar com '${expectedPrefix}'.`,
    );
  }
  const dossierRelPath = blueprint.printable_dossier_storage_path.slice(expectedPrefix.length);
  const dossierOutPath = path.resolve(assetsDir, dossierRelPath);
  if (!dossierOutPath.startsWith(assetsDir + path.sep)) {
    throw new Error(`Path traversal bloqueado em printable_dossier_storage_path.`);
  }
  const dossierHtml = renderUnifiedDossierHtml(
    docsSpec,
    initialDocs,
    meta.code ?? slug.toUpperCase(),
  );
  renderHtmlToPdf(chromiumPath, dossierHtml, dossierOutPath);
  generatedFiles.push(dossierOutPath);
  console.log(
    `  📚 Dossiê Inicial Imprimível gerado (${initialDocs.length} doc(s) iniciais, 0 trancados): cases-data/${slug}/assets/${dossierRelPath}`,
  );

  return { generatedFiles, initialDocCount: initialDocs.length };
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('render-pdfs.ts')
) {
  const slug = process.argv[2];
  if (!slug) {
    console.error('Uso: npm run render:pdfs -- <slug>');
    process.exit(1);
  }

  const result = renderCasePdfs(slug);
  console.log(
    `✅ Fábrica de PDFs concluída para '${slug}' (${result.generatedFiles.length} arquivos A4 vetoriais gerados).`,
  );
}
