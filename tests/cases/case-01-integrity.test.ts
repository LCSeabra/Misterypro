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

describe('CASO #001 (Era Medieval — Trilha B) — Prólogo 60s, 5 Suspeitos, 3 Charadas & Anti-Spoiler', () => {
  const validated = validateCaseDirectory(CASE_SLUG);

  it('valida 100% do diretório cases-data/o-calice-das-completas (prólogo em vídeo, 5 dossiês profundos, 16 indícios, 9 dicas)', () => {
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const bp = validated.blueprint;
    expect(validated.meta.code).toBe('CASO #001');
    expect(validated.meta.era).toBe('medieval');
    expect(bp.era).toBe('medieval');
    expect(bp.preamble?.video_storage_path).toContain('prologo-calice-completas.webm');
    expect(bp.preamble?.duration_seconds).toBeGreaterThanOrEqual(50);

    expect(bp.folders).toHaveLength(4);
    expect(bp.suspects).toHaveLength(5);
    expect(bp.motives).toHaveLength(5);
    expect(bp.hints).toHaveLength(9);

    // Todos os 5 suspeitos possuem dossiê completo (vínculo, móvel suspeito, álibi declarado e notas)
    for (const s of bp.suspects) {
      expect(s.relationship_to_victim?.length).toBeGreaterThan(20);
      expect(s.suspected_motive?.length).toBeGreaterThan(20);
      expect(s.declared_alibi?.length).toBeGreaterThan(20);
      expect(s.interrogation_notes?.length).toBeGreaterThan(20);
    }

    // Coerência histórica: zero evidências de tipo video dentro das pastas na Era Medieval
    const allEvidences = bp.folders.flatMap((f) => f.evidences);
    expect(allEvidences).toHaveLength(16);
    expect(allEvidences.some((ev) => ev.type === 'video')).toBe(false);

    // Trilha D: 10 evidências visuais/interativas (restando apenas 3 PDFs puros: DOC-02, DOC-07 e DOC-09)
    const interactiveEvidences = allEvidences.filter((ev) => Boolean(ev.interactive_view));
    expect(interactiveEvidences).toHaveLength(10);
    const purePdfCodes = allEvidences
      .filter((ev) => ev.type === 'document' && !ev.interactive_view)
      .map((ev) => ev.code);
    expect(purePdfCodes).toEqual(['DOC-02', 'DOC-07', 'DOC-09']);

    // 2 depoimentos reconstituídos com cenas sincronizadas e timestamps [MM:SS]
    const testimonies = allEvidences.filter((ev) => ev.type === 'testimony');
    expect(testimonies).toHaveLength(2);
    for (const t of testimonies) {
      expect(t.testimony_scenes?.length).toBeGreaterThanOrEqual(2);
      const timed = parseTimedTranscript(t.transcript).filter((s) => s.seconds !== null);
      expect(timed.length).toBeGreaterThanOrEqual(3);
    }

    // Política de dicas em 3 níveis: Níveis 1 e 2 JAMAIS entregam as senhas literais; Nível 3 é emergencial (-250 pts)
    for (const h of bp.hints) {
      if (h.order <= 2) {
        expect(h.text.toUpperCase()).not.toContain('ARSENICUM');
        expect(h.text.toUpperCase()).not.toContain('VERITAS');
        expect(h.text).not.toContain('1298');
      } else {
        expect(h.order).toBe(3);
        expect(h.penalty_points).toBe(250);
      }
    }
  });

  it('ANTI-SPOILER FÍSICO: Dossiê Inicial Imprimível inclui apenas os 5 documentos do Lacre 01 com textura de pergaminho full-bleed', () => {
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const docsPath = path.join(process.cwd(), 'cases-data', CASE_SLUG, 'documents.json');
    const docsSpec = CaseDocumentsSpecSchema.parse(JSON.parse(fs.readFileSync(docsPath, 'utf8')));

    // Anti-entrega: DOC-08 não entrega os nomes das Horas, e DOC-11 + REL-02 não nomeiam o culpado (PDF + interactive_view)
    const doc08 = docsSpec.documents.find((d) => d.doc_code === 'DOC-08')!;
    const doc08Manifest = validated.blueprint.folders
      .flatMap((f) => f.evidences)
      .find((e) => e.id === 'ev_bilhete_acrostico')!;
    const doc08Text = `${JSON.stringify(doc08.sections)} ${JSON.stringify(doc08Manifest.interactive_view)}`;
    for (const hourName of ['Matinas', 'Prima', 'Terça', 'Sexta', 'Noa', 'Vésperas', 'Completas']) {
      expect(doc08Text).not.toContain(hourName);
    }

    const doc11 = docsSpec.documents.find((d) => d.doc_code === 'DOC-11')!;
    const doc11Manifest = validated.blueprint.folders
      .flatMap((f) => f.evidences)
      .find((e) => e.id === 'ev_folio_cxiv')!;
    expect(JSON.stringify(doc11)).not.toContain('Gilberto');
    expect(JSON.stringify(doc11Manifest.interactive_view)).not.toContain('Gilberto');

    const rel02 = validated.blueprint.folders
      .flatMap((f) => f.evidences)
      .find((e) => e.id === 'ev_testimony_sineiro')!;
    expect(rel02.transcript ?? '').not.toContain('Gilberto');

    // Cobre todos os 5 arquétipos editoriais PDF no caso real
    const archetypes = new Set(docsSpec.documents.map((d) => d.archetype));
    expect(archetypes).toEqual(
      new Set(['official-report', 'ledger-receipt', 'ticket-stub', 'correspondence', 'press-clipping']),
    );

    const initialDocs = selectInitialPrintableDocuments(validated.blueprint, docsSpec.documents);
    expect(initialDocs).toHaveLength(5);
    expect(initialDocs.map((d) => d.doc_code)).toEqual([
      'DOC-01',
      'DOC-02',
      'DOC-03',
      'DOC-04',
      'DOC-05',
    ]);

    const dossierHtml = renderUnifiedDossierHtml(docsSpec, initialDocs, validated.meta.code);
    expect(dossierHtml).toContain('doc-root--medieval');
    expect(dossierHtml).toContain('medieval-frame-ornament');
    expect(dossierHtml).not.toContain('VERITAS');
    expect(dossierHtml).not.toContain('1298');
    expect(dossierHtml).not.toContain('900 florins');
    expect(dossierHtml).not.toContain('FALSIFICAÇÃO grosseira');
  });

  it('ANTI-SPOILER RUNTIME: estado inicial assina vídeo do prólogo, projeta 5 dossiês e não vaza segredos dos lacres 02–04', () => {
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const bp = validated.blueprint;
    const initialFolders = bp.folders.filter((f) => f.is_initial).map((f) => f.id);
    const paths = collectRequiredStoragePaths(bp, initialFolders);

    expect(paths).toContain('o-calice-das-completas/prologo-calice-completas.webm');
    expect(paths).toContain('o-calice-das-completas/prologo-poster.webp');
    expect(paths).toContain('o-calice-das-completas/lacre-01/cena-scriptorium-pericia.webp');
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
    expect(dto.preamble?.video_signed_url).toContain('prologo-calice-completas.webm');
    const doc01Dto = dto.folders[0]?.evidences.find((e) => e.code === 'DOC-01');
    expect(doc01Dto?.interactive_view?.kind).toBe('scene_hotspots');
    if (doc01Dto?.interactive_view?.kind === 'scene_hotspots') {
      expect(doc01Dto.interactive_view.image_signed_url).toContain('cena-scriptorium-pericia.webp');
    }
    expect(dto.verdict_options.suspects).toHaveLength(5);
    expect(dto.verdict_options.suspects[2]?.declared_alibi).toContain('20h20');
    expect(serialized).not.toContain('VERITAS');
    expect(serialized).not.toContain('1298');
    expect(serialized).not.toContain('CDXX');
    expect(serialized).not.toContain('depoimento-tomas.mp3');
    expect(serialized).not.toContain('A Queda do Falso Prior');
    expect(dto.resolution).toBeNull();
  });

  it('valida as 3 charadas endurecidas (ARSENICUM 2 -> VERITAS -> 1298) e a unicidade da sentença (Dom Gilberto + REL-02)', () => {
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const bp = validated.blueprint;
    const f2 = bp.folders.find((f) => f.id === 'folder_02_sacristia')!;
    const f3 = bp.folders.find((f) => f.id === 'folder_03_pericia_vigilia')!;
    const f4 = bp.folders.find((f) => f.id === 'folder_04_cripta_bula')!;

    // Lacre 02 exige a conversão onça->dracma (nome + déficit 2); nome isolado não passa
    expect(matchesFolderUnlockAnswer('arsênico', f2.unlock_answers)).toBe(false);
    expect(matchesFolderUnlockAnswer('arsenicum', f2.unlock_answers)).toBe(false);
    expect(matchesFolderUnlockAnswer('arsênico 2', f2.unlock_answers)).toBe(true);
    expect(matchesFolderUnlockAnswer('arsenicum album 2', f2.unlock_answers)).toBe(true);
    expect(matchesFolderUnlockAnswer('  véritas ', f3.unlock_answers)).toBe(true);
    expect(matchesFolderUnlockAnswer('1298', f4.unlock_answers)).toBe(true);
    expect(matchesFolderUnlockAnswer('mccxcviii', f4.unlock_answers)).toBe(true);

    const allFolderIds = bp.folders.map((f) => f.id);

    // Acusar Frei Malaquias (novo 5º suspeito) falha
    const wrongMalaquias = evaluateVerdict({
      blueprint: bp,
      session: {
        status: 'active',
        unlocked_folder_ids: allFolderIds,
        revealed_hint_ids: [],
        wrong_unlock_attempts: 0,
        verdict_attempts: 0,
      },
      submission: {
        suspect_id: 'susp_malaquias',
        motive_id: 'mot_desvio_telhado',
        evidence_id: 'ev_acareacao_malaquias',
      },
    });
    expect(wrongMalaquias.ok).toBe(true);
    if (wrongMalaquias.ok) {
      expect(wrongMalaquias.resolved).toBe(false);
      expect(wrongMalaquias.matched_count).toBe(0);
    }

    // Sentença correta encerra de primeira com 1000 pts e 3 selos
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
