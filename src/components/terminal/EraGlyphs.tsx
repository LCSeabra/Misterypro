'use client';

import type { EvidenceDTO, EvidenceMark } from '@/lib/contracts/terminal-dto.schema';
import type { CaseEra } from '@/lib/presentation/era-presets';

interface GlyphBaseProps {
  era: CaseEra;
  className?: string;
}

/**
 * Selo/Pasta histórico por era (substitui pastas neon verdes e cadeados genéricos).
 */
export function EraSealGlyph({
  era,
  unlocked,
  className = 'h-5 w-5 shrink-0',
}: GlyphBaseProps & { unlocked: boolean }) {
  if (era === 'medieval') {
    if (unlocked) {
      // Selo de cera partido em ouro velho & carmesim
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M11 3.2C6.4 3.7 3 7.5 3 12c0 4.6 3.5 8.4 8 8.9l1.2-4.2-2.2-2.5 2-3.4-1.5-3.2L11 3.2Z"
            fill="#8c2622"
            stroke="#dea23d"
            strokeWidth="1.2"
          />
          <path
            d="M14 3.4l-.8 4.1 1.6 3-1.9 3.3 2.1 2.4-1 4.6c4.2-.8 7.2-4.4 7.2-8.8 0-4.3-3-7.9-7.2-8.6Z"
            fill="#6c1c19"
            stroke="#c99342"
            strokeWidth="1.2"
          />
          <path d="M12.5 4v16" stroke="#f3d28e" strokeWidth="1" strokeDasharray="2 2" opacity="0.6" />
        </svg>
      );
    }
    // Selo de cera carmesim intacto com cruz gravada
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M12 2.5c2.2 0 4 .9 5.5 2.1 1.6 1.2 3.1 2.8 3.4 5 .3 2.3-.2 4.6-1.4 6.5-1.2 1.9-3 3.6-5.3 4.1-2.2.5-4.7.2-6.8-.9-2.1-1.1-3.8-3-4.3-5.3-.5-2.3-.1-4.8 1.2-6.8C5.6 5.2 7.6 3.6 9.8 2.9 10.5 2.6 11.3 2.5 12 2.5Z"
          fill="#8f1e1a"
          stroke="#dea23d"
          strokeWidth="1.3"
        />
        <circle cx="12" cy="12" r="6.3" stroke="#f0c77c" strokeOpacity="0.55" strokeWidth="1" strokeDasharray="2 1.5" />
        <path d="M12 8.2v7.6M8.8 11.4h6.4" stroke="#f5deb3" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (era === 'antiquity') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <rect
          x="3.5"
          y="5"
          width="17"
          height="14"
          rx="1.5"
          fill={unlocked ? 'rgba(216,162,86,0.16)' : 'rgba(138,75,42,0.28)'}
          stroke="#d8a256"
          strokeWidth="1.4"
        />
        <path
          d={unlocked ? 'M7 9h10M7 12h7M7 15h9' : 'M12 8.5v7M9 12h6'}
          stroke={unlocked ? '#e7c587' : '#d8a256'}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Contemporânea (Anos 90–2000): Pasta parda de arquivo
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4.3l1.7 2h9A1.5 1.5 0 0 1 21 8.5v9A1.5 1.5 0 0 1 19.5 19h-15A1.5 1.5 0 0 1 3 17.5v-11Z"
        fill={unlocked ? 'rgba(245,158,11,0.18)' : 'rgba(148,163,184,0.12)'}
        stroke={unlocked ? '#f59e0b' : '#94a3b8'}
        strokeWidth="1.5"
      />
      {!unlocked && (
        <path
          d="M10 13.5v-1.2a2 2 0 1 1 4 0v1.2m-4.8 0h5.6v3.2H9.2v-3.2Z"
          stroke="#f59e0b"
          strokeWidth="1.3"
        />
      )}
    </svg>
  );
}

/**
 * Ícone de tipo de evidência coerente com a época (sem emojis coloridos modernos).
 */
export function EraEvidenceGlyph({
  era,
  type,
  className = 'h-4 w-4 shrink-0',
}: GlyphBaseProps & { type: EvidenceDTO['type'] }) {
  if (era === 'medieval') {
    if (type === 'photo') {
      // Iluminura / Arco gótico e compasso (substitui ícone azul neon de foto)
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M5 20V11c0-3.8 3.2-6.8 7-8.2 3.8 1.4 7 4.4 7 8.2v9H5Z"
            stroke="#c99a4d"
            strokeWidth="1.5"
            fill="rgba(201,154,77,0.12)"
          />
          <circle cx="12" cy="11.5" r="2.2" stroke="#e4c283" strokeWidth="1.2" />
          <path d="M8.5 17.5 12 13.7l3.5 3.8" stroke="#c99a4d" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    }

    if (type === 'testimony' || type === 'audio') {
      // Sino de bronze do campanário & ondas sonoras (substitui livro amarelo moderno)
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 4a5 5 0 0 0-5 5v4.5L5.2 16.5h13.6L17 13.5V9a5 5 0 0 0-5-5Z"
            fill="rgba(222,162,61,0.18)"
            stroke="#dea23d"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M10.2 18.8a2 2 0 0 0 3.6 0" stroke="#dea23d" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M3.5 9.5a8.5 8.5 0 0 1 1.4-3M20.5 9.5a8.5 8.5 0 0 0-1.4-3" stroke="#b83b3b" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    }

    // document / record: Rolo de pergaminho & pena de ganso (tinta sépia/ouro)
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M6.5 4.5h10a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-10a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2Z"
          fill="rgba(223,209,190,0.08)"
          stroke="#cbb396"
          strokeWidth="1.4"
        />
        <path d="M8.5 9h7M8.5 12.2h7M8.5 15.4h4.5" stroke="#b59774" strokeWidth="1.3" strokeLinecap="round" />
        <circle cx="15.5" cy="15.8" r="1.5" fill="#9c2622" />
      </svg>
    );
  }

  if (era === 'antiquity') {
    if (type === 'photo') {
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="4" width="16" height="16" stroke="#d8a256" strokeWidth="1.4" />
          <path d="M4 16l4.5-4.5 3.5 3.5 3-3 5 4" stroke="#c96d44" strokeWidth="1.4" />
        </svg>
      );
    }
    if (type === 'testimony' || type === 'audio') {
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M7 18c-1.5-2-2-4.5-2-7a7 7 0 0 1 14 0c0 2.5-.5 5-2 7" stroke="#d8a256" strokeWidth="1.5" />
          <circle cx="12" cy="11" r="2.2" fill="#c96d44" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M6 4h12v16H6z" stroke="#d8a256" strokeWidth="1.4" />
        <path d="M9 8h6M9 12h6M9 16h4" stroke="#dfd3be" strokeWidth="1.3" />
      </svg>
    );
  }

  // Contemporânea 90s
  if (type === 'video') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <rect x="3" y="6" width="18" height="12" rx="1.5" stroke="#94a3b8" strokeWidth="1.5" />
        <circle cx="8.5" cy="12" r="2" stroke="#f59e0b" strokeWidth="1.3" />
        <circle cx="15.5" cy="12" r="2" stroke="#f59e0b" strokeWidth="1.3" />
      </svg>
    );
  }
  if (type === 'audio' || type === 'testimony') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <rect x="3.5" y="6.5" width="17" height="11" rx="1.5" stroke="#f59e0b" strokeWidth="1.4" />
        <circle cx="9" cy="12" r="1.6" stroke="#cbd5e1" strokeWidth="1.3" />
        <circle cx="15" cy="12" r="1.6" stroke="#cbd5e1" strokeWidth="1.3" />
      </svg>
    );
  }
  if (type === 'photo') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="1.5" stroke="#cbd5e1" strokeWidth="1.4" />
        <path d="M6.5 15l3.5-3.5 3 2.5 2.5-2.5 2 3.5" stroke="#f59e0b" strokeWidth="1.4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M6 3.5h8.5L18.5 7.5V20.5H6v-17Z" stroke="#cbd5e1" strokeWidth="1.4" />
      <path d="M9 11h6M9 14.5h6M9 18h3.5" stroke="#94a3b8" strokeWidth="1.3" />
    </svg>
  );
}

/**
 * Ícones temáticos de navegação (Tábua, Suspeitos, Prólogo, Diário, Notas do Escriba, Sentença).
 */
export function EraNavGlyph({
  era,
  kind,
  className = 'h-4 w-4 shrink-0',
}: GlyphBaseProps & {
  kind: 'board' | 'suspects' | 'preamble' | 'diary' | 'hints' | 'verdict' | 'manual';
}) {
  if (kind === 'board') {
    // Rosácea / Roda das Horas Canônicas
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="12" cy="12" r="2.2" fill="currentColor" />
        <path d="M12 3.5v4.2M12 16.3v4.2M3.5 12h4.2M16.3 12h4.2" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    );
  }
  if (kind === 'suspects') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <circle cx="9.5" cy="8.5" r="3" stroke="currentColor" strokeWidth="1.5" />
        <path d="M4.5 19c.6-3.2 2.7-4.8 5-4.8s4.4 1.6 5 4.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="16.5" cy="9.5" r="2.2" stroke="currentColor" strokeWidth="1.3" opacity="0.8" />
        <path d="M15.8 14.6c1.9.3 3.2 1.6 3.7 4.1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" opacity="0.8" />
      </svg>
    );
  }
  if (kind === 'preamble') {
    // Rolo selado / Mandado com emblema de reprodução
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M10 8.5 16 12l-6 3.5v-7Z" fill="currentColor" />
      </svg>
    );
  }
  if (kind === 'diary') {
    // Pena de ganso (medieval/antiga) ou caderno
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M19.5 4.5C14.5 4.8 10 8.4 7.8 14l-2.3 5.5 5.5-2.3c5.6-2.2 9.2-6.7 8.5-12.7Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M5.5 19.5 13 12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'hints') {
    // Vela acesa de escriba (em vez de lâmpada elétrica!)
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M12 3.2c1.5 2 2.2 3.4 2.2 4.6a2.2 2.2 0 0 1-4.4 0c0-1.2.7-2.6 2.2-4.6Z"
          fill="currentColor"
        />
        <rect x="9.5" y="11" width="5" height="9" rx="1" stroke="currentColor" strokeWidth="1.5" />
        <path d="M7.5 20h9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'verdict') {
    // Balança / Sinete de Sentença
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M12 4v15M6 7h12M8.5 19h7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M6 7 3.8 12.5h4.4L6 7Zm12 0-2.2 5.5h4.4L18 7Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      </svg>
    );
  }

  // manual: Códice aberto / Regra da Ordem
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 6.5c2.4-1 5.6-1 8 .8 2.4-1.8 5.6-1.8 8-.8v12c-2.4-1-5.6-1-8 .8-2.4-1.8-5.6-1.8-8-.8v-12Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M12 7.3v12" stroke="currentColor" strokeWidth="1.3" />
      {era === 'medieval' && <circle cx="12" cy="4.2" r="1" fill="currentColor" />}
    </svg>
  );
}

/**
 * Selo discreto de triagem em paleta histórica (substitui badges neon).
 */
export function EraMarkGlyph({
  mark,
  className = 'h-3.5 w-3.5 shrink-0',
}: {
  mark: EvidenceMark | undefined;
  className?: string;
}) {
  if (mark === 'starred') {
    return (
      <svg viewBox="0 0 20 20" fill="#dea23d" className={className} aria-label="Pista-Chave">
        <path d="M10 1.8 12.3 7l5.6.5-4.3 3.7 1.3 5.5L10 13.8l-4.9 2.9 1.3-5.5-4.3-3.7L7.7 7 10 1.8Z" />
      </svg>
    );
  }
  if (mark === 'reviewed') {
    return (
      <svg viewBox="0 0 20 20" fill="none" className={className} aria-label="Analisada">
        <circle cx="10" cy="10" r="7.5" stroke="#9db58b" strokeWidth="1.6" />
        <path d="M6.8 10.2 9.1 12.4 13.6 7.8" stroke="#9db58b" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (mark === 'ruled_out') {
    return (
      <svg viewBox="0 0 20 20" fill="none" className={className} aria-label="Descartada">
        <circle cx="10" cy="10" r="7.5" stroke="#7d6e63" strokeWidth="1.5" />
        <path d="M7.2 7.2 12.8 12.8" stroke="#7d6e63" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <span
      title="Ainda não examinada"
      aria-label="Não examinada"
      className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent-amber)]/65"
    />
  );
}
