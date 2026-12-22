import { describe, expect, it } from 'vitest';
import {
  playSealBreakSfx,
  playSealRejectSfx,
  readSfxMutedPreference,
} from '@/lib/presentation/seal-sfx';

describe('seal-sfx (Web Audio API procedural seguro)', () => {
  it('retorna false de forma segura quando silenciado ou sem AudioContext (SSR/Node)', () => {
    expect(playSealBreakSfx('medieval', true)).toBe(false);
    expect(playSealRejectSfx('medieval', true)).toBe(false);
    expect(playSealBreakSfx('medieval', false)).toBe(false);
    expect(playSealBreakSfx('antiquity', false)).toBe(false);
    expect(playSealBreakSfx('contemporary', false)).toBe(false);
    expect(playSealRejectSfx('contemporary', false)).toBe(false);
    expect(readSfxMutedPreference()).toBe(false);
  });
});
