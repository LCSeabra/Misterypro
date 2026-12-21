import { z } from 'zod';

export const PdfEraSchema = z.enum(['contemporary', 'medieval', 'antiquity']);
export const PdfArchetypeSchema = z.enum([
  'official-report',
  'ledger-receipt',
  'correspondence',
  'press-clipping',
  'ticket-stub',
]);

export const PdfDocumentSpecSchema = z.object({
  evidence_id: z.string().min(1),
  output_relative_path: z.string().min(1),
  archetype: PdfArchetypeSchema,
  era_override: PdfEraSchema.optional(),
  doc_code: z.string().min(1),
  header_institution: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().optional(),
  date_label: z.string().min(1),
  location_label: z.string().min(1),
  protocol_number: z.string().min(1),
  stamp_text: z.string().optional(),
  metadata: z.array(
    z.object({
      label: z.string().min(1),
      value: z.string().min(1),
    }),
  ),
  sections: z
    .array(
      z.object({
        heading: z.string().min(1).optional(),
        paragraphs: z.array(z.string().min(1)).min(1),
      }),
    )
    .min(1),
  ledger_rows: z
    .array(
      z.object({
        date: z.string().min(1),
        description: z.string().min(1),
        reference: z.string().optional(),
        amount: z.string().min(1),
      }),
    )
    .optional(),
  signature_block: z
    .object({
      name: z.string().min(1),
      role: z.string().min(1),
      note: z.string().optional(),
    })
    .optional(),
  footnotes: z.array(z.string().min(1)).optional(),
});

export const CaseDocumentsSpecSchema = z.object({
  schema_version: z.literal(1),
  era: PdfEraSchema,
  dossier_title: z.string().min(1),
  dossier_subtitle: z.string().min(1),
  dossier_intro: z.string().min(1),
  dossier_seal_label: z.string().min(1).default('ARQUIVO INICIAL'),
  documents: z.array(PdfDocumentSpecSchema).min(1),
});

export type PdfEra = z.infer<typeof PdfEraSchema>;
export type PdfArchetype = z.infer<typeof PdfArchetypeSchema>;
export type PdfDocumentSpec = z.infer<typeof PdfDocumentSpecSchema>;
export type CaseDocumentsSpec = z.infer<typeof CaseDocumentsSpecSchema>;
