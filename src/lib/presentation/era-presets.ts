import { z } from 'zod';

/**
 * Eras históricas suportadas pela camada de apresentação ao jogador.
 * A arquitetura interna (SQL, endpoints, enums de patente) permanece canônica e agnóstica de era.
 */
export const CaseEraSchema = z.enum(['contemporary', 'medieval', 'antiquity']);
export type CaseEra = z.infer<typeof CaseEraSchema>;

export const ORDERED_CASE_ERAS: readonly CaseEra[] = [
  'antiquity',
  'medieval',
  'contemporary',
];

export const RankLabelsSchema = z
  .object({
    recruta: z.string().min(1),
    investigador: z.string().min(1),
    detetive_senior: z.string().min(1),
    inspetor: z.string().min(1),
  })
  .strict();

export type RankLabels = z.infer<typeof RankLabelsSchema>;

export const CasePresentationSchema = z
  .object({
    era: CaseEraSchema,
    era_badge_label: z.string().min(1),
    era_short_label: z.string().min(1),
    era_period_label: z.string().min(1),
    era_tagline: z.string().min(1),
    era_atmosphere: z.string().min(1),
    portal_image_path: z.string().min(1),
    hub_eyebrow: z.string().min(1),
    hub_title: z.string().min(1),
    hub_subtitle: z.string().min(1),
    cases_heading: z.string().min(1),
    empty_era_cases_notice: z.string().min(1),
    workspace_label: z.string().min(1),
    folder_singular: z.string().min(1),
    folder_plural: z.string().min(1),
    evidence_singular: z.string().min(1),
    evidence_plural: z.string().min(1),
    suspects_tab_label: z.string().min(1),
    suspects_intro: z.string().min(1),
    board_tab_label: z.string().min(1),
    manual_button_label: z.string().min(1),
    manual_dialog_title: z.string().min(1),
    locked_folder_notice: z.string().min(1),
    unlock_button_label: z.string().min(1),
    unlock_dialog_prefix: z.string().min(1),
    unlock_input_label: z.string().min(1),
    unlock_placeholder: z.string().min(1),
    unlock_submit_label: z.string().min(1),
    preamble_button_label: z.string().min(1),
    hints_button_label: z.string().min(1),
    hints_dialog_title: z.string().min(1),
    notebook_button_label: z.string().min(1),
    notebook_dialog_title: z.string().min(1),
    notebook_placeholder: z.string().min(1),
    verdict_button_label: z.string().min(1),
    verdict_dialog_title: z.string().min(1),
    verdict_submit_label: z.string().min(1),
    verdict_culprit_question: z.string().min(1),
    verdict_motive_question: z.string().min(1),
    verdict_evidence_question: z.string().min(1),
    dossier_pdf_button_label: z.string().min(1),
    audio_badge_label: z.string().min(1),
    audio_transcript_heading: z.string().min(1),
    video_badge_label: z.string().min(1),
    testimony_badge_label: z.string().min(1),
    report_badge_label: z.string().min(1),
    report_solved_title: z.string().min(1),
    report_closed_title: z.string().min(1),
    report_culprit_label: z.string().min(1),
    report_motive_label: z.string().min(1),
    report_timeline_heading: z.string().min(1),
    report_stats_heading: z.string().min(1),
    rank_card_heading: z.string().min(1),
    rank_labels: RankLabelsSchema,
  })
  .strict();

export type CasePresentation = z.infer<typeof CasePresentationSchema>;
export type CasePresentationOverrides = Partial<Omit<CasePresentation, 'era' | 'rank_labels'>> & {
  rank_labels?: Partial<RankLabels>;
};

export const CasePresentationOverridesSchema = CasePresentationSchema.omit({
  era: true,
  rank_labels: true,
})
  .partial()
  .extend({
    rank_labels: RankLabelsSchema.partial().optional(),
  })
  .strict();

export const ERA_PRESENTATION_PRESETS: Record<CaseEra, CasePresentation> = {
  contemporary: {
    era: 'contemporary',
    era_badge_label: 'Contemporânea (Anos 90–2000)',
    era_short_label: 'Anos 90–2000',
    era_period_label: '1990 — 2004',
    era_tagline: 'Delegacias noturnas, fitas K7, pastas pardas e terminais CRT.',
    era_atmosphere:
      'Cruze boletins datilografados, gravações em microcassete, extratos bancários e registros telefônicos sob a luz âmbar do plantão.',
    portal_image_path: '/images/eras/portal-contemporary-90s.jpg',
    hub_eyebrow: 'Departamento Central • Terminal 1998',
    hub_title: 'Arquivos da Delegacia',
    hub_subtitle:
      'Acesse seus inquéritos contemporâneos, revise sua carteira funcional e abra o terminal criptografado.',
    cases_heading: 'Inquéritos Anos 90–2000',
    empty_era_cases_notice: 'Nenhum inquérito dos Anos 90–2000 publicado nesta estante ainda.',
    workspace_label: 'Terminal da Delegacia',
    folder_singular: 'Pasta',
    folder_plural: 'Pastas',
    evidence_singular: 'Evidência',
    evidence_plural: 'Evidências',
    suspects_tab_label: 'Fichas dos Suspeitos',
    suspects_intro:
      'Cruze o histórico de cada suspeito com os laudos, bilhetes, horários e gravações em fita do dossiê.',
    board_tab_label: 'Quadro & Cronologia',
    manual_button_label: 'Manual',
    manual_dialog_title: 'Manual de Campo do Investigador',
    locked_folder_notice: 'Conteúdo sigiloso protegido no servidor.',
    unlock_button_label: 'Inserir senha para abrir',
    unlock_dialog_prefix: 'Desbloquear',
    unlock_input_label: 'Senha ou pista deduzida',
    unlock_placeholder: 'Digite o código ou palavra deduzida...',
    unlock_submit_label: 'Validar no servidor',
    preamble_button_label: 'Briefing',
    hints_button_label: 'Dicas',
    hints_dialog_title: 'Central de Dicas Graduais',
    notebook_button_label: 'Bloco de Notas',
    notebook_dialog_title: 'Bloco do Detetive',
    notebook_placeholder:
      'Anote horários, contradições de álibis, placas, códigos deduzidos e suas principais suspeitas...',
    verdict_button_label: 'Submeter Veredito',
    verdict_dialog_title: 'Submeter Veredito Oficial',
    verdict_submit_label: 'Confirmar acusação',
    verdict_culprit_question: '1. Quem é o culpado?',
    verdict_motive_question: '2. Qual foi o motivo real?',
    verdict_evidence_question: '3. Qual prova derruba o álibi?',
    dossier_pdf_button_label: 'Baixar Dossiê PDF',
    audio_badge_label: 'Fita de Áudio Oficial',
    audio_transcript_heading: 'Transcrição Oficial do Áudio',
    video_badge_label: 'Gravação em Vídeo (VHS / CFTV)',
    testimony_badge_label: 'Depoimento Gravado & Reconstituição',
    report_badge_label: 'Relatório Oficial de Encerramento',
    report_solved_title: 'Caso Solucionado com Sucesso',
    report_closed_title: 'Caso Arquivado — Limite de Tentativas Atingido',
    report_culprit_label: 'Culpado Confirmado',
    report_motive_label: 'Motivo Confirmado',
    report_timeline_heading: 'Linha do Tempo Real dos Fatos',
    report_stats_heading: 'Estatísticas da Agência',
    rank_card_heading: 'Carteira de Detetive',
    rank_labels: {
      recruta: 'Recruta',
      investigador: 'Investigador',
      detetive_senior: 'Detetive Sênior',
      inspetor: 'Inspetor',
    },
  },
  medieval: {
    era: 'medieval',
    era_badge_label: 'Idade Média',
    era_short_label: 'Idade Média',
    era_period_label: 'Séc. XII — XV',
    era_tagline: 'Abadias fechadas, selos de cera carmesim e intrigas da corte.',
    era_atmosphere:
      'Examine pergaminhos iluminados, quebre cifras monásticas, confronte testemunhos jurados e desvende conspirações à luz de velas.',
    portal_image_path: '/images/eras/portal-medieval.jpg',
    hub_eyebrow: 'Scriptorium da Ordem • Selo Real',
    hub_title: 'Crônicas & Inquéritos da Corte',
    hub_subtitle:
      'Consulte sua Carta-Patente e rompa os lacres dos manuscritos confiados à sua investigação.',
    cases_heading: 'Inquéritos da Idade Média',
    empty_era_cases_notice:
      'Nenhum manuscrito medieval foi depositado neste scriptorium ainda. Novos inquéritos desta era estão em preparação.',
    workspace_label: 'Mesa de Inquirição',
    folder_singular: 'Lacre',
    folder_plural: 'Lacres',
    evidence_singular: 'Indício',
    evidence_plural: 'Indícios',
    suspects_tab_label: 'Rol de Suspeitos',
    suspects_intro:
      'Confronte os depoimentos e interesses de cada figura da corte com os manuscritos selados.',
    board_tab_label: 'Tábua de Indícios & Vigílias',
    manual_button_label: 'Regra da Ordem',
    manual_dialog_title: 'Guia de Inquirição da Ordem',
    locked_folder_notice: 'Pergaminho lacrado sob sigilo da corte.',
    unlock_button_label: 'Quebrar selo com chave',
    unlock_dialog_prefix: 'Romper selo de',
    unlock_input_label: 'Resposta à charada gravada no selo',
    unlock_placeholder: 'Palavra ou número deduzido da charada...',
    unlock_submit_label: 'Quebrar selo',
    preamble_button_label: 'Prólogo',
    hints_button_label: 'Notas do Escriba',
    hints_dialog_title: 'Anotações Confidenciais do Escriba',
    notebook_button_label: 'Diário',
    notebook_dialog_title: 'Diário de Inquirição',
    notebook_placeholder:
      'Registre contradições nos testemunhos, sinetes, horas das vigílias e cifras deduzidas...',
    verdict_button_label: 'Proferir Sentença',
    verdict_dialog_title: 'Sentença Perante a Corte',
    verdict_submit_label: 'Selar sentença',
    verdict_culprit_question: '1. Quem perpetrou o crime?',
    verdict_motive_question: '2. Qual foi o móvel oculto?',
    verdict_evidence_question: '3. Qual indício desmente o testemunho?',
    dossier_pdf_button_label: 'Baixar Manuscrito (PDF)',
    audio_badge_label: 'Depoimento Falado (Reconstituição)',
    audio_transcript_heading: 'Transcrição do Depoimento',
    video_badge_label: 'Registro Visual (Indisponível na Era)',
    testimony_badge_label: 'Depoimento Jurado — Reconstituição Visual do Relato',
    report_badge_label: 'Crônica Oficial de Encerramento',
    report_solved_title: 'Sentença Confirmada pela Corte',
    report_closed_title: 'Inquérito Encerrado — Limite de Sentenças Atingido',
    report_culprit_label: 'Autor Confirmado',
    report_motive_label: 'Móvel Confirmado',
    report_timeline_heading: 'Crônica Verdadeira dos Acontecimentos',
    report_stats_heading: 'Registros dos Inquiridores',
    rank_card_heading: 'Carta-Patente da Ordem',
    rank_labels: {
      recruta: 'Noviço',
      investigador: 'Inquiridor',
      detetive_senior: 'Escriba-Mor',
      inspetor: 'Chanceler',
    },
  },
  antiquity: {
    era: 'antiquity',
    era_badge_label: 'Idade Antiga',
    era_short_label: 'Idade Antiga',
    era_period_label: 'Séc. V a.C. — III d.C.',
    era_tagline: 'Fóruns de mármore, papiros lacrados e conspirações senatoriais.',
    era_atmosphere:
      'Decifre inscrições em tabuinhas de cera, confronte cidadãos sob juramento e exponha traições ocultas nos arquivos do Império.',
    portal_image_path: '/images/eras/portal-antiquity.jpg',
    hub_eyebrow: 'Arquivo do Fórum • Selo de Bronze',
    hub_title: 'Anais do Magistrado',
    hub_subtitle:
      'Consulte sua Insígnia do Arquivo e abra os rolos selados confiados à sua magistratura.',
    cases_heading: 'Causas da Idade Antiga',
    empty_era_cases_notice:
      'Nenhum rolo da Idade Antiga foi arquivado neste fórum ainda. Novas causas clássicas estão em preparação.',
    workspace_label: 'Arquivo do Magistrado',
    folder_singular: 'Rolo',
    folder_plural: 'Rolos',
    evidence_singular: 'Prova',
    evidence_plural: 'Provas',
    suspects_tab_label: 'Cidadãos Sob Suspeita',
    suspects_intro:
      'Compare os relatos e interesses de cada cidadão com os papiros, selos e testemunhos reunidos.',
    board_tab_label: 'Mural do Fórum & Cronologia',
    manual_button_label: 'Rito do Fórum',
    manual_dialog_title: 'Manual de Investigação do Magistrado',
    locked_folder_notice: 'Rolo selado nos arquivos do Fórum.',
    unlock_button_label: 'Decifrar inscrição do lacre',
    unlock_dialog_prefix: 'Abrir rolo',
    unlock_input_label: 'Inscrição ou resposta ao enigma',
    unlock_placeholder: 'Inscrição ou nome deduzido...',
    unlock_submit_label: 'Validar inscrição',
    preamble_button_label: 'Prólogo',
    hints_button_label: 'Conselhos do Arquivista',
    hints_dialog_title: 'Notas do Arquivista do Fórum',
    notebook_button_label: 'Tabuinha',
    notebook_dialog_title: 'Tabuinha de Notas',
    notebook_placeholder:
      'Escreva apontamentos sobre cidadãos, rotas marítimas, selos de bronze e contradições nos relatos...',
    verdict_button_label: 'Apresentar Acusação',
    verdict_dialog_title: 'Julgamento no Fórum',
    verdict_submit_label: 'Proclamar acusação',
    verdict_culprit_question: '1. Quem é o autor do delito?',
    verdict_motive_question: '2. Qual foi a motivação real?',
    verdict_evidence_question: '3. Qual prova refuta a defesa?',
    dossier_pdf_button_label: 'Baixar Pergaminho (PDF)',
    audio_badge_label: 'Relato Oral (Reconstituição)',
    audio_transcript_heading: 'Registro Escrito do Relato',
    video_badge_label: 'Registro Visual (Indisponível na Era)',
    testimony_badge_label: 'Relato Testemunhal — Reconstituição Visual do Fórum',
    report_badge_label: 'Édito Oficial de Encerramento',
    report_solved_title: 'Verdade Revelada perante o Fórum',
    report_closed_title: 'Causa Encerrada — Limite de Acusações Atingido',
    report_culprit_label: 'Responsável Confirmado',
    report_motive_label: 'Motivação Confirmada',
    report_timeline_heading: 'Sequência Real dos Fatos',
    report_stats_heading: 'Anais dos Investigadores',
    rank_card_heading: 'Insígnia do Arquivo',
    rank_labels: {
      recruta: 'Discípulo',
      investigador: 'Escriba',
      detetive_senior: 'Questor',
      inspetor: 'Magistrado',
    },
  },
};

/**
 * Resolve o pacote completo de nomenclaturas de apresentação a partir da `era` do caso,
 * mesclando overrides opcionais definidos no manifesto do caso.
 */
export function resolveCasePresentation(
  era: CaseEra = 'contemporary',
  overrides?: CasePresentationOverrides | null,
): CasePresentation {
  const base = ERA_PRESENTATION_PRESETS[era];
  if (!overrides) {
    return base;
  }

  return CasePresentationSchema.parse({
    ...base,
    ...overrides,
    era,
    rank_labels: {
      ...base.rank_labels,
      ...(overrides.rank_labels ?? {}),
    },
  });
}
