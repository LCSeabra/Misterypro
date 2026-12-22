import { describe, expect, it } from 'vitest';
import { CaseBlueprintSchema } from '@/lib/contracts/case-blueprint.schema';
import {
  renderSingleDocumentHtml,
  renderUnifiedDossierHtml,
} from '../../scripts/pdf-templates/render-html.ts';
import type { CaseDocumentsSpec, PdfDocumentSpec } from '../../scripts/pdf-templates/schema.ts';
import { selectInitialPrintableDocuments } from '../../scripts/render-pdfs.ts';

function makeDoc(overrides: Partial<PdfDocumentSpec> = {}): PdfDocumentSpec {
  return {
    evidence_id: 'ev_open',
    output_relative_path: 'pasta-01/doc.pdf',
    archetype: 'official-report',
    doc_code: 'DOC-01',
    header_institution: 'Instituição de Teste',
    title: 'Documento de Teste',
    date_label: 'Ano 1348',
    location_label: 'Local Teste',
    protocol_number: 'PROT-01',
    stamp_text: 'SIGILLUM',
    metadata: [{ label: 'Autor', value: 'Escriba <script>alert(1)</script>' }],
    sections: [{ heading: 'Relato', paragraphs: ['Parágrafo de prova.'] }],
    ...overrides,
  };
}

describe('Fábrica Multi-Era HTML/CSS -> PDF A4', () => {
  it('renderiza skins distintas e selos SVG autênticos para Contemporânea, Idade Média e Antiguidade', () => {
    const contemporaryHtml = renderSingleDocumentHtml(makeDoc(), 'contemporary');
    expect(contemporaryHtml).toContain('sheet--contemporary');
    expect(contemporaryHtml).toContain('era-seal--contemporary');
    // Garante escape de HTML/XSS
    expect(contemporaryHtml).not.toContain('<script>alert(1)</script>');
    expect(contemporaryHtml).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');

    const medievalHtml = renderSingleDocumentHtml(
      makeDoc({ archetype: 'correspondence' }),
      'medieval',
    );
    expect(medievalHtml).toContain('sheet--medieval');
    expect(medievalHtml).toContain('doc-root--medieval');
    expect(medievalHtml).toContain('medieval-frame-ornament');
    expect(medievalHtml).toContain('era-seal--medieval');
    expect(medievalHtml).toContain('correspondence-box');

    const antiquityHtml = renderSingleDocumentHtml(
      makeDoc({
        archetype: 'ledger-receipt',
        ledger_rows: [{ date: 'Idos de Março', description: 'Tributo', amount: '400 Denários' }],
      }),
      'antiquity',
    );
    expect(antiquityHtml).toContain('sheet--antiquity');
    expect(antiquityHtml).toContain('era-seal--antiquity');
    expect(antiquityHtml).toContain('antiquity-border');
    expect(antiquityHtml).toContain('400 Denários');
  });

  it('permite era_override por documento (ex.: pergaminho medieval em caso contemporâneo)', () => {
    const html = renderSingleDocumentHtml(
      makeDoc({ era_override: 'medieval' }),
      'contemporary',
    );
    expect(html).toContain('sheet--medieval');
    expect(html).toContain('era-seal--medieval');
  });

  it('renderiza os novos arquétipos press-clipping (2 colunas) e ticket-stub (comprovante autenticado) nas 3 eras', () => {
    for (const era of ['contemporary', 'medieval', 'antiquity'] as const) {
      const pressHtml = renderSingleDocumentHtml(
        makeDoc({
          archetype: 'press-clipping',
          title: 'Manchete Forense Extra',
        }),
        era,
      );
      expect(pressHtml).toContain(`sheet--${era}`);
      expect(pressHtml).toContain('press-masthead');
      expect(pressHtml).toContain('press-headline');
      expect(pressHtml).toContain('press-columns');

      const ticketHtml = renderSingleDocumentHtml(
        makeDoc({
          archetype: 'ticket-stub',
          protocol_number: 'TCK-9901',
        }),
        era,
      );
      expect(ticketHtml).toContain(`sheet--${era}`);
      expect(ticketHtml).toContain('ticket-card');
      expect(ticketHtml).toContain('ticket-serial-bar');
      expect(ticketHtml).toContain('AUTENTICAÇÃO: TCK-9901');
    }
  });

  it('ANTI-SPOILER: exclui documentos de pastas trancadas (is_initial = false) do Dossiê Inicial Imprimível', () => {
    const blueprint = CaseBlueprintSchema.parse({
      schema_version: 1,
      slug: 'caso-medieval-teste',
      era: 'medieval',
      printable_dossier_storage_path: 'caso-medieval-teste/dossie.pdf',
      scoring: {
        base_points: 1000,
        wrong_verdict_penalty: 150,
        min_solved_points: 100,
        max_verdict_attempts: 3,
      },
      suspects: [
        { id: 's1', name: 'Frei A', role: 'Monge', avatar_storage_path: 'x/a.webp', short_bio: 'A' },
        { id: 's2', name: 'Lorde B', role: 'Nobre', avatar_storage_path: 'x/b.webp', short_bio: 'B' },
      ],
      motives: [
        { id: 'm1', label: 'Motivo 1' },
        { id: 'm2', label: 'Motivo 2' },
      ],
      folders: [
        {
          id: 'f1',
          code: 'LACRE 01',
          title: 'Inicial',
          is_initial: true,
          hidden_until_unlocked: false,
          lock_prompt: null,
          unlock_answers: [],
          unlock_success_message: null,
          evidences: [
            {
              id: 'ev_open',
              code: 'DOC-01',
              title: 'Manuscrito Inicial',
              type: 'document',
              mime_type: 'application/pdf',
              storage_path: 'caso-medieval-teste/f1/doc1.pdf',
              summary: 'Inicial',
              transcript: null,
              is_alibi_breaker_candidate: true,
            },
          ],
        },
        {
          id: 'f2',
          code: 'LACRE 02',
          title: 'Cripta Trancada',
          is_initial: false,
          hidden_until_unlocked: false,
          lock_prompt: 'Palavra-chave:',
          unlock_answers: ['ABBA'],
          unlock_success_message: 'Selo rompido',
          evidences: [
            {
              id: 'ev_locked_secret',
              code: 'DOC-02',
              title: 'Confissão Trancada',
              type: 'document',
              mime_type: 'application/pdf',
              storage_path: 'caso-medieval-teste/f2/doc2.pdf',
              summary: 'Trancada',
              transcript: null,
              is_alibi_breaker_candidate: true,
            },
          ],
        },
      ],
      hints: [],
      solution: {
        culprit_suspect_id: 's1',
        motive_id: 'm1',
        key_evidence_id: 'ev_locked_secret',
        debriefing_title: 'Fim',
        debriefing_markdown: 'Resumo',
        timeline: [{ time: 'Matinas', event: 'Ato' }],
      },
      gm_layer: null,
    });

    const docs: PdfDocumentSpec[] = [
      makeDoc({ evidence_id: 'ev_open', title: 'Manuscrito Público Inicial' }),
      makeDoc({
        evidence_id: 'ev_locked_secret',
        doc_code: 'DOC-02',
        title: 'CONFISSAO_SECRETA_NAO_IMPRIMIR_Z99',
        sections: [{ paragraphs: ['TEXTO_TRANCADO_PROIBIDO_NO_DOSSIE'] }],
      }),
    ];

    const initialOnly = selectInitialPrintableDocuments(blueprint, docs);
    expect(initialOnly).toHaveLength(1);
    expect(initialOnly[0]?.evidence_id).toBe('ev_open');

    const spec: CaseDocumentsSpec = {
      schema_version: 1,
      era: 'medieval',
      dossier_title: 'Inquérito da Abadia',
      dossier_subtitle: 'Manuscritos Iniciais',
      dossier_intro: 'Introdução.',
      dossier_seal_label: 'CURIA',
      documents: docs,
    };

    const dossierHtml = renderUnifiedDossierHtml(spec, initialOnly, 'CASO #M1');
    expect(dossierHtml).toContain('Manuscrito Público Inicial');
    expect(dossierHtml).not.toContain('CONFISSAO_SECRETA_NAO_IMPRIMIR_Z99');
    expect(dossierHtml).not.toContain('TEXTO_TRANCADO_PROIBIDO_NO_DOSSIE');
  });
});
