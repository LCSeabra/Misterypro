import { describe, expect, it } from 'vitest';
import {
  matchesFolderUnlockAnswer,
  normalizeAnswer,
} from '@/lib/engine/normalize-answer';

describe('normalizeAnswer & matchesFolderUnlockAnswer', () => {
  it('remove acentos, pontuação, espaços e padroniza em minúsculas', () => {
    expect(normalizeAnswer('  PLK-4E21  ')).toBe('plk4e21');
    expect(normalizeAnswer('São Paulo — 19:45!')).toBe('saopaulo1945');
    expect(normalizeAnswer('ÁGUIA_Dourada.07')).toBe('aguiadourada07');
    expect(normalizeAnswer('   ---   ')).toBe('');
  });

  it('valida variações equivalentes da mesma senha contra a lista aceita', () => {
    const accepted = ['PLK-4E21', 'São Sebastião'];

    expect(matchesFolderUnlockAnswer('plk4e21', accepted)).toBe(true);
    expect(matchesFolderUnlockAnswer('Plk 4e21', accepted)).toBe(true);
    expect(matchesFolderUnlockAnswer('sao sebastiao', accepted)).toBe(true);
    expect(matchesFolderUnlockAnswer('SÃO-SEBASTIÃO!', accepted)).toBe(true);
  });

  it('rejeita respostas vazias, apenas pontuação ou incorretas', () => {
    expect(matchesFolderUnlockAnswer('', ['PLK4E21'])).toBe(false);
    expect(matchesFolderUnlockAnswer('   ---  ', ['PLK4E21'])).toBe(false);
    expect(matchesFolderUnlockAnswer('PLK4E22', ['PLK4E21'])).toBe(false);
    expect(matchesFolderUnlockAnswer('PLK4E21', [])).toBe(false);
  });
});
