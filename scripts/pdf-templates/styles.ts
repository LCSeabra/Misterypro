import type { PdfEra } from './schema.ts';

export function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function renderEraSealSvg(era: PdfEra, label: string): string {
  const safeLabel = escapeHtml(label.toUpperCase().slice(0, 22));

  if (era === 'medieval') {
    // Selo de Cera Carmesim vetorial
    return `
      <svg class="era-seal era-seal--medieval" viewBox="0 0 140 140" width="108" height="108" aria-hidden="true">
        <defs>
          <radialGradient id="waxGrad" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#b8322a" />
            <stop offset="65%" stop-color="#8b1d18" />
            <stop offset="100%" stop-color="#580e0b" />
          </radialGradient>
        </defs>
        <path d="M70,8 C85,6 97,14 109,22 C121,30 132,42 133,57 C134,72 129,88 122,102 C115,116 102,128 86,131 C70,134 52,132 37,124 C22,116 12,102 9,86 C6,70 9,52 17,37 C25,22 39,13 54,10 Z" fill="url(#waxGrad)" stroke="#470907" stroke-width="2" />
        <circle cx="70" cy="70" r="46" fill="none" stroke="#e4b6a8" stroke-opacity="0.6" stroke-width="2" stroke-dasharray="4 3" />
        <circle cx="70" cy="70" r="39" fill="none" stroke="#f0d5c8" stroke-opacity="0.45" stroke-width="1" />
        <text x="70" y="67" text-anchor="middle" fill="#f7e2d5" font-family="Georgia, serif" font-size="9.5" font-weight="bold" letter-spacing="1.2">${safeLabel}</text>
        <text x="70" y="83" text-anchor="middle" fill="#e4b6a8" font-family="Georgia, serif" font-size="7.5" letter-spacing="2">SIGILLUM</text>
      </svg>
    `;
  }

  if (era === 'antiquity') {
    // Carimbo Epigráfico de Terracota / Bronze
    return `
      <svg class="era-seal era-seal--antiquity" viewBox="0 0 180 72" width="150" height="60" aria-hidden="true">
        <rect x="4" y="4" width="172" height="64" fill="none" stroke="#8a4b2a" stroke-width="2.5" />
        <rect x="9" y="9" width="162" height="54" fill="none" stroke="#8a4b2a" stroke-width="1" />
        <line x1="20" y1="22" x2="160" y2="22" stroke="#8a4b2a" stroke-width="0.9" />
        <line x1="20" y1="50" x2="160" y2="50" stroke="#8a4b2a" stroke-width="0.9" />
        <text x="90" y="40" text-anchor="middle" fill="#7c3d1e" font-family="Georgia, serif" font-size="11" font-weight="bold" letter-spacing="2">${safeLabel}</text>
      </svg>
    `;
  }

  // Carimbo Oficial Retangular Rotacionado (Era Contemporânea)
  return `
    <svg class="era-seal era-seal--contemporary" viewBox="0 0 210 74" width="168" height="60" aria-hidden="true">
      <g transform="rotate(-5 105 37)">
        <rect x="6" y="8" width="198" height="58" rx="4" fill="none" stroke="#b91c1c" stroke-width="3" stroke-opacity="0.82" />
        <rect x="11" y="13" width="188" height="48" rx="2" fill="none" stroke="#b91c1c" stroke-width="1" stroke-opacity="0.65" />
        <text x="105" y="42" text-anchor="middle" fill="#b91c1c" fill-opacity="0.86" font-family="'Courier New', monospace" font-size="13" font-weight="bold" letter-spacing="2.2">${safeLabel}</text>
      </g>
    </svg>
  `;
}

export function renderAntiquityMeanderSvg(): string {
  return `
    <svg class="antiquity-border" viewBox="0 0 600 16" width="100%" height="14" preserveAspectRatio="none" aria-hidden="true">
      <line x1="0" y1="2" x2="600" y2="2" stroke="#8a4b2a" stroke-width="1.5" />
      <line x1="0" y1="14" x2="600" y2="14" stroke="#8a4b2a" stroke-width="1.5" />
      <path d="M0,8 L600,8" stroke="#8a4b2a" stroke-width="4" stroke-dasharray="10 6 4 6" stroke-opacity="0.55" />
    </svg>
  `;
}

export const BASE_PRINT_CSS = `
  @page {
    size: A4;
    margin: 14mm 14mm 16mm 14mm;
  }

  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: #111827;
  }

  .sheet {
    position: relative;
    min-height: 262mm;
    padding: 12mm 12mm 14mm 12mm;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    page-break-after: always;
    break-after: page;
  }

  .sheet:last-child {
    page-break-after: auto;
    break-after: auto;
  }

  /* ==================== ERA CONTEMPORÂNEA ==================== */
  .sheet--contemporary {
    background: #fafafa;
    border: 1px solid #cbd5e1;
    font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
    color: #0f172a;
  }

  .sheet--contemporary .doc-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    border-bottom: 2px solid #0f172a;
    padding-bottom: 10px;
    margin-bottom: 16px;
  }

  .sheet--contemporary .doc-institution {
    font-size: 10pt;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #334155;
    margin: 0 0 4px 0;
  }

  .sheet--contemporary .doc-title {
    font-size: 16pt;
    font-weight: 800;
    margin: 0;
    color: #0f172a;
  }

  .sheet--contemporary .doc-protocol {
    font-family: "Consolas", "Courier New", monospace;
    font-size: 9pt;
    background: #e2e8f0;
    padding: 4px 8px;
    border: 1px solid #94a3b8;
    border-radius: 3px;
    text-align: right;
  }

  .sheet--contemporary .meta-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px 14px;
    background: #f1f5f9;
    border: 1px solid #cbd5e1;
    padding: 10px 12px;
    margin-bottom: 16px;
    font-size: 9.5pt;
  }

  .sheet--contemporary .section-heading {
    font-size: 10.5pt;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    border-bottom: 1px solid #cbd5e1;
    padding-bottom: 3px;
    margin: 14px 0 8px 0;
    color: #1e293b;
  }

  /* ==================== IDADE MÉDIA ==================== */
  .sheet--medieval {
    background: #f9f4e8;
    border: 3px double #6e4f32;
    font-family: Georgia, "Palatino Linotype", "Book Antiqua", serif;
    color: #241911;
  }

  .sheet--medieval .doc-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    border-bottom: 2px solid #7f1d1d;
    padding-bottom: 10px;
    margin-bottom: 16px;
  }

  .sheet--medieval .doc-institution {
    font-size: 9.5pt;
    font-style: italic;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: #7f1d1d;
    margin: 0 0 4px 0;
  }

  .sheet--medieval .doc-title {
    font-size: 17pt;
    font-weight: 700;
    margin: 0;
    color: #1c120b;
  }

  .sheet--medieval .doc-protocol {
    font-size: 9pt;
    font-style: italic;
    color: #5c4028;
    border: 1px solid #a88760;
    background: #f3ead6;
    padding: 5px 9px;
    text-align: right;
  }

  .sheet--medieval .meta-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px 14px;
    border-top: 1px solid #a88760;
    border-bottom: 1px solid #a88760;
    padding: 9px 4px;
    margin-bottom: 16px;
    font-size: 9.5pt;
  }

  .sheet--medieval .section-heading {
    font-size: 11pt;
    font-weight: 700;
    color: #7f1d1d;
    letter-spacing: 0.04em;
    margin: 14px 0 8px 0;
  }

  .sheet--medieval .doc-body p:first-of-type::first-letter {
    float: left;
    font-size: 28pt;
    line-height: 0.85;
    padding-right: 6px;
    padding-top: 2px;
    color: #7f1d1d;
    font-weight: 700;
  }

  /* ==================== IDADE ANTIGA ==================== */
  .sheet--antiquity {
    background: #f7f1e3;
    border: 2px solid #8a4b2a;
    font-family: Georgia, "Times New Roman", serif;
    color: #261b12;
  }

  .sheet--antiquity .doc-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    padding: 8px 0 10px 0;
    margin-bottom: 14px;
    border-bottom: 1px solid #8a4b2a;
  }

  .sheet--antiquity .doc-institution {
    font-size: 9.5pt;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: #7c3d1e;
    margin: 0 0 5px 0;
  }

  .sheet--antiquity .doc-title {
    font-size: 16.5pt;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    margin: 0;
    color: #22160d;
  }

  .sheet--antiquity .doc-protocol {
    font-size: 9pt;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #6b3b20;
    border: 1px solid #b07c56;
    padding: 5px 9px;
    text-align: right;
  }

  .sheet--antiquity .meta-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px 14px;
    background: #efe5cf;
    border: 1px solid #c39a74;
    padding: 9px 12px;
    margin-bottom: 16px;
    font-size: 9.5pt;
  }

  .sheet--antiquity .section-heading {
    font-size: 10.5pt;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #7c3d1e;
    margin: 14px 0 8px 0;
  }

  /* ==================== COMPONENTES COMUNS ==================== */
  .meta-item strong {
    font-weight: 700;
  }

  .doc-subtitle {
    margin: 4px 0 0 0;
    font-size: 10pt;
    opacity: 0.8;
  }

  .doc-body p {
    font-size: 10.5pt;
    line-height: 1.55;
    margin: 0 0 10px 0;
    text-align: justify;
  }

  .correspondence-box {
    border-left: 3px solid currentColor;
    padding: 4px 0 4px 14px;
    margin: 10px 0;
  }

  /* Arquétipo: press-clipping (Recorte de Imprensa / Édito em 2 colunas) */
  .press-masthead {
    border-top: 3px double currentColor;
    border-bottom: 3px double currentColor;
    padding: 8px 0;
    margin-bottom: 14px;
    text-align: center;
  }

  .press-masthead-name {
    font-size: 15pt;
    font-weight: 800;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    margin: 0;
  }

  .press-masthead-meta {
    font-size: 8.5pt;
    letter-spacing: 0.08em;
    opacity: 0.8;
    margin: 3px 0 0 0;
  }

  .press-headline {
    font-size: 20pt;
    font-weight: 800;
    line-height: 1.18;
    margin: 0 0 12px 0;
  }

  .press-columns {
    column-count: 2;
    column-gap: 18px;
    column-rule: 1px solid rgba(15, 23, 42, 0.22);
  }

  .press-columns .section-heading {
    break-after: avoid;
    margin-top: 10px;
  }

  /* Arquétipo: ticket-stub (Recibo / Comprovante / Salvo-Conduto destacado) */
  .ticket-card {
    border: 2px dashed rgba(15, 23, 42, 0.55);
    padding: 16px 18px;
    margin: 12px 0;
    background: rgba(255, 255, 255, 0.55);
  }

  .ticket-serial-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px dashed rgba(15, 23, 42, 0.35);
    padding-bottom: 8px;
    margin-bottom: 12px;
    font-family: "Consolas", "Courier New", monospace;
    font-size: 9.5pt;
    font-weight: 700;
  }

  .ledger-table {
    width: 100%;
    border-collapse: collapse;
    margin: 12px 0 16px 0;
    font-size: 9.5pt;
  }

  .ledger-table th,
  .ledger-table td {
    border: 1px solid rgba(15, 23, 42, 0.25);
    padding: 6px 8px;
    text-align: left;
  }

  .ledger-table th {
    background: rgba(15, 23, 42, 0.08);
    font-weight: 700;
    text-transform: uppercase;
    font-size: 8.5pt;
    letter-spacing: 0.06em;
  }

  .ledger-table td.amount,
  .ledger-table th.amount {
    text-align: right;
    font-family: "Consolas", "Courier New", monospace;
    white-space: nowrap;
  }

  .doc-footer {
    margin-top: 22px;
    padding-top: 12px;
    border-top: 1px solid rgba(15, 23, 42, 0.2);
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 16px;
  }

  .signature-block {
    min-width: 210px;
  }

  .signature-line {
    border-top: 1px solid currentColor;
    padding-top: 5px;
    margin-top: 24px;
    font-size: 9.5pt;
    font-weight: 700;
  }

  .signature-role {
    font-size: 8.5pt;
    opacity: 0.8;
    margin: 2px 0 0 0;
  }

  .footnotes {
    margin-top: 12px;
    padding-left: 16px;
    font-size: 8.5pt;
    opacity: 0.78;
  }

  /* ==================== CAPA DO DOSSIÊ IMPRIMÍVEL ==================== */
  .cover-sheet {
    justify-content: space-between;
    text-align: center;
  }

  .cover-kicker {
    font-size: 10pt;
    letter-spacing: 0.24em;
    text-transform: uppercase;
    opacity: 0.78;
    margin-bottom: 12px;
  }

  .cover-title {
    font-size: 26pt;
    font-weight: 800;
    margin: 0 0 10px 0;
  }

  .cover-subtitle {
    font-size: 12pt;
    opacity: 0.85;
    margin: 0 auto 24px auto;
    max-width: 82%;
  }

  .cover-toc {
    text-align: left;
    margin: 24px auto;
    max-width: 88%;
    border: 1px solid rgba(15, 23, 42, 0.25);
    padding: 14px 18px;
    background: rgba(255, 255, 255, 0.45);
  }

  .cover-toc h2 {
    font-size: 10.5pt;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    margin: 0 0 10px 0;
  }

  .cover-toc ol {
    margin: 0;
    padding-left: 20px;
    font-size: 10pt;
    line-height: 1.7;
  }

  .cover-warning {
    font-size: 9pt;
    border: 1px dashed rgba(15, 23, 42, 0.35);
    padding: 10px 14px;
    margin-top: 16px;
    text-align: left;
  }
`;
