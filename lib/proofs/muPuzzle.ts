/**
 * Hofstadter's MU puzzle (Gödel, Escher, Bach, 1979). Start from MI and use four rules:
 *   I.   a string ending in I may have U added:      xI  → xIU
 *   II.  the part after M may be doubled:             Mx  → Mxx
 *   III. any III may be replaced by U:                xIIIy → xUy
 *   IV.  any UU may be dropped:                       xUUy → xy
 * Can you reach MU? The number of I's starts at 1, rule II doubles it, rule III lowers it by 3 and
 * the others leave it alone, so it is never a multiple of 3. MU has none.
 */

export const MU_START = 'MI';
/** Rule II is refused beyond this length, so strings stay readable and searches stay small. */
export const MU_MAX_LENGTH = 40;

export interface MuMove {
  rule: 'I' | 'II' | 'III' | 'IV';
  /** Where the rule acts (for III and IV), as an index into the string. */
  at: number;
  result: string;
}

export const countI = (s: string) => [...s].filter((ch) => ch === 'I').length;

/** Every single-rule move available from s, within the length cap. */
export function muMoves(s: string, maxLength = MU_MAX_LENGTH): MuMove[] {
  const out: MuMove[] = [];
  if (s.endsWith('I') && s.length + 1 <= maxLength) out.push({ rule: 'I', at: s.length - 1, result: s + 'U' });
  if (s.startsWith('M') && 2 * s.length - 1 <= maxLength) out.push({ rule: 'II', at: 1, result: s + s.slice(1) });
  for (let i = 0; i + 3 <= s.length; i++) if (s.slice(i, i + 3) === 'III') out.push({ rule: 'III', at: i, result: s.slice(0, i) + 'U' + s.slice(i + 3) });
  for (let i = 0; i + 2 <= s.length; i++) if (s.slice(i, i + 2) === 'UU') out.push({ rule: 'IV', at: i, result: s.slice(0, i) + s.slice(i + 2) });
  return out;
}

export interface MuSearch {
  maxLength: number;
  /** Distinct strings reached without ever exceeding maxLength. */
  reached: number;
  /** How many reached strings have a number of I's ≡ 0, 1, 2 (mod 3). */
  byResidue: [number, number, number];
  foundMU: boolean;
  /** Every string reached. */
  seen: ReadonlySet<string>;
}

/** Breadth-first search of all strings reachable from MI through strings of length ≤ maxLength. */
export function searchMu(maxLength: number): MuSearch {
  const L = Math.max(2, Math.min(16, Math.floor(maxLength)));
  const seen = new Set<string>([MU_START]);
  const queue = [MU_START];
  for (let h = 0; h < queue.length; h++) {
    for (const m of muMoves(queue[h], L)) {
      if (seen.has(m.result)) continue;
      seen.add(m.result);
      queue.push(m.result);
    }
  }
  const byResidue: [number, number, number] = [0, 0, 0];
  for (const s of seen) byResidue[countI(s) % 3]++;
  return { maxLength: L, reached: seen.size, byResidue, foundMU: seen.has('MU'), seen };
}
