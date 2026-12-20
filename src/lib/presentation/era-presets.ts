import { z } from 'zod';

/**
 * Eras históricas suportadas pela camada de apresentação ao jogador.
 * A arquitetura interna (SQL, endpoints, enums de patente) permanece canônica e agnóstica de era.
 */
export const CaseEraSchema = z.enum(['contemporary', 'medieval', 'antiquity']);
export type CaseEra = z.infer<typeof CaseEraSchema>;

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
    workspace_label: z.string().min(1),
    folder_singular: z.string().min(1),
    folder_plural: z.string().min(1),
    evidence_singular: z.string().min(1),
    evidence_plural: z.string().min(1),
    suspects_tab_label: z.string().min(1),
    suspects_intro: z.string().min(1),
    locked_folder_notice: z.string().min(1),
    unlock_button_label: z.string().min(1),
    unlock_dialog_prefix: z.string().min(1),
    unlock_input_label: z.string().min(1),
    unlock_submit_label: z.string().min(1),
    hints_button_label: z.string().min(1),
    hints_dialog_title: z.string().min(1),
    verdict_button_label: z.string().min(1),
    verdict_dialog_title: z.string().min(1),
    verdict_submit_label: z.string().min(1),
    verdict_culprit_question: z.string().min(1),
    verdict_motive_question: z.string().min(1),
    verdict_evidence_question: z.string().min(1),
    dossier_pdf_button_label: z.string().min(1),
    audio_badge_label: z.string().min(1),
    audio_transcript_heading: z.string().min(1),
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
    era_badge_label: 'Era Contemporânea',
    workspace_label: 'Terminal da Delegacia',
    folder_singular: 'Pasta',
    folder_plural: 'Pastas',
    evidence_singular: 'Evidência',
    evidence_plural: 'Evidências',
    suspects_tab_label: 'Fichas dos Suspeitos',
    suspects_intro:
      'Cruze o histórico de cada suspeito com os documentos, horários e gravações do dossiê.',
    locked_folder_notice: 'Conteúdo sigiloso protegido no servidor.',
    unlock_button_label: 'Inserir senha para abrir',
    unlock_dialog_prefix: 'Desbloquear',
    unlock_input_label: 'Senha ou pista deduzida',
    unlock_submit_label: 'Validar no servidor',
    hints_button_label: 'Dicas',
    hints_dialog_title: 'Central de Dicas Graduais',
    verdict_button_label: 'Submeter Veredito',
    verdict_dialog_title: 'Submeter Veredito Oficial',
    verdict_submit_label: 'Confirmar acusação',
    verdict_culprit_question: '1. Quem é o culpado?',
    verdict_motive_question: '2. Qual foi o motivo real?',
    verdict_evidence_question: '3. Qual prova derruba o álibi?',
    dossier_pdf_button_label: 'Baixar Dossiê PDF',
    audio_badge_label: 'Evidência de Áudio Oficial',
    audio_transcript_heading: 'Transcrição Oficial do Áudio',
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
    workspace_label: 'Mesa de Inquirição',
    folder_singular: 'Lacre',
    folder_plural: 'Lacres',
    evidence_singular: 'Indício',
    evidence_plural: 'Indícios',
    suspects_tab_label: 'Rol de Suspeitos',
    suspects_intro:
      'Confronte os depoimentos e interesses de cada figura da corte com os manuscritos selados.',
    locked_folder_notice: 'Pergaminho lacrado sob sigilo da corte.',
    unlock_button_label: 'Quebrar selo com chave',
    unlock_dialog_prefix: 'Romper selo de',
    unlock_input_label: 'Palavra-chave ou cifra deduzida',
    unlock_submit_label: 'Verificar selo',
    hints_button_label: 'Notas do Escriba',
    hints_dialog_title: 'Anotações Confidenciais do Escriba',
    verdict_button_label: 'Proferir Sentença',
    verdict_dialog_title: 'Sentença Perante a Corte',
    verdict_submit_label: 'Selar sentença',
    verdict_culprit_question: '1. Quem perpetrou o crime?',
    verdict_motive_question: '2. Qual foi o móvel oculto?',
    verdict_evidence_question: '3. Qual indício desmente o testemunho?',
    dossier_pdf_button_label: 'Baixar Manuscrito (PDF)',
    audio_badge_label: 'Depoimento Falado (Reconstituição)',
    audio_transcript_heading: 'Transcrição do Depoimento',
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
    workspace_label: 'Arquivo do Magistrado',
    folder_singular: 'Rolo',
    folder_plural: 'Rolos',
    evidence_singular: 'Prova',
    evidence_plural: 'Provas',
    suspects_tab_label: 'Cidadãos Sob Suspeita',
    suspects_intro:
      'Compare os relatos e interesses de cada cidadão com os papiros, selos e testemunhos reunidos.',
    locked_folder_notice: 'Rolo selado nos arquivos do Fórum.',
    unlock_button_label: 'Decifrar inscrição do lacre',
    unlock_dialog_prefix: 'Abrir rolo',
    unlock_input_label: 'Inscrição, nome ou código deduzido',
    unlock_submit_label: 'Validar inscrição',
    hints_button_label: 'Conselhos do Arquivista',
    hints_dialog_title: 'Notas do Arquivista do Fórum',
    verdict_button_label: 'Apresentar Acusação',
    verdict_dialog_title: 'Julgamento no Fórum',
    verdict_submit_label: 'Proclamar acusação',
    verdict_culprit_question: '1. Quem é o autor do delito?',
    verdict_motive_question: '2. Qual foi a motivação real?',
    verdict_evidence_question: '3. Qual prova refuta a defesa?',
    dossier_pdf_button_label: 'Baixar Pergaminho (PDF)',
    audio_badge_label: 'Relato Oral (Reconstituição)',
    audio_transcript_heading: 'Registro Escrito do Relato',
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
