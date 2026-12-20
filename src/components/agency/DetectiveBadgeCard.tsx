import { Award, CheckCircle2, Eye, Shield, Sparkles } from 'lucide-react';
import type { BadgeCode, DetectiveRank, ProfileSummaryDTO } from '@/lib/contracts/terminal-dto.schema';

const RANK_LABELS: Record<DetectiveRank, { label: string; nextGoal: string | null }> = {
  recruta: { label: 'Recruta', nextGoal: 'Resolva 1 caso para subir para Investigador' },
  investigador: { label: 'Investigador', nextGoal: 'Resolva 3 casos para subir para Detetive Sênior' },
  detetive_senior: { label: 'Detetive Sênior', nextGoal: 'Resolva 6 casos para subir para Inspetor' },
  inspetor: { label: 'Inspetor', nextGoal: null },
};

const BADGE_META: Record<BadgeCode, { label: string; description: string }> = {
  acerto_de_primeira: {
    label: 'Acerto de Primeira',
    description: 'Veredito correto na primeira submissão',
  },
  sem_dicas: {
    label: 'Sem Dicas',
    description: 'Caso solucionado sem revelar dicas',
  },
  olho_clinico: {
    label: 'Olho Clínico',
    description: 'Zero erros ao desbloquear pastas',
  },
};

interface DetectiveBadgeCardProps {
  profile: ProfileSummaryDTO;
  cardHeading?: string;
  rankLabels?: Partial<Record<DetectiveRank, string>>;
}

export function DetectiveBadgeCard({
  profile,
  cardHeading = 'Carteira de Detetive',
  rankLabels,
}: DetectiveBadgeCardProps) {
  const rankMeta = RANK_LABELS[profile.rank];
  const displayRank = rankLabels?.[profile.rank] ?? rankMeta.label;
  const nextRankCode: DetectiveRank | null =
    profile.rank === 'recruta'
      ? 'investigador'
      : profile.rank === 'investigador'
        ? 'detetive_senior'
        : profile.rank === 'detetive_senior'
          ? 'inspetor'
          : null;
  const nextRankGoalCount =
    profile.rank === 'recruta' ? 1 : profile.rank === 'investigador' ? 3 : 6;
  const dynamicNextGoal = nextRankCode
    ? `Resolva ${nextRankGoalCount} caso${nextRankGoalCount > 1 ? 's' : ''} para subir para ${rankLabels?.[nextRankCode] ?? RANK_LABELS[nextRankCode].label}`
    : null;

  return (
    <section
      aria-labelledby="detective-card-heading"
      className="rounded-xl border border-[#2a3045] bg-[#11131c] p-6 shadow-xl"
    >
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 text-amber-400">
            <Shield className="h-7 w-7" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold tracking-[0.22em] text-amber-400 uppercase">
              {cardHeading}
            </p>
            <h2 id="detective-card-heading" className="mt-1 text-2xl font-bold text-slate-100">
              {displayRank}
            </h2>
            <p className="text-sm text-slate-400">{profile.display_name ?? profile.email}</p>
            {dynamicNextGoal && (
              <p className="mt-1.5 text-xs text-amber-300/90">{dynamicNextGoal}</p>
            )}
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-4 sm:gap-6">
          <div className="rounded-lg border border-[#2a3045] bg-[#0b0d14] px-4 py-3">
            <dt className="text-xs tracking-wider text-slate-400 uppercase">Casos Resolvidos</dt>
            <dd className="mt-1 font-mono text-2xl font-bold text-slate-100">
              {profile.cases_solved_count}
            </dd>
          </div>
          <div className="rounded-lg border border-[#2a3045] bg-[#0b0d14] px-4 py-3">
            <dt className="text-xs tracking-wider text-slate-400 uppercase">Pontuação Total</dt>
            <dd className="mt-1 font-mono text-2xl font-bold text-amber-400">
              {profile.total_score}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 border-t border-[#2a3045] pt-4">
        <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
          Selos & Condecorações
        </p>
        {profile.badges.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            {profile.cases_solved_count > 0
              ? 'Nenhum selo de mérito conquistado ainda. No próximo caso, tente acertar de primeira, sem dicas ou sem errar senhas.'
              : 'Nenhum selo conquistado ainda. Conclua seu primeiro caso para gravar sua marca no arquivo.'}
          </p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2.5">
            {profile.badges.map((code) => {
              const meta = BADGE_META[code];
              return (
                <li
                  key={code}
                  className="inline-flex items-center gap-2 rounded-full border border-amber-500/35 bg-amber-500/10 px-3.5 py-1.5 text-xs font-medium text-amber-200"
                >
                  {code === 'acerto_de_primeira' && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  )}
                  {code === 'sem_dicas' && (
                    <Sparkles className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  )}
                  {code === 'olho_clinico' && (
                    <Eye className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  )}
                  <span>{meta.label}</span>
                  <Award className="sr-only" aria-hidden="true" />
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
