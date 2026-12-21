import { describe, expect, it } from 'vitest';
import {
  DEFAULT_BASE_AVATAR,
  ERA_ACCESSORY_CATALOG,
  ERA_OUTFIT_CATALOG,
  UpsertEraPersonaRequestSchema,
  extractBaseAvatarTraits,
  parseSafeBaseAvatar,
  parseSafeEraPersonas,
  resolveInitialPersonaDraft,
} from '@/lib/presentation/detective-avatar';
import {
  ERA_PRESENTATION_PRESETS,
  ORDERED_CASE_ERAS,
} from '@/lib/presentation/era-presets';

describe('Trilha A — Identidade de Detetive & Catálogo Multi-Era', () => {
  it('cada era possui preset completo, imagem de portal e trajes/acessórios próprios', () => {
    for (const era of ORDERED_CASE_ERAS) {
      const preset = ERA_PRESENTATION_PRESETS[era];
      expect(preset.portal_image_path).toMatch(/^\/images\/eras\/.+\.jpg$/);
      expect(preset.notebook_dialog_title.length).toBeGreaterThan(3);
      expect(ERA_OUTFIT_CATALOG[era].length).toBeGreaterThanOrEqual(4);
      expect(ERA_ACCESSORY_CATALOG[era].length).toBeGreaterThanOrEqual(4);
    }

    // Garante atmosfera Anos 90–2000 explicitada na era contemporânea
    expect(ERA_PRESENTATION_PRESETS.contemporary.era_badge_label).toContain('90–2000');
  });

  it('rejeita traje ou acessório pertencente a outra era histórica', () => {
    const invalidCrossEra = UpsertEraPersonaRequestSchema.safeParse({
      era: 'antiquity',
      codename: 'Questor Marcus',
      avatar: {
        ...DEFAULT_BASE_AVATAR,
        outfit: 'trenchcoat_90s', // traje dos anos 90 na Antiguidade
        accessory: 'laurel_pin',
      },
    });
    expect(invalidCrossEra.success).toBe(false);

    const invalidAccessory = UpsertEraPersonaRequestSchema.safeParse({
      era: 'medieval',
      codename: 'Irmão Alaric',
      avatar: {
        ...DEFAULT_BASE_AVATAR,
        outfit: 'inquisitor_cloak',
        accessory: 'aviator_glasses_90s', // acessório anos 90 na Idade Média
      },
    });
    expect(invalidAccessory.success).toBe(false);
  });

  it('aceita payload válido de persona e extrai base_avatar para reuso em outras eras', () => {
    const valid = UpsertEraPersonaRequestSchema.parse({
      era: 'medieval',
      codename: '  Irmão Alaric  ',
      avatar: {
        skin_tone: 'bronze',
        face_shape: 'sharp',
        eyes: 'piercing',
        hair_style: 'waves',
        hair_color: 'auburn',
        facial_feature: 'scar',
        outfit: 'inquisitor_cloak',
        accessory: 'order_medallion',
      },
    });

    expect(valid.codename).toBe('Irmão Alaric');

    const baseTraits = extractBaseAvatarTraits(valid.avatar);
    expect(baseTraits).toEqual({
      skin_tone: 'bronze',
      face_shape: 'sharp',
      eyes: 'piercing',
      hair_style: 'waves',
      hair_color: 'auburn',
      facial_feature: 'scar',
    });

    // Ao entrar em Contemporânea sem persona prévia, herda os 6 traços físicos e troca para traje 90s
    const nextEraDraft = resolveInitialPersonaDraft('contemporary', undefined, baseTraits);
    expect(nextEraDraft.inheritedBaseTraits).toBe(true);
    expect(nextEraDraft.codename).toBe('');
    expect(nextEraDraft.avatar.skin_tone).toBe('bronze');
    expect(nextEraDraft.avatar.facial_feature).toBe('scar');
    expect(nextEraDraft.avatar.outfit).toBe('trenchcoat_90s');
  });

  it('sanitiza dados JSONB corrompidos ou parciais sem lançar exceção', () => {
    expect(parseSafeBaseAvatar({ invalid: true })).toBeNull();
    expect(
      parseSafeEraPersonas({
        antiquity: { codename: 'X', avatar: { broken: 1 } },
        contemporary: {
          codename: 'Det. Seabra',
          avatar: {
            ...DEFAULT_BASE_AVATAR,
            outfit: 'precinct_blazer',
            accessory: 'aviator_glasses_90s',
          },
          updated_at: '2026-12-21T10:00:00.000Z',
        },
      }),
    ).toEqual({
      contemporary: {
        codename: 'Det. Seabra',
        avatar: {
          ...DEFAULT_BASE_AVATAR,
          outfit: 'precinct_blazer',
          accessory: 'aviator_glasses_90s',
        },
        updated_at: '2026-12-21T10:00:00.000Z',
      },
    });
  });
});
