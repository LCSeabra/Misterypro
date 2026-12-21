import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { evaluateVerdict } from '@/lib/engine/evaluate-verdict';
import { matchesFolderUnlockAnswer } from '@/lib/engine/normalize-answer';
import {
  collectRequiredStoragePaths,
  projectTerminalState,
} from '@/lib/engine/terminal-projector';
import { parseTimedTranscript } from '@/lib/presentation/transcript-timestamps';
import { CaseDocumentsSpecSchema } from '../../scripts/pdf-templates/schema.ts';
import { renderUnifiedDossierHtml } from '../../scripts/pdf-templates/render-html.ts';
import { selectInitialPrintableDocuments } from '../../scripts/render-pdfs.ts';
import { validateCaseDirectory } from '../../scripts/validate-case.ts';

const CASE_SLUG = 'o-calice-das-completas';

describe('CASO #001 (Era Medieval) — Integridade, Grafo DAG, Anti-Spoiler & Advogado de Defesa', () => {
  const validated = validateCaseDirectory(CASE_SLUG);

  it('valida 100% do diretório cases-data/o-calice-das-completas (manifesto, era medieval sem vídeo e ativos)', () => {
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    expect(validated.meta.code).toBe('CASO #001');
    expect(validated.meta.era).toBe('medieval');
    expect(validated.blueprint.era).toBe('medieval');
    expect(validated.blueprint.folders).toHaveLength(4);
    expect(validated.blueprint.suspects).toHaveLength(4);
    expect(validated.blueprint.motives).toHaveLength(4);
    expect(validated.blueprint.hints).toHaveLength(6);

    // Coerência histórica: zero evidências de tipo video na Era Medieval
    const allEvidences = validated.blueprint.folders.flatMap((f) => f.evidences);
    expect(allEvidences.some((ev) => ev.type === 'video')).toBe(false);

    // Pelo menos 2 depoimentos reconstituídos com cenas sincronizadas e timestamps [MM:SS]
    const testimonies = allEvidences.filter((ev) => ev.type === 'testimony');
    expect(testimonies).toHaveLength(2);
    for (const t of testimonies) {
      expect(t.testimony_scenes?.length).toBeGreaterThanOrEqual(2);
      const timed = parseTimedTranscript(t.transcript).filter((s) => s.seconds !== null);
      expect(timed.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('ANTI-SPOILER FÍSICO: Dossiê Inicial Imprimível inclui apenas os 4 documentos do Lacre 01 e zero pistas trancadas', () => {
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const docsPath = path.join(process.cwd(), 'cases-data', CASE_SLUG, 'documents.json');
    const docsSpec = CaseDocumentsSpecSchema.parse(JSON.parse(fs.readFileSync(docsPath, 'utf8')));

    // Cobre todos os 5 arquétipos editoriais PDF no caso real
    const archetypes = new Set(docsSpec.documents.map((d) => d.archetype));
    expect(archetypes).toEqual(
      new Set(['official-report', 'ledger-receipt', 'ticket-stub', 'correspondence', 'press-clipping']),
    );

    const initialDocs = selectInitialPrintableDocuments(validated.blueprint, docsSpec.documents);
    expect(initialDocs).toHaveLength(4);
    expect(initialDocs.map((d) => d.doc_code)).toEqual(['DOC-01', 'DOC-02', 'DOC-03', 'DOC-04']);

    const dossierHtml = renderUnifiedDossierHtml(docsSpec, initialDocs, validated.meta.code);
    expect(dossierHtml).not.toContain('VERITAS');
    expect(dossierHtml).not.toContain('1298');
    expect(dossierHtml).not.toContain('900 florins');
    expect(dossierHtml).not.toContain('FALSIFICAÇÃO grosseira');
  });

  it('ANTI-SPOILER RUNTIME: estado inicial não vaza senhas (CXIV/VERITAS/1298), cenas trancadas nem a solução', () => {
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const bp = validated.blueprint;
    const initialFolders = bp.folders.filter((f) => f.is_initial).map((f) => f.id);
    const paths = collectRequiredStoragePaths(bp, initialFolders);

    // Jamais solicita assinatura de ativos dos lacres 02, 03 ou 04
    expect(paths.some((p) => p.includes('/lacre-02/'))).toBe(false);
    expect(paths.some((p) => p.includes('/lacre-03/'))).toBe(false);
    expect(paths.some((p) => p.includes('/lacre-04/'))).toBe(false);

    const dto = projectTerminalState({
      caseMeta: { slug: bp.slug, code: validated.meta.code, title: validated.meta.title },
      blueprint: bp,
      session: {
        id: '11111111-1111-4111-8111-111111111111',
        status: 'active',
        unlocked_folder_ids: initialFolders,
        revealed_hint_ids: [],
        verdict_attempts: 0,
        final_score: null,
        earned_badges: [],
      },
      signedUrlMap: Object.fromEntries(
        paths.map((p) => [p, `https://signed.local/${encodeURIComponent(p)}`]),
      ),
    });

    const serialized = JSON.stringify(dto);
    expect(serialized).not.toContain('VERITAS');
    expect(serialized).not.toContain('1298');
    expect(serialized).not.toContain('depoimento-tomas.mp3');
    expect(serialized).not.toContain('A Queda do Falso Prior');
    expect(dto.presentation.era).toBe('medieval');
    expect(dto.presentation.rank_labels.inspetor).toBe('Chanceler');
    expect(dto.resolution).toBeNull();
  });

  it('valida toda a cadeia DAG (CXIV -> VERITAS -> 1298) e a unicidade da sentença correta (Dom Gilberto + REL-02)', () => {
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const bp = validated.blueprint;
    const f2 = bp.folders.find((f) => f.id === 'folder_02_sacristia')!;
    const f3 = bp.folders.find((f) => f.id === 'folder_03_pericia_vigilia')!;
    const f4 = bp.folders.find((f) => f.id === 'folder_04_cripta_bula')!;

    expect(matchesFolderUnlockAnswer('cxiv', f2.unlock_answers)).toBe(true);
    expect(matchesFolderUnlockAnswer('114', f2.unlock_answers)).toBe(true);
    expect(matchesFolderUnlockAnswer('  véritas ', f3.unlock_answers)).toBe(true);
    expect(matchesFolderUnlockAnswer('1298', f4.unlock_answers)).toBe(true);

    const allFolderIds = bp.folders.map((f) => f.id);

    // Acusar o bode expiatório principal (Frei Severino) falha com 0/3
    const falseAccusation = evaluateVerdict({
      blueprint: bp,
      session: {
        status: 'active',
        unlocked_folder_ids: allFolderIds,
        revealed_hint_ids: [],
        wrong_unlock_attempts: 0,
        verdict_attempts: 0,
      },
      submission: {
        suspect_id: 'susp_severino',
        motive_id: 'mot_desvio_pigmentos',
        evidence_id: 'ev_livro_botica',
      },
    });
    expect(falseAccusation.ok).toBe(true);
    if (falseAccusation.ok) {
      expect(falseAccusation.resolved).toBe(false);
      expect(falseAccusation.matched_count).toBe(0);
    }

    // Sentença correta encerra de primeira com 1000 pts e todos os 3 selos
    const correctVerdict = evaluateVerdict({
      blueprint: bp,
      session: {
        status: 'active',
        unlocked_folder_ids: allFolderIds,
        revealed_hint_ids: [],
        wrong_unlock_attempts: 0,
        verdict_attempts: 0,
      },
      submission: {
        suspect_id: 'susp_gilberto',
        motive_id: 'mot_bula_reliquia',
        evidence_id: 'ev_testimony_sineiro',
      },
    });
    expect(correctVerdict.ok).toBe(true);
    if (correctVerdict.ok && correctVerdict.resolved) {
      expect(correctVerdict.resolved).toBe(true);
      expect(correctVerdict.correct).toBe(true);
      expect(correctVerdict.final_score).toBe(1000);
      expect(correctVerdict.earned_badges).toEqual([
        'acerto_de_primeira',
        'sem_dicas',
        'olho_clinico',
      ]);
    } else {
      throw new Error('Esperado veredito resolvido com sucesso.');
    }
  });
});
