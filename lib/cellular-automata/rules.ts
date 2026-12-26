/** Life-like rules: a cell is born with one of the counts in `birth`, and lives on with one of those in `survive`. Bit n of a mask stands for n live neighbours. */
export interface LifeRule {
  birth: number;
  survive: number;
}

const mask = (counts: readonly number[]) => counts.reduce((m, n) => m | (1 << n), 0);
export const LIFE: LifeRule = { birth: mask([3]), survive: mask([2, 3]) };

/** Reads “B3/S23”, in either case and either order, or the old form “23/3” with survival first. Null if it is neither. */
export function parseRule(text: string): LifeRule | null {
  const t = text.trim().toUpperCase();
  const m = /^B([0-8]*)\/?S([0-8]*)$/.exec(t);
  const n = /^S([0-8]*)\/?B([0-8]*)$/.exec(t);
  const o = /^([0-8]*)\/([0-8]*)$/.exec(t);
  const [b, s] = m ? [m[1], m[2]] : n ? [n[2], n[1]] : o ? [o[2], o[1]] : [null, null];
  if (b === null || s === null) return null;
  return { birth: mask([...b].map(Number)), survive: mask([...s].map(Number)) };
}

const digits = (m: number) => Array.from({ length: 9 }, (_, n) => n).filter((n) => (m >> n) & 1).join('');
export const ruleText = (r: LifeRule) => `B${digits(r.birth)}/S${digits(r.survive)}`;
export const sameRule = (a: LifeRule, b: LifeRule) => a.birth === b.birth && a.survive === b.survive;

export const next = (rule: LifeRule, alive: number, neighbours: number): number => ((alive ? rule.survive : rule.birth) >> neighbours) & 1;

/**
 * One generation for 32 cells at once. The nine arguments are words of the cells and of their eight neighbours, each
 * shifted into place, so that bit i of every word belongs to cell i. Three rounds of one-bit adders count to eight.
 */
export function step32(rule: LifeRule, c: number, n0: number, n1: number, n2: number, n3: number, n4: number, n5: number, n6: number, n7: number): number {
  // Sums of the neighbours in three groups: each gives a ones bit and a twos bit.
  const a1 = n0 ^ n1 ^ n2;
  const a2 = (n0 & n1) | (n2 & (n0 ^ n1));
  const b1 = n3 ^ n4 ^ n5;
  const b2 = (n3 & n4) | (n5 & (n3 ^ n4));
  const c1 = n6 ^ n7;
  const c2 = n6 & n7;
  const ones = a1 ^ b1 ^ c1;
  const d2 = (a1 & b1) | (c1 & (a1 ^ b1));
  // Four words of twos: their sum gives twos, fours and eights.
  const p = a2 ^ b2;
  const q = c2 ^ d2;
  const twos = p ^ q;
  const pc = a2 & b2;
  const qc = c2 & d2;
  const r = p & q;
  const fours = pc ^ qc ^ r;
  const eights = pc & qc;
  if (rule.birth === LIFE.birth && rule.survive === LIFE.survive) return twos & ~fours & ~eights & (ones | c);
  let out = 0;
  for (let k = 0; k <= 8; k++) {
    const b = (rule.birth >> k) & 1;
    const s = (rule.survive >> k) & 1;
    if (!b && !s) continue;
    const here = (k & 1 ? ones : ~ones) & (k & 2 ? twos : ~twos) & (k & 4 ? fours : ~fours) & (k & 8 ? eights : ~eights);
    out |= here & (b && s ? -1 : b ? ~c : c);
  }
  return out;
}

/** Named rules, with who found or named them where that is known. */
export const NAMED_RULES: readonly { id: string; name: string; rule: string; note: string }[] = [
  { id: 'life', name: 'Life', rule: 'B3/S23', note: 'John Conway, 1970. Most starts settle into small debris, and a few never do.' },
  { id: 'highlife', name: 'HighLife', rule: 'B36/S23', note: 'Life with one more way to be born. It has a small pattern that copies itself.' },
  { id: 'daynight', name: 'Day and Night', rule: 'B3678/S34678', note: 'Swap living and dead, and the rule is the same.' },
  { id: 'seeds', name: 'Seeds', rule: 'B2/S', note: 'No cell lives longer than one generation, and nearly everything explodes.' },
  { id: 'maze', name: 'Maze', rule: 'B3/S12345', note: 'Cells rarely die, so corridors grow and freeze.' },
  { id: 'coral', name: 'Coral', rule: 'B3/S45678', note: 'Solid lumps grow slowly, with a rough edge.' },
  { id: 'vote', name: 'Majority', rule: 'B5678/S45678', note: 'Each cell joins the majority of the nine cells around and including it.' },
  { id: 'anneal', name: 'Twisted majority', rule: 'B4678/S35678', note: 'A majority vote with the two closest results swapped. The borders shrink as if they had surface tension.' },
  { id: 'parity', name: 'Parity', rule: 'B1357/S1357', note: 'Alive if an odd number of neighbours are. Every pattern is copied.' },
];
