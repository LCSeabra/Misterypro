'use client';

import { useRef, useState } from 'react';
import { Check, Copy, Download, Share2 } from 'lucide-react';
import type { BadgeCode } from '@/lib/contracts/terminal-dto.schema';
import type { CasePresentation } from '@/lib/presentation/era-presets';
import { formatDurationClock } from '@/lib/presentation/transcript-timestamps';

interface ShareResultCardProps {
  caseCode: string;
  caseTitle: string;
  presentation: CasePresentation;
  codename: string;
  rankLabel: string;
  isSolved: boolean;
  finalScore: number;
  durationSeconds: number;
  percentile: number;
  archetypeTitle: string;
  earnedBadges: readonly BadgeCode[];
}

const BADGE_NAMES: Record<BadgeCode, string> = {
  acerto_de_primeira: '★ Acerto de 1ª',
  sem_dicas: '★ Sem Dicas',
  olho_clinico: '★ Olho Clínico',
};

export function ShareResultCard({
  caseCode,
  caseTitle,
  presentation,
  codename,
  rankLabel,
  isSolved,
  finalScore,
  durationSeconds,
  percentile,
  archetypeTitle,
  earnedBadges,
}: ShareResultCardProps) {
  const timerRef = useRef<number | null>(null);
  const lastAnnouncedRef = useRef<string>('');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>('');

  const timeFormatted = formatDurationClock(durationSeconds);
  const badgesLine =
    earnedBadges.length > 0
      ? earnedBadges.map((b) => BADGE_NAMES[b]).join(' • ')
      : 'Sem selos especiais';

  const shareText = [
    `🕵️ AGÊNCIA DE INVESTIGAÇÃO • ${caseCode}`,
    `${caseTitle} (${presentation.era_short_label})`,
    `Status: ${isSolved ? 'CASO SOLUCIONADO ✅' : 'ARQUIVADO 📁'}`,
    `Investigador: ${codename} (${rankLabel})`,
    `Perfil: ${archetypeTitle}`,
    `Pontuação: ${finalScore} pts${isSolved ? ` (Acima de ${percentile}% da Agência)` : ''} • Tempo: ${timeFormatted}`,
    `Selos: ${badgesLine}`,
    `(Relatório livre de spoilers)`,
  ].join('\n');

  async function handleCopyText() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    let ok = false;
    try {
      await navigator.clipboard.writeText(shareText);
      ok = true;
    } catch {
      ok = false;
    }

    setCopyStatus(ok ? 'copied' : 'failed');
    let msg = ok ? 'Resumo copiado' : 'Falha ao copiar';
    if (msg === lastAnnouncedRef.current) {
      msg += '\u00A0';
    }
    lastAnnouncedRef.current = msg;
    setLiveAnnouncement(msg);

    timerRef.current = window.setTimeout(() => {
      setCopyStatus('idle');
      setLiveAnnouncement('');
    }, 2400);
  }

  function handleDownloadPng() {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette =
      presentation.era === 'antiquity'
        ? { bg: '#13100b', panel: '#1d1710', border: '#d8a256', accent: '#e5b874', sub: '#c4b59b' }
        : presentation.era === 'medieval'
          ? { bg: '#140c0a', panel: '#211410', border: '#dea23d', accent: '#eab04d', sub: '#ccb7a4' }
          : { bg: '#080c14', panel: '#111927', border: '#f59e0b', accent: '#fbbf24', sub: '#9fb2c8' };

    // Fundo
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, 1200, 630);

    // Moldura dupla
    ctx.fillStyle = palette.panel;
    ctx.fillRect(36, 36, 1128, 558);
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, 1128, 558);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.strokeRect(48, 48, 1104, 534);

    // Cabeçalho
    ctx.fillStyle = palette.accent;
    ctx.font = 'bold 20px monospace';
    ctx.fillText(
      `AGÊNCIA DE INVESTIGAÇÃO • ${caseCode} • ${presentation.era_short_label.toUpperCase()}`,
      84,
      104,
    );

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 42px Georgia, serif';
    ctx.fillText(caseTitle.slice(0, 44), 84, 162);

    // Carimbo Status
    ctx.strokeStyle = isSolved ? '#34d399' : palette.accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(830, 80, 286, 56);
    ctx.fillStyle = isSolved ? '#34d399' : palette.accent;
    ctx.font = 'bold 22px monospace';
    ctx.fillText(isSolved ? 'CASO SOLUCIONADO' : 'CASO ARQUIVADO', 854, 116);

    // Linha divisória
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.moveTo(84, 198);
    ctx.lineTo(1116, 198);
    ctx.stroke();

    // Investigador + Arquétipo
    ctx.fillStyle = palette.sub;
    ctx.font = '18px sans-serif';
    ctx.fillText('INVESTIGADOR RESPONSÁVEL', 84, 246);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(`${codename} (${rankLabel})`, 84, 288);

    ctx.fillStyle = palette.accent;
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText(`Perfil Forense: ${archetypeTitle}`, 84, 334);

    // Blocos de métricas
    const metrics = [
      { label: 'PONTUAÇÃO OFICIAL', value: `${finalScore} pts` },
      { label: 'TEMPO DE RESOLUÇÃO', value: timeFormatted },
      { label: 'PERCENTIL NA AGÊNCIA', value: isSolved ? `Top ${Math.max(1, 100 - percentile)}%` : '—' },
    ];

    metrics.forEach((m, idx) => {
      const x = 84 + idx * 352;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(x, 372, 324, 112);
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.strokeRect(x, 372, 324, 112);

      ctx.fillStyle = palette.sub;
      ctx.font = 'bold 15px monospace';
      ctx.fillText(m.label, x + 22, 408);

      ctx.fillStyle = palette.accent;
      ctx.font = 'bold 38px monospace';
      ctx.fillText(m.value, x + 22, 458);
    });

    // Rodapé sem spoilers
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 19px monospace';
    ctx.fillText(`CONDECORAÇÕES: ${badgesLine}`, 84, 538);

    ctx.fillStyle = palette.sub;
    ctx.font = '16px monospace';
    ctx.fillText('CERTIFICADO OFICIAL SEM SPOILERS • MISTERYPRO', 84, 566);

    const link = document.createElement('a');
    link.download = `certificado-${caseCode.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  return (
    <section
      aria-labelledby="share-card-heading"
      className="era-panel flex flex-col justify-between gap-4 rounded-2xl border p-6 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-500/40 bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]">
          <Share2 className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 id="share-card-heading" className="text-lg font-bold text-[var(--text-primary)]">
            Compartilhar Certificado Oficial (Zero Spoilers)
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Gere seu cartão gráfico da era ou copie o resumo de desempenho para desafiar amigos sem
            revelar o culpado.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleDownloadPng}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-amber)] px-4 py-2 text-xs font-bold text-slate-950 transition hover:brightness-110"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Baixar Certificado (PNG)
        </button>

        <div className="inline-flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyText()}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
          >
            {copyStatus === 'copied' ? (
              <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{copyStatus === 'copied' ? 'Resumo copiado!' : 'Copiar Resumo'}</span>
          </button>
          <span role="status" className="visually-hidden">
            {liveAnnouncement}
          </span>
        </div>
      </div>
    </section>
  );
}
