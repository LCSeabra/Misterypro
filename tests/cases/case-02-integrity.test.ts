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

const CASE_SLUG = 'fita-sem-retorno';

describe('CASO #002 (Era Contemporânea • 1994) — Fita Sem Retorno: Integridade, Vídeo Hi8 & Anti-Entrega', () => {
  const validated = validateCaseDirectory(CASE_SLUG);

  it('valida 100% do diretório cases-data/fita-sem-retorno (prólogo vídeo, vídeo Hi8, 2 áudios K7, 5 dossiês profundos, 17 indícios, 9 dicas)', () => {
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const bp = validated.blueprint;
    expect(validated.meta.code).toBe('CASO #002');
    expect(validated.meta.era).toBe('contemporary');
    expect(bp.era).toBe('contemporary');
    expect(bp.preamble?.video_storage_path).toContain('prologo-fita-sem-retorno.webm');
    expect(bp.preamble?.duration_seconds).toBeGreaterThanOrEqual(55);

    expect(bp.folders).toHaveLength(4);
    expect(bp.suspects).toHaveLength(5);
    expect(bp.motives).toHaveLength(5);
    expect(bp.hints).toHaveLength(9);

    for (const s of bp.suspects) {
      expect(s.relationship_to_victim?.length).toBeGreaterThan(20);
      expect(s.suspected_motive?.length).toBeGreaterThan(20);
      expect(s.declared_alibi?.length).toBeGreaterThan(20);
      expect(s.interrogation_notes?.length).toBeGreaterThan(20);
    }

    const allEvidences = bp.folders.flatMap((f) => f.evidences);
    expect(allEvidences).toHaveLength(17);

    // Trilha D: 10 evidências visuais/interativas (restando apenas 3 PDFs puros: DOC-02, DOC-07 e DOC-09)
    const interactiveEvidences = allEvidences.filter((ev) => Boolean(ev.interactive_view));
    expect(interactiveEvidences).toHaveLength(10);
    const purePdfCodes = allEvidences
      .filter((ev) => ev.type === 'document' && !ev.interactive_view)
      .map((ev) => ev.code);
    expect(purePdfCodes).toEqual(['DOC-02', 'DOC-07', 'DOC-09']);

    // Coerência contemporânea: possui 1 vídeo real (Hi8) + 2 áudios K7 com timestamps [MM:SS]
    const videos = allEvidences.filter((e) => e.type === 'video');
    expect(videos).toHaveLength(1);
    expect(videos[0]?.id).toBe('ev_video_hi8_vitrine');
    expect(videos[0]?.poster_storage_path).toContain('hi8-vitrine-poster.webp');

    const audios = allEvidences.filter((e) => e.type === 'audio');
    expect(audios).toHaveLength(2);
    for (const media of [...videos, ...audios]) {
      const timed = parseTimedTranscript(media.transcript).filter((s) => s.seconds !== null);
      expect(timed.length).toBeGreaterThanOrEqual(4);
    }

    // 4 a 6 candidatos à prova-chave espalhados nas pastas
    const candidates = allEvidences.filter((e) => e.is_alibi_breaker_candidate);
    expect(candidates.length).toBeGreaterThanOrEqual(4);
    expect(candidates.length).toBeLessThanOrEqual(6);

    // Dicas Níveis 1 e 2 JAMAIS entregam as senhas literais; Nível 3 é emergencial (-250 pts)
    for (const h of bp.hints) {
      if (h.order <= 2) {
        expect(h.text.toUpperCase()).not.toContain('CHINATOWN');
        expect(h.text.toUpperCase()).not.toContain('CORTES');
        expect(h.text).not.toContain('472');
      } else {
        expect(h.order).toBe(3);
        expect(h.penalty_points).toBe(250);
      }
    }
  });

  it('ANTI-SPOILER FÍSICO & ANTI-ENTREGA: Dossiê Inicial só traz Pasta 01, cobre 5 arquétipos e VID-01 + DOC-11 não nomeiam o culpado', () => {
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const docsPath = path.join(process.cwd(), 'cases-data', CASE_SLUG, 'documents.json');
    const docsSpec = CaseDocumentsSpecSchema.parse(JSON.parse(fs.readFileSync(docsPath, 'utf8')));

    // Cobre todos os 5 arquétipos editoriais PDF
    const archetypes = new Set(docsSpec.documents.map((d) => d.archetype));
    expect(archetypes).toEqual(
      new Set(['official-report', 'ledger-receipt', 'ticket-stub', 'correspondence', 'press-clipping']),
    );

    // Anti-entrega nominal: DOC-11 (PDF + interactive_view) e VID-01 jamais citam Cláudio ou Meirelles
    const doc11 = docsSpec.documents.find((d) => d.doc_code === 'DOC-11')!;
    const doc11Manifest = validated.blueprint.folders
      .flatMap((f) => f.evidences)
      .find((e) => e.id === 'ev_rascunho_fita00')!;
    expect(JSON.stringify(doc11)).not.toMatch(/Cláudio|Meirelles/i);
    expect(JSON.stringify(doc11Manifest.interactive_view)).not.toMatch(/Cláudio|Meirelles/i);

    const vid01 = validated.blueprint.folders
      .flatMap((f) => f.evidences)
      .find((e) => e.id === 'ev_video_hi8_vitrine')!;
    expect(vid01.transcript ?? '').not.toMatch(/Cláudio|Meirelles/i);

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
    expect(dossierHtml).toContain('sheet--contemporary');
    expect(dossierHtml).not.toContain('CORTES');
    expect(dossierHtml).not.toContain('CPC-1988/047');
    expect(dossierHtml).not.toContain('Lumières');
    expect(dossierHtml).not.toContain('472');
  });

  it('ANTI-SPOILER RUNTIME: sessão inicial assina vídeo do prólogo e não vaza pastas 02–04 nem solução', () => {
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const bp = validated.blueprint;
    const initialFolders = bp.folders.filter((f) => f.is_initial).map((f) => f.id);
    const paths = collectRequiredStoragePaths(bp, initialFolders);

    expect(paths).toContain('fita-sem-retorno/prologo-fita-sem-retorno.webm');
    expect(paths).toContain('fita-sem-retorno/prologo-poster.webp');
    expect(paths).toContain('fita-sem-retorno/pasta-01/cena-sala-projecao-pericia.webp');
    expect(paths.some((p) => p.includes('/pasta-02/'))).toBe(false);
    expect(paths.some((p) => p.includes('/pasta-03/'))).toBe(false);
    expect(paths.some((p) => p.includes('/pasta-04/'))).toBe(false);

    const dto = projectTerminalState({
      caseMeta: { slug: bp.slug, code: validated.meta.code, title: validated.meta.title },
      blueprint: bp,
      session: {
        id: '22222222-2222-4222-8222-222222222222',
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
    expect(dto.preamble?.video_signed_url).toContain('prologo-fita-sem-retorno.webm');
    const doc01Dto = dto.folders[0]?.evidences.find((e) => e.code === 'DOC-01');
    expect(doc01Dto?.interactive_view?.kind).toBe('scene_hotspots');
    if (doc01Dto?.interactive_view?.kind === 'scene_hotspots') {
      expect(doc01Dto.interactive_view.image_signed_url).toContain('cena-sala-projecao-pericia.webp');
    }
    expect(dto.verdict_options.suspects).toHaveLength(5);
    expect(serialized).not.toContain('CORTES');
    expect(serialized).not.toContain('CPC-1988/047');
    expect(serialized).not.toContain('hi8-vitrine-locadora.webm');
    expect(serialized).not.toContain('O Crítico Por Trás da Lumières');
    expect(dto.resolution).toBeNull();
  });

  it('valida as 3 senhas sem chute (CHINATOWN 6 -> CORTES -> 472 1900) e unicidade do veredito (Cláudio + VID-01)', () => {
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const bp = validated.blueprint;
    const f2 = bp.folders.find((f) => f.id === 'folder_02_teletrim_clubes')!;
    const f3 = bp.folders.find((f) => f.id === 'folder_03_pericia_hi8')!;
    const f4 = bp.folders.find((f) => f.id === 'folder_04_cofre_imprensa')!;

    // CHINATOWN sozinho sem a conversão CR$->R$ falha!
    expect(matchesFolderUnlockAnswer('chinatown', f2.unlock_answers)).toBe(false);
    expect(matchesFolderUnlockAnswer('chinatown 6', f2.unlock_answers)).toBe(true);
    expect(matchesFolderUnlockAnswer('Chinatown R$ 6', f2.unlock_answers)).toBe(true);
    expect(matchesFolderUnlockAnswer('  cortes ', f3.unlock_answers)).toBe(true);
    expect(matchesFolderUnlockAnswer('472', f4.unlock_answers)).toBe(false);
    expect(matchesFolderUnlockAnswer('472 19:00', f4.unlock_answers)).toBe(true);
    expect(matchesFolderUnlockAnswer('19h00 472', f4.unlock_answers)).toBe(true);

    const allFolderIds = bp.folders.map((f) => f.id);

    // Armadilha principal (Dr. Eduardo Magalhães) falha
    const wrongEduardo = evaluateVerdict({
      blueprint: bp,
      session: {
        status: 'active',
        unlocked_folder_ids: allFolderIds,
        revealed_hint_ids: [],
        wrong_unlock_attempts: 0,
        verdict_attempts: 0,
      },
      submission: {
        suspect_id: 'susp_eduardo',
        motive_id: 'mot_terreno_construtora',
        evidence_id: 'ev_fax_construtora',
      },
    });
    expect(wrongEduardo.ok).toBe(true);
    if (wrongEduardo.ok) {
      expect(wrongEduardo.resolved).toBe(false);
      expect(wrongEduardo.matched_count).toBe(0);
    }

    // Veredito verdadeiro encerra de primeira com 1000 pts e 3 selos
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
        suspect_id: 'susp_claudio',
        motive_id: 'mot_laudo_patrimonial',
        evidence_id: 'ev_video_hi8_vitrine',
      },
    });
    expect(correctVerdict.ok).toBe(true);
    if (correctVerdict.ok && correctVerdict.resolved) {
      expect(correctVerdict.correct).toBe(true);
      expect(correctVerdict.final_score).toBe(1000);
      expect(correctVerdict.earned_badges).toEqual(
        expect.arrayContaining(['acerto_de_primeira', 'sem_dicas', 'olho_clinico']),
      );
    }
  });
});
