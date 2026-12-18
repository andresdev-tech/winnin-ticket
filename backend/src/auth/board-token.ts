import { createHash, randomBytes } from 'crypto';

// Sin caracteres confusos (0/O, 1/I/L) para que sea fácil de dictar o copiar
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** Genera un token tipo WT-ABCD-EFGH-JKMN-PQRS (~99 bits de entropía). */
export function generateBoardToken(): string {
  const bytes = randomBytes(20);
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]);
  const groups = [0, 4, 8, 12].map((i) => chars.slice(i, i + 4).join(''));
  return `WT-${groups.join('-')}`;
}

export function normalizeBoardToken(token: string): string {
  return token.trim().toUpperCase().replace(/\s+/g, '');
}

/** El token tiene alta entropía, así que SHA-256 es suficiente para guardarlo. */
export function hashBoardToken(token: string): string {
  return createHash('sha256').update(normalizeBoardToken(token)).digest('hex');
}
