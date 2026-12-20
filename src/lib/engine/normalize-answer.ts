import crypto from 'node:crypto';

/**
 * Normalização determinística de senhas/pistas de desbloqueio conforme docs/CONTRACTS.md:
 * NFD -> remove diacríticos -> lowercase -> remove tudo fora de [a-z0-9].
 */
export function normalizeAnswer(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function sha256Digest(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

/**
 * Compara a resposta enviada contra todas as variações aceitas da pasta
 * usando digests SHA-256 em tempo constante (evita vazamento por timing).
 */
export function matchesFolderUnlockAnswer(
  submittedRaw: string,
  acceptedAnswers: readonly string[],
): boolean {
  const normalizedSubmitted = normalizeAnswer(submittedRaw);
  if (normalizedSubmitted.length === 0 || acceptedAnswers.length === 0) {
    return false;
  }

  const submittedHash = sha256Digest(normalizedSubmitted);
  let matched = false;

  for (const candidate of acceptedAnswers) {
    const normalizedCandidate = normalizeAnswer(candidate);
    if (normalizedCandidate.length === 0) {
      continue;
    }
    const candidateHash = sha256Digest(normalizedCandidate);
    if (crypto.timingSafeEqual(submittedHash, candidateHash)) {
      matched = true;
    }
  }

  return matched;
}
