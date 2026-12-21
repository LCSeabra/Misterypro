import { z } from 'zod';
import { CaseEraSchema, type CaseEra } from '@/lib/presentation/era-presets';

export const AvatarSkinToneSchema = z.enum([
  'ivory',
  'sand',
  'olive',
  'bronze',
  'umber',
  'ebony',
]);
export const AvatarFaceShapeSchema = z.enum(['sharp', 'classic', 'rugged']);
export const AvatarEyesSchema = z.enum(['keen', 'tired', 'piercing']);
export const AvatarHairStyleSchema = z.enum([
  'short',
  'parted',
  'long',
  'tied',
  'waves',
  'shaved',
]);
export const AvatarHairColorSchema = z.enum([
  'black',
  'dark_brown',
  'chestnut',
  'auburn',
  'silver',
  'blonde',
]);
export const AvatarFacialFeatureSchema = z.enum([
  'none',
  'scar',
  'stubble',
  'mustache',
  'freckles',
]);

export type AvatarSkinTone = z.infer<typeof AvatarSkinToneSchema>;
export type AvatarFaceShape = z.infer<typeof AvatarFaceShapeSchema>;
export type AvatarEyes = z.infer<typeof AvatarEyesSchema>;
export type AvatarHairStyle = z.infer<typeof AvatarHairStyleSchema>;
export type AvatarHairColor = z.infer<typeof AvatarHairColorSchema>;
export type AvatarFacialFeature = z.infer<typeof AvatarFacialFeatureSchema>;

export const BaseAvatarTraitsSchema = z
  .object({
    skin_tone: AvatarSkinToneSchema,
    face_shape: AvatarFaceShapeSchema,
    eyes: AvatarEyesSchema,
    hair_style: AvatarHairStyleSchema,
    hair_color: AvatarHairColorSchema,
    facial_feature: AvatarFacialFeatureSchema,
  })
  .strict();

export type BaseAvatarTraits = z.infer<typeof BaseAvatarTraitsSchema>;

export const ERA_OUTFIT_CATALOG: Record<
  CaseEra,
  readonly { id: string; label: string; description: string }[]
> = {
  antiquity: [
    {
      id: 'toga_magistrate',
      label: 'Toga de Magistrado',
      description: 'Linho escuro com borda carmesim do Fórum',
    },
    {
      id: 'scribe_tunic',
      label: 'Túnica de Escriba',
      description: 'Tecido ocre com faixa de arquivo',
    },
    {
      id: 'philosopher_mantle',
      label: 'Manto Filosófico',
      description: 'Drapeado sóbrio de investigador errante',
    },
    {
      id: 'urban_guard_cuirass',
      label: 'Couraça Urbana',
      description: 'Couro reforçado com ombreira de bronze',
    },
  ],
  medieval: [
    {
      id: 'inquisitor_cloak',
      label: 'Manto de Inquiridor',
      description: 'Lã pesada com gola alta e fecho de latão',
    },
    {
      id: 'monastic_habit',
      label: 'Hábito de Escriba',
      description: 'Veste monástica de arquivista da abadia',
    },
    {
      id: 'royal_doublet',
      label: 'Gibão da Guarda Real',
      description: 'Bordado nobre em couro escuro e ouro velho',
    },
    {
      id: 'court_traveler',
      label: 'Capa de Viajante',
      description: 'Tecido de estrada com cinto transversal',
    },
  ],
  contemporary: [
    {
      id: 'trenchcoat_90s',
      label: 'Sobretudo Noir (Anos 90)',
      description: 'Gola levantada clássica de delegacia noturna',
    },
    {
      id: 'precinct_blazer',
      label: 'Blazer & Gravata Fina',
      description: 'Traje de investigador de homicídios 1998',
    },
    {
      id: 'field_leather',
      label: 'Jaqueta de Couro',
      description: 'Visual operacional de rua e campana',
    },
    {
      id: 'holster_shirt',
      label: 'Camisa & Suspensório',
      description: 'Madrugada no plantão com coldre axilar',
    },
  ],
};

export const ERA_ACCESSORY_CATALOG: Record<
  CaseEra,
  readonly { id: string; label: string }[]
> = {
  antiquity: [
    { id: 'none', label: 'Nenhum' },
    { id: 'laurel_pin', label: 'Coroa de Louros' },
    { id: 'bronze_fibula', label: 'Fíbula de Bronze' },
    { id: 'wax_stylus', label: 'Cálamo & Papiro' },
  ],
  medieval: [
    { id: 'none', label: 'Nenhum' },
    { id: 'order_medallion', label: 'Medalhão da Ordem' },
    { id: 'brass_monocle', label: 'Lente de Latão' },
    { id: 'raised_hood', label: 'Capuz Sombrio' },
  ],
  contemporary: [
    { id: 'none', label: 'Nenhum' },
    { id: 'aviator_glasses_90s', label: 'Óculos Anos 90' },
    { id: 'precinct_badge', label: 'Crachá no Pescoço' },
    { id: 'wire_earpiece', label: 'Fone de Escuta' },
  ],
};

export const ERA_CODENAME_SUGGESTIONS: Record<CaseEra, readonly string[]> = {
  antiquity: [
    'Questor Marcus',
    'Lívia de Alexandria',
    'Cassius Verus',
    'Helena do Fórum',
    'Titus Scribe',
    'Valéria Corvus',
  ],
  medieval: [
    'Irmão Alaric',
    'Beatriz de Valmont',
    'Inquiridor Roland',
    'Clara de Avignon',
    'Escriba Aldous',
    'Isolde da Ordem',
  ],
  contemporary: [
    'Det. Seabra',
    'Insp. Helena Braga',
    'Det. Marcos Nogueira',
    'Agente Renata Dias',
    'Det. Arthur Mendonça',
    'Insp. Sofia Lemos',
  ],
};

export const SKIN_TONE_PALETTE: Record<
  AvatarSkinTone,
  { label: string; base: string; shadow: string; highlight: string }
> = {
  ivory: { label: 'Marfim', base: '#ecd3be', shadow: '#c59c7f', highlight: '#f7e5d6' },
  sand: { label: 'Areia', base: '#ddb592', shadow: '#b3845f', highlight: '#ecc9aa' },
  olive: { label: 'Oliva', base: '#c79b73', shadow: '#966b46', highlight: '#dab28d' },
  bronze: { label: 'Bronze', base: '#a8754f', shadow: '#794d2e', highlight: '#be8b65' },
  umber: { label: 'Castanho', base: '#815236', shadow: '#58331e', highlight: '#9a6849' },
  ebony: { label: 'Ébano', base: '#593726', shadow: '#371f14', highlight: '#734b37' },
};

export const HAIR_COLOR_PALETTE: Record<
  AvatarHairColor,
  { label: string; base: string; highlight: string }
> = {
  black: { label: 'Preto', base: '#1a1b22', highlight: '#34384a' },
  dark_brown: { label: 'Castanho Escuro', base: '#34241c', highlight: '#523b2e' },
  chestnut: { label: 'Castanho Médio', base: '#5d3d28', highlight: '#7c553b' },
  auburn: { label: 'Ruivo Escuro', base: '#7d3421', highlight: '#a64d34' },
  silver: { label: 'Grisalho / Prata', base: '#8e95a3', highlight: '#c3c9d4' },
  blonde: { label: 'Loiro Envelhecido', base: '#b69152', highlight: '#d6b475' },
};

export const FACE_SHAPE_OPTIONS: readonly { id: AvatarFaceShape; label: string }[] = [
  { id: 'classic', label: 'Clássico' },
  { id: 'sharp', label: 'Angular' },
  { id: 'rugged', label: 'Marcado' },
];

export const EYES_OPTIONS: readonly { id: AvatarEyes; label: string }[] = [
  { id: 'keen', label: 'Analítico' },
  { id: 'piercing', label: 'Implacável' },
  { id: 'tired', label: 'Veterano' },
];

export const HAIR_STYLE_OPTIONS: readonly { id: AvatarHairStyle; label: string }[] = [
  { id: 'parted', label: 'Risca Lateral' },
  { id: 'short', label: 'Curto' },
  { id: 'waves', label: 'Ondulado' },
  { id: 'long', label: 'Longo' },
  { id: 'tied', label: 'Preso' },
  { id: 'shaved', label: 'Raspado' },
];

export const FACIAL_FEATURE_OPTIONS: readonly { id: AvatarFacialFeature; label: string }[] = [
  { id: 'none', label: 'Nenhuma' },
  { id: 'stubble', label: 'Barba Curta' },
  { id: 'mustache', label: 'Bigode' },
  { id: 'scar', label: 'Cicatriz' },
  { id: 'freckles', label: 'Sardas' },
];

export const DEFAULT_BASE_AVATAR: BaseAvatarTraits = {
  skin_tone: 'olive',
  face_shape: 'classic',
  eyes: 'keen',
  hair_style: 'parted',
  hair_color: 'dark_brown',
  facial_feature: 'none',
};

export function getDefaultOutfitForEra(era: CaseEra): string {
  return ERA_OUTFIT_CATALOG[era][0]!.id;
}

export function getDefaultAccessoryForEra(era: CaseEra): string {
  return ERA_ACCESSORY_CATALOG[era][1]?.id ?? 'none';
}

export function isValidOutfitForEra(era: CaseEra, outfitId: string): boolean {
  return ERA_OUTFIT_CATALOG[era].some((item) => item.id === outfitId);
}

export function isValidAccessoryForEra(era: CaseEra, accessoryId: string): boolean {
  return ERA_ACCESSORY_CATALOG[era].some((item) => item.id === accessoryId);
}

export const DetectiveAvatarSchema = BaseAvatarTraitsSchema.extend({
  outfit: z.string().min(1).max(48),
  accessory: z.string().min(1).max(48),
}).strict();

export type DetectiveAvatar = z.infer<typeof DetectiveAvatarSchema>;

export const DetectivePersonaSchema = z
  .object({
    codename: z
      .string()
      .trim()
      .min(2, 'Informe um nome ou codinome com pelo menos 2 caracteres.')
      .max(36, 'O nome deve ter no máximo 36 caracteres.'),
    avatar: DetectiveAvatarSchema,
    updated_at: z.string().min(1),
  })
  .strict();

export type DetectivePersona = z.infer<typeof DetectivePersonaSchema>;

export const EraPersonasMapSchema = z
  .object({
    antiquity: DetectivePersonaSchema.optional(),
    medieval: DetectivePersonaSchema.optional(),
    contemporary: DetectivePersonaSchema.optional(),
  })
  .strict();

export type EraPersonasMap = z.infer<typeof EraPersonasMapSchema>;

export const UpsertEraPersonaRequestSchema = z
  .object({
    era: CaseEraSchema,
    codename: z
      .string()
      .trim()
      .min(2, 'Informe um nome ou codinome com pelo menos 2 caracteres.')
      .max(36, 'O nome deve ter no máximo 36 caracteres.'),
    avatar: DetectiveAvatarSchema,
  })
  .strict()
  .superRefine((data, ctx) => {
    if (!isValidOutfitForEra(data.era, data.avatar.outfit)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['avatar', 'outfit'],
        message: 'O traje selecionado não pertence a esta era histórica.',
      });
    }
    if (!isValidAccessoryForEra(data.era, data.avatar.accessory)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['avatar', 'accessory'],
        message: 'O acessório selecionado não pertence a esta era histórica.',
      });
    }
  });

export type UpsertEraPersonaRequest = z.infer<typeof UpsertEraPersonaRequestSchema>;

export function extractBaseAvatarTraits(avatar: DetectiveAvatar): BaseAvatarTraits {
  return {
    skin_tone: avatar.skin_tone,
    face_shape: avatar.face_shape,
    eyes: avatar.eyes,
    hair_style: avatar.hair_style,
    hair_color: avatar.hair_color,
    facial_feature: avatar.facial_feature,
  };
}

/**
 * Monta o rascunho inicial do Criador de Identidade para a era selecionada:
 * - Se já existe persona na era, carrega ela.
 * - Caso contrário, reaproveita os 6 traços físicos de `baseAvatar` (se existir)
 *   e aplica traje/acessório padrão autênticos da era.
 */
export function resolveInitialPersonaDraft(
  era: CaseEra,
  existingPersona: DetectivePersona | null | undefined,
  baseAvatar: BaseAvatarTraits | null | undefined,
): { codename: string; avatar: DetectiveAvatar; inheritedBaseTraits: boolean } {
  if (existingPersona) {
    return {
      codename: existingPersona.codename,
      avatar: {
        ...existingPersona.avatar,
        outfit: isValidOutfitForEra(era, existingPersona.avatar.outfit)
          ? existingPersona.avatar.outfit
          : getDefaultOutfitForEra(era),
        accessory: isValidAccessoryForEra(era, existingPersona.avatar.accessory)
          ? existingPersona.avatar.accessory
          : getDefaultAccessoryForEra(era),
      },
      inheritedBaseTraits: false,
    };
  }

  const traits = baseAvatar ?? DEFAULT_BASE_AVATAR;
  return {
    codename: '',
    avatar: {
      ...traits,
      outfit: getDefaultOutfitForEra(era),
      accessory: getDefaultAccessoryForEra(era),
    },
    inheritedBaseTraits: Boolean(baseAvatar),
  };
}

/**
 * Sanitiza payloads JSONB lidos do banco sem derrubar a requisição caso exista
 * dado legado parcial.
 */
export function parseSafeBaseAvatar(raw: unknown): BaseAvatarTraits | null {
  const parsed = BaseAvatarTraitsSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

export function parseSafeEraPersonas(raw: unknown): EraPersonasMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const source = raw as Record<string, unknown>;
  const result: EraPersonasMap = {};
  for (const era of ['antiquity', 'medieval', 'contemporary'] as const) {
    const candidate = source[era];
    if (!candidate) continue;
    const parsed = DetectivePersonaSchema.safeParse(candidate);
    if (
      parsed.success &&
      isValidOutfitForEra(era, parsed.data.avatar.outfit) &&
      isValidAccessoryForEra(era, parsed.data.avatar.accessory)
    ) {
      result[era] = parsed.data;
    }
  }
  return result;
}
