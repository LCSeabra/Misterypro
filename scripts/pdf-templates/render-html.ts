import type { CaseDocumentsSpec, PdfDocumentSpec, PdfEra } from './schema.ts';
import {
  BASE_PRINT_CSS,
  escapeHtml,
  renderAntiquityMeanderSvg,
  renderEraSealSvg,
  renderMedievalIlluminatedFrameSvg,
} from './styles.ts';

function renderDocumentSheet(doc: PdfDocumentSpec, defaultEra: PdfEra): string {
  const era = doc.era_override ?? defaultEra;

  const metaHtml = doc.metadata
    .map(
      (item) =>
        `<div class="meta-item"><strong>${escapeHtml(item.label)}:</strong> ${escapeHtml(item.value)}</div>`,
    )
    .join('');

  const sectionsHtml = doc.sections
    .map((section) => {
      const heading = section.heading
        ? `<h3 class="section-heading">${escapeHtml(section.heading)}</h3>`
        : '';
      const paragraphs = section.paragraphs
        .map((p) => `<p>${escapeHtml(p)}</p>`)
        .join('');
      return `${heading}${paragraphs}`;
    })
    .join('');

  const ledgerHtml =
    doc.archetype === 'ledger-receipt' && doc.ledger_rows && doc.ledger_rows.length > 0
      ? `
        <table class="ledger-table">
          <thead>
            <tr>
              <th>Data</th>
              <th>Descrição</th>
              <th>Referência</th>
              <th class="amount">Valor</th>
            </tr>
          </thead>
          <tbody>
            ${doc.ledger_rows
              .map(
                (row) => `
                  <tr>
                    <td>${escapeHtml(row.date)}</td>
                    <td>${escapeHtml(row.description)}</td>
                    <td>${escapeHtml(row.reference ?? '—')}</td>
                    <td class="amount">${escapeHtml(row.amount)}</td>
                  </tr>
                `,
              )
              .join('')}
          </tbody>
        </table>
      `
      : '';

  const bodyWrapped =
    doc.archetype === 'correspondence'
      ? `<div class="doc-body correspondence-box">${sectionsHtml}</div>`
      : doc.archetype === 'press-clipping'
        ? `
          <div class="press-masthead">
            <p class="press-masthead-name">${escapeHtml(doc.header_institution)}</p>
            <p class="press-masthead-meta">${escapeHtml(doc.location_label)} • ${escapeHtml(doc.date_label)} • ${escapeHtml(doc.protocol_number)}</p>
          </div>
          <h2 class="press-headline">${escapeHtml(doc.title)}</h2>
          <div class="doc-body press-columns">${sectionsHtml}</div>
        `
        : doc.archetype === 'ticket-stub'
          ? `
            <div class="ticket-card">
              <div class="ticket-serial-bar">
                <span>AUTENTICAÇÃO: ${escapeHtml(doc.protocol_number)}</span>
                <span>CÓD: ${escapeHtml(doc.doc_code)}</span>
              </div>
              <div class="doc-body">${sectionsHtml}${ledgerHtml}</div>
            </div>
          `
          : `<div class="doc-body">${sectionsHtml}${ledgerHtml}</div>`;

  const footnotesHtml =
    doc.footnotes && doc.footnotes.length > 0
      ? `<ol class="footnotes">${doc.footnotes.map((fn) => `<li>${escapeHtml(fn)}</li>`).join('')}</ol>`
      : '';

  const signatureHtml = doc.signature_block
    ? `
      <div class="signature-block">
        <div class="signature-line">${escapeHtml(doc.signature_block.name)}</div>
        <p class="signature-role">${escapeHtml(doc.signature_block.role)}</p>
        ${doc.signature_block.note ? `<p class="signature-role">${escapeHtml(doc.signature_block.note)}</p>` : ''}
      </div>
    `
    : `<div class="signature-block"><p class="signature-role">${escapeHtml(doc.location_label)} • ${escapeHtml(doc.date_label)}</p></div>`;

  const sealHtml = doc.stamp_text ? renderEraSealSvg(era, doc.stamp_text) : '';
  const medievalFrame = era === 'medieval' ? renderMedievalIlluminatedFrameSvg() : '';
  const antiquityTop = era === 'antiquity' ? renderAntiquityMeanderSvg() : '';
  const antiquityBottom = era === 'antiquity' ? renderAntiquityMeanderSvg() : '';

  return `
    <section class="sheet sheet--${era}">
      ${medievalFrame}
      <div class="sheet-content">
        ${antiquityTop}
        <header class="doc-header">
          <div>
            <p class="doc-institution">${escapeHtml(doc.header_institution)}</p>
            <h1 class="doc-title">${escapeHtml(doc.title)}</h1>
            ${doc.subtitle ? `<p class="doc-subtitle">${escapeHtml(doc.subtitle)}</p>` : ''}
          </div>
          <div class="doc-protocol">
            <div><strong>${escapeHtml(doc.doc_code)}</strong></div>
            <div>${escapeHtml(doc.protocol_number)}</div>
            <div>${escapeHtml(doc.date_label)}</div>
          </div>
        </header>

        <div class="meta-grid">
          <div class="meta-item"><strong>Local:</strong> ${escapeHtml(doc.location_label)}</div>
          <div class="meta-item"><strong>Data:</strong> ${escapeHtml(doc.date_label)}</div>
          ${metaHtml}
        </div>

        ${bodyWrapped}
        ${footnotesHtml}
      </div>

      <div class="sheet-content">
        <footer class="doc-footer">
          ${signatureHtml}
          ${sealHtml}
        </footer>
        ${antiquityBottom}
      </div>
    </section>
  `;
}

function wrapHtmlDocument(title: string, bodyContent: string, era: PdfEra): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>${BASE_PRINT_CSS}</style>
</head>
<body class="doc-root doc-root--${era}">
  ${bodyContent}
</body>
</html>`;
}

export function renderSingleDocumentHtml(
  doc: PdfDocumentSpec,
  defaultEra: PdfEra,
): string {
  const effectiveEra = doc.era_override ?? defaultEra;
  return wrapHtmlDocument(
    `${doc.doc_code} — ${doc.title}`,
    renderDocumentSheet(doc, defaultEra),
    effectiveEra,
  );
}

/**
 * Compila o HTML completo do Dossiê Inicial Imprimível (Capa + Sumário + Documentos Iniciais).
 * IMPORTANTE: O chamador deve passar APENAS documentos pertencentes a pastas `is_initial = true`
 * para garantir proteção anti-spoiler física na versão impressa.
 */
export function renderUnifiedDossierHtml(
  spec: CaseDocumentsSpec,
  initialDocuments: readonly PdfDocumentSpec[],
  caseCode: string,
): string {
  const era = spec.era;
  const antiquityTop = era === 'antiquity' ? renderAntiquityMeanderSvg() : '';
  const antiquityBottom = era === 'antiquity' ? renderAntiquityMeanderSvg() : '';

  const tocItems = initialDocuments
    .map(
      (doc) =>
        `<li><strong>${escapeHtml(doc.doc_code)}</strong> — ${escapeHtml(doc.title)} (${escapeHtml(doc.date_label)})</li>`,
    )
    .join('');

  const coverHtml = `
    <section class="sheet sheet--${era} cover-sheet">
      ${era === 'medieval' ? renderMedievalIlluminatedFrameSvg() : ''}
      <div class="sheet-content">
        ${antiquityTop}
        <p class="cover-kicker">${escapeHtml(caseCode)} • DOSSIÊ IMPRIMÍVEL INICIAL</p>
        <h1 class="cover-title">${escapeHtml(spec.dossier_title)}</h1>
        <p class="cover-subtitle">${escapeHtml(spec.dossier_subtitle)}</p>

        <div class="doc-body" style="max-width: 86%; margin: 0 auto;">
          <p>${escapeHtml(spec.dossier_intro)}</p>
        </div>

        <div class="cover-toc">
          <h2>Documentos Liberados na Fase Inicial</h2>
          <ol>${tocItems}</ol>
        </div>

        <div class="cover-warning">
          <strong>Aviso Anti-Spoiler:</strong> Este caderno contém exclusivamente os documentos
          iniciais abertos no início da investigação. Arquivos lacrados adicionais e registros em
          áudio são liberados progressivamente no Terminal digital conforme suas deduções.
        </div>
      </div>

      <div class="sheet-content" style="display:flex; justify-content:center; padding-top: 16px;">
        ${renderEraSealSvg(era, spec.dossier_seal_label)}
      </div>
      ${antiquityBottom}
    </section>
  `;

  const pagesHtml = initialDocuments
    .map((doc) => renderDocumentSheet(doc, era))
    .join('\n');

  return wrapHtmlDocument(`${caseCode} — ${spec.dossier_title}`, `${coverHtml}\n${pagesHtml}`, era);
}
