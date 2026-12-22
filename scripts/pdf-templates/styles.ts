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
      <svg class="era-seal era-seal--medieval" viewBox="0 0 140 140" width="112" height="112" aria-hidden="true">
        <defs>
          <radialGradient id="waxGrad" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#c2352c" />
            <stop offset="60%" stop-color="#8b1d18" />
            <stop offset="100%" stop-color="#4e0c09" />
          </radialGradient>
        </defs>
        <path d="M70,8 C85,6 97,14 109,22 C121,30 132,42 133,57 C134,72 129,88 122,102 C115,116 102,128 86,131 C70,134 52,132 37,124 C22,116 12,102 9,86 C6,70 9,52 17,37 C25,22 39,13 54,10 Z" fill="url(#waxGrad)" stroke="#470907" stroke-width="2" />
        <circle cx="70" cy="70" r="46" fill="none" stroke="#e9c49d" stroke-opacity="0.65" stroke-width="2" stroke-dasharray="4 3" />
        <circle cx="70" cy="70" r="39" fill="none" stroke="#f0d5c8" stroke-opacity="0.45" stroke-width="1" />
        <text x="70" y="67" text-anchor="middle" fill="#f9e6d6" font-family="Georgia, serif" font-size="9.2" font-weight="bold" letter-spacing="1.2">${safeLabel}</text>
        <text x="70" y="83" text-anchor="middle" fill="#e9c49d" font-family="Georgia, serif" font-size="7.5" letter-spacing="2">SIGILLUM</text>
      </svg>
    `;
  }

  if (era === 'antiquity') {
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

export function renderMedievalIlluminatedFrameSvg(): string {
  return `
    <svg class="medieval-frame-ornament" viewBox="0 0 794 1123" preserveAspectRatio="none" aria-hidden="true">
      <!-- Moldura dupla rubricada e ouro velho -->
      <rect x="26" y="26" width="742" height="1071" fill="none" stroke="#7d1f1b" stroke-width="2.2" stroke-opacity="0.72" />
      <rect x="33" y="33" width="728" height="1057" fill="none" stroke="#9b7236" stroke-width="1.1" stroke-opacity="0.8" />
      <!-- Florões nos 4 cantos -->
      <g fill="none" stroke="#7d1f1b" stroke-width="1.6" stroke-opacity="0.78">
        <path d="M26 62 L62 26 M26 48 L48 26" />
        <circle cx="42" cy="42" r="5" fill="#9b7236" fill-opacity="0.35" />
        <path d="M768 62 L732 26 M768 48 L746 26" />
        <circle cx="752" cy="42" r="5" fill="#9b7236" fill-opacity="0.35" />
        <path d="M26 1061 L62 1097 M26 1075 L48 1097" />
        <circle cx="42" cy="1081" r="5" fill="#9b7236" fill-opacity="0.35" />
        <path d="M768 1061 L732 1097 M768 1075 L746 1097" />
        <circle cx="752" cy="1081" r="5" fill="#9b7236" fill-opacity="0.35" />
      </g>
      <!-- Cruz ornamental central superior e inferior -->
      <g stroke="#7d1f1b" stroke-width="1.3" fill="#9b7236" fill-opacity="0.45">
        <polygon points="397,20 403,29 397,38 391,29" />
        <polygon points="397,1085 403,1094 397,1103 391,1094" />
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

// Textura sutil de fibras de pergaminho envelhecido (inline SVG data URI 100% vetorial/offline)
const PARCHMENT_SVG_NOISE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220' viewBox='0 0 220 220'%3E%3Cfilter id='p'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.045' numOctaves='4' seed='7'/%3E%3CfeColorMatrix type='matrix' values='0 0 0 0 0.48 0 0 0 0 0.34 0 0 0 0 0.18 0 0 0 0.14 0'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23p)'/%3E%3C/svg%3E";

export const BASE_PRINT_CSS = `
  @page {
    size: A4;
    margin: 0;
  }

  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  html, body {
    margin: 0;
    padding: 0;
    background: #fafafa;
    color: #111827;
  }

  html:has(body.doc-root--medieval),
  body.doc-root--medieval {
    background-color: #eadcc0;
    background-image:
      radial-gradient(ellipse at 50% 45%, rgba(251, 244, 226, 0.72) 0%, rgba(226, 206, 168, 0.78) 72%, rgba(186, 154, 108, 0.9) 100%),
      url("${PARCHMENT_SVG_NOISE}");
  }

  html:has(body.doc-root--antiquity),
  body.doc-root--antiquity {
    background-color: #efe2c8;
    background-image:
      radial-gradient(ellipse at 50% 45%, rgba(249, 242, 224, 0.8) 0%, rgba(225, 204, 167, 0.82) 100%),
      url("${PARCHMENT_SVG_NOISE}");
  }

  .sheet {
    position: relative;
    width: 210mm;
    min-height: 297mm;
    padding: 18mm 18mm 18mm 18mm;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    page-break-after: always;
    break-after: page;
    overflow: hidden;
  }

  .sheet:last-child {
    page-break-after: auto;
    break-after: auto;
  }

  .sheet-content {
    position: relative;
    z-index: 2;
  }

  .medieval-frame-ornament {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 1;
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

  /* ==================== IDADE MÉDIA (PERGAMINHO FULL-BLEED) ==================== */
  .sheet--medieval {
    background-color: #ecdcc0;
    background-image:
      radial-gradient(ellipse at 50% 44%, rgba(252, 245, 229, 0.85) 0%, rgba(235, 217, 183, 0.86) 66%, rgba(190, 156, 108, 0.92) 100%),
      radial-gradient(circle at 8% 12%, rgba(139, 90, 43, 0.14), transparent 36%),
      radial-gradient(circle at 92% 88%, rgba(120, 74, 34, 0.18), transparent 40%),
      url("${PARCHMENT_SVG_NOISE}");
    box-shadow: inset 0 0 38px rgba(84, 52, 24, 0.34);
    font-family: Georgia, "Palatino Linotype", "Book Antiqua", serif;
    color: #26160b;
    padding: 15.5mm 18mm 14.5mm 18mm;
  }

  .sheet--medieval .doc-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 14px;
    border-bottom: 2px double #7c1d18;
    padding-bottom: 8px;
    margin-bottom: 11px;
  }

  .sheet--medieval .doc-institution {
    font-size: 8.8pt;
    font-style: italic;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #7c1d18;
    margin: 0 0 3px 0;
  }

  .sheet--medieval .doc-title {
    font-size: 16pt;
    font-weight: 700;
    margin: 0;
    color: #1c1008;
    letter-spacing: 0.015em;
  }

  .sheet--medieval .doc-protocol {
    font-size: 8.5pt;
    font-style: italic;
    color: #4d3018;
    border: 1.5px solid #96703c;
    background: rgba(246, 234, 206, 0.72);
    padding: 4px 8px;
    text-align: right;
  }

  .sheet--medieval .meta-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 5px 12px;
    border-top: 1.5px solid #96703c;
    border-bottom: 1.5px solid #96703c;
    background: rgba(145, 104, 52, 0.08);
    padding: 7px 10px;
    margin-bottom: 11px;
    font-size: 8.9pt;
  }

  .sheet--medieval .section-heading {
    font-size: 10.4pt;
    font-weight: 700;
    color: #7c1d18;
    letter-spacing: 0.04em;
    border-bottom: 1px solid rgba(124, 29, 24, 0.28);
    padding-bottom: 2px;
    margin: 10px 0 6px 0;
  }

  .sheet--medieval .doc-body p {
    font-size: 9.7pt;
    line-height: 1.45;
    margin: 0 0 7px 0;
  }

  .sheet--medieval .doc-footer {
    margin-top: 10px;
    padding-top: 8px;
  }

  .sheet--medieval .era-seal--medieval {
    width: 92px;
    height: 92px;
  }

  .sheet--medieval .doc-body p:first-of-type::first-letter {
    float: left;
    font-size: 29pt;
    line-height: 0.84;
    padding: 3px 7px 2px 3px;
    margin-right: 5px;
    margin-top: 2px;
    color: #7c1d18;
    background: rgba(155, 114, 54, 0.14);
    border: 1px solid rgba(124, 29, 24, 0.4);
    font-weight: 700;
  }

  .sheet--medieval .ledger-table th {
    background: rgba(124, 29, 24, 0.12);
    color: #4a1410;
    border-color: rgba(110, 74, 38, 0.45);
  }

  .sheet--medieval .ledger-table td {
    border-color: rgba(110, 74, 38, 0.35);
    background: rgba(252, 246, 232, 0.35);
  }

  .sheet--medieval .ticket-card {
    border: 2px double #7c1d18;
    background: rgba(250, 241, 218, 0.55);
  }

  /* ==================== IDADE ANTIGA ==================== */
  .sheet--antiquity {
    background-color: #f0e3c9;
    background-image:
      radial-gradient(ellipse at 50% 45%, rgba(250, 243, 227, 0.85) 0%, rgba(226, 204, 168, 0.9) 100%),
      url("${PARCHMENT_SVG_NOISE}");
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
    background: rgba(176, 124, 86, 0.14);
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
    font-size: 9.8pt;
    opacity: 0.82;
  }

  .doc-body p {
    font-size: 10.2pt;
    line-height: 1.56;
    margin: 0 0 9px 0;
    text-align: justify;
  }

  .correspondence-box {
    border-left: 3px solid #7c1d18;
    padding: 6px 0 6px 15px;
    margin: 10px 0;
    font-style: italic;
  }

  .press-masthead {
    border-top: 3px double currentColor;
    border-bottom: 3px double currentColor;
    padding: 8px 0;
    margin-bottom: 14px;
    text-align: center;
  }

  .press-masthead-name {
    font-size: 14.5pt;
    font-weight: 800;
    letter-spacing: 0.15em;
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
    font-size: 19pt;
    font-weight: 800;
    line-height: 1.18;
    margin: 0 0 12px 0;
  }

  .press-columns {
    column-count: 2;
    column-gap: 18px;
    column-rule: 1px solid rgba(90, 56, 28, 0.35);
  }

  .press-columns .section-heading {
    break-after: avoid;
    margin-top: 10px;
  }

  .ticket-card {
    border: 2px dashed rgba(15, 23, 42, 0.55);
    padding: 15px 17px;
    margin: 12px 0;
    background: rgba(255, 255, 255, 0.55);
  }

  .ticket-serial-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px dashed rgba(90, 56, 28, 0.45);
    padding-bottom: 8px;
    margin-bottom: 12px;
    font-family: "Consolas", "Courier New", monospace;
    font-size: 9.2pt;
    font-weight: 700;
  }

  .ledger-table {
    width: 100%;
    border-collapse: collapse;
    margin: 12px 0 14px 0;
    font-size: 9.2pt;
  }

  .ledger-table th,
  .ledger-table td {
    border: 1px solid rgba(15, 23, 42, 0.25);
    padding: 6px 7px;
    text-align: left;
  }

  .ledger-table th {
    background: rgba(15, 23, 42, 0.08);
    font-weight: 700;
    text-transform: uppercase;
    font-size: 8.2pt;
    letter-spacing: 0.05em;
  }

  .ledger-table td.amount,
  .ledger-table th.amount {
    text-align: right;
    font-family: "Consolas", "Courier New", monospace;
    white-space: nowrap;
  }

  .doc-footer {
    margin-top: 18px;
    padding-top: 12px;
    border-top: 1px solid rgba(90, 56, 28, 0.32);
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
    margin-top: 20px;
    font-size: 9.5pt;
    font-weight: 700;
  }

  .signature-role {
    font-size: 8.5pt;
    opacity: 0.82;
    margin: 2px 0 0 0;
  }

  .footnotes {
    margin-top: 10px;
    padding-left: 16px;
    font-size: 8.4pt;
    opacity: 0.82;
  }

  .cover-sheet {
    justify-content: space-between;
    text-align: center;
  }

  .cover-kicker {
    font-size: 10pt;
    letter-spacing: 0.24em;
    text-transform: uppercase;
    opacity: 0.82;
    margin-bottom: 12px;
  }

  .cover-title {
    font-size: 27pt;
    font-weight: 800;
    margin: 0 0 10px 0;
  }

  .cover-subtitle {
    font-size: 12pt;
    opacity: 0.86;
    margin: 0 auto 22px auto;
    max-width: 84%;
  }

  .cover-toc {
    text-align: left;
    margin: 22px auto;
    max-width: 88%;
    border: 1.5px solid rgba(110, 74, 38, 0.45);
    padding: 14px 18px;
    background: rgba(252, 245, 229, 0.55);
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
    font-size: 9.8pt;
    line-height: 1.7;
  }

  .cover-warning {
    font-size: 8.8pt;
    border: 1px dashed rgba(124, 29, 24, 0.48);
    padding: 10px 14px;
    margin-top: 14px;
    text-align: left;
    background: rgba(124, 29, 24, 0.06);
  }
`;
