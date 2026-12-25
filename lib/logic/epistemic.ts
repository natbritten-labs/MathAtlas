/** What people know, as the worlds they cannot rule out, and what a public announcement does (Hintikka 1962; Plaza 1989). */

/* ------------------------------------------------------------ paint on foreheads */

export interface Party {
  people: number;
  /** Bit i is set when person i has paint on their forehead. */
  painted: number;
  /** The host says aloud that somebody has paint. */
  told: boolean;
  /** sees[i] is the set, as bits, of the others that person i can see. */
  sees: readonly number[];
}
export const everyoneSees = (n: number): number[] => Array.from({ length: n }, (_, i) => ((1 << n) - 1) & ~(1 << i));
export interface Round {
  /** Worlds that nobody has ruled out in public so far. */
  worlds: number[];
  /** Who can say for certain whether they have paint, in the true world, as bits. */
  sure: number;
}
const sure = (p: Party, worlds: readonly number[], w: number): number => {
  let out = 0;
  for (let i = 0; i < p.people; i++) {
    const same = worlds.filter((u) => (u & p.sees[i]) === (w & p.sees[i]));
    if (same.every((u) => ((u >> i) & 1) === ((w >> i) & 1))) out |= 1 << i;
  }
  return out;
};
/** Round by round, everybody who is sure steps forward at the same moment, and everyone sees who did. */
export function rounds(p: Party): Round[] {
  let worlds = Array.from({ length: 1 << p.people }, (_, w) => w).filter((w) => !p.told || w > 0);
  const out: Round[] = [];
  for (;;) {
    const now = sure(p, worlds, p.painted);
    out.push({ worlds, sure: now });
    const next = worlds.filter((w) => sure(p, worlds, w) === now);
    if (next.length === worlds.length) return out;
    worlds = next;
  }
}
/** Pairs of worlds that some person cannot tell apart, with who. */
export function links(p: Party, worlds: readonly number[]): { a: number; b: number; who: number }[] {
  const out: { a: number; b: number; who: number }[] = [];
  for (let i = 0; i < worlds.length; i++) for (let j = 0; j < i; j++) for (let who = 0; who < p.people; who++) if ((worlds[i] & p.sees[who]) === (worlds[j] & p.sees[who])) out.push({ a: worlds[j], b: worlds[i], who });
  return out;
}

/* ------------------------------------------------------------ the buried chest */

export interface Spot {
  row: number;
  col: number;
}
/** Rhea has been told the row and Cole the column. */
export type Speaker = 'row' | 'col';
export type Line = { who: Speaker; says: 'know' | 'dunno' | 'otherDunno' };
const alike = (who: Speaker, a: Spot, b: Spot) => (who === 'row' ? a.row === b.row : a.col === b.col);
export const knows = (who: Speaker, s: Spot, left: readonly Spot[]): boolean => left.filter((t) => alike(who, s, t)).length === 1;
const other = (w: Speaker): Speaker => (w === 'row' ? 'col' : 'row');
/** Could this person truthfully say this, if the chest were here and these places were still possible? */
export function couldSay(l: Line, s: Spot, left: readonly Spot[]): boolean {
  if (l.says === 'know') return knows(l.who, s, left);
  if (l.says === 'dunno') return !knows(l.who, s, left);
  // “I am certain that the other does not know.”
  return left.filter((t) => alike(l.who, s, t)).every((t) => !knows(other(l.who), t, left));
}
/** Places still possible after each line. The first entry is the start. */
export function converse(start: readonly Spot[], talk: readonly Line[]): Spot[][] {
  const out: Spot[][] = [[...start]];
  for (const l of talk) {
    const left = out[out.length - 1];
    out.push(left.filter((s) => couldSay(l, s, left)));
  }
  return out;
}
