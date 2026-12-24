/** Rules that people will try to bend: paying for a shared project, settling who keeps an heirloom, and cutting a cake. */

export type ProjectRule = 'say' | 'equal' | 'pivot';

/**
 * Should a group build something? Everybody reports what it is worth to them.
 *  - say: build if the reports cover the cost, and share the cost in proportion to them.
 *  - equal: build if the reports cover the cost, and share it equally.
 *  - pivot: as `equal`, but anyone whose report changes the decision also pays the loss this causes the others (Clarke, 1971).
 */
export function project(rule: ProjectRule, reports: readonly number[], cost: number): { build: boolean; pays: number[]; tax: number[] } {
  const n = reports.length;
  const sum = reports.reduce((s, v) => s + v, 0);
  const build = sum >= cost && sum > 0;
  const none = reports.map(() => 0);
  if (rule === 'say') return { build, pays: build ? reports.map((v) => (cost * v) / sum) : none, tax: none };
  const share = cost / n;
  const tax = rule === 'equal' ? none : reports.map((v) => {
    const others = sum - v - (n - 1) * share;
    const withoutThem = others >= 0;
    return withoutThem === build ? 0 : Math.abs(others);
  });
  return { build, pays: reports.map((_, i) => (build ? share : 0) + tax[i]), tax };
}

export function projectGain(rule: ProjectRule, value: number, report: number, others: readonly number[], cost: number): number {
  const { build, pays } = project(rule, [report, ...others], cost);
  return (build ? value : 0) - pays[0];
}

/**
 * Two heirs, one piano. Each writes down a price; the higher keeps the piano and pays the other half of their
 * own price. When values are spread evenly from 0 to 1, writing two thirds of the truth is an equilibrium.
 */
export const HEIR_SHADE = 2 / 3;

/** Expected gain for someone who values the piano at v and writes `price`, against an heir who writes `shade` times their value. */
export function heirGain(v: number, price: number, shade = HEIR_SHADE): number {
  const x = Math.min(1, Math.max(0, price / shade));
  // Win against values below x; otherwise receive half the other price, whose average above x is shade × (1 + x)/2.
  return x * (v - price / 2) + (1 - x) * ((shade * (1 + x)) / 4);
}

/** The same rule with the bending built in: you report a value and the rule writes two thirds of it for you. */
export const machineGain = (v: number, report: number): number => heirGain(v, HEIR_SHADE * report);

/** How much someone likes each slice of a cake from 0 to 1, cut into equal strips. Adds up to 1. */
export type Taste = readonly number[];

export const normalise = (raw: readonly number[]): number[] => {
  const s = raw.reduce((a, b) => a + b, 0);
  return raw.map((v) => (s > 0 ? v / s : 1 / raw.length));
};

export type Piece = readonly (readonly [number, number])[];

export function worthOf(t: Taste, piece: Piece): number {
  const n = t.length;
  let sum = 0;
  for (const [a, b] of piece) for (let i = Math.max(0, Math.floor(a * n)); i < n && i / n < b; i++) sum += t[i] * Math.max(0, Math.min(b, (i + 1) / n) - Math.max(a, i / n)) * n;
  return sum;
}

/** The first point where the piece, read from its beginning, is worth this much; and the piece split there. */
export function split(t: Taste, piece: Piece, worth: number): [Piece, Piece] {
  let left = worth;
  const first: [number, number][] = [];
  const rest: [number, number][] = [];
  let done = worth <= 0;
  for (const [a, b] of piece) {
    if (done) { rest.push([a, b]); continue; }
    const w = worthOf(t, [[a, b]]);
    if (w < left - 1e-12) { first.push([a, b]); left -= w; continue; }
    let lo = a;
    let hi = b;
    for (let k = 0; k < 50; k++) { const mid = (lo + hi) / 2; if (worthOf(t, [[a, mid]]) < left) lo = mid; else hi = mid; }
    if (hi > a) first.push([a, hi]);
    if (b > hi) rest.push([hi, b]);
    done = true;
  }
  return [first, rest];
}

const WHOLE: Piece = [[0, 1]];

/** The first person cuts at `at`; the second takes the side they like better. Returns who has what. */
export function cutAndChoose(chooser: Taste, at: number): [Piece, Piece] {
  const sides: [Piece, Piece] = [[[0, at]], [[at, 1]]];
  return worthOf(chooser, sides[0]) > worthOf(chooser, sides[1]) ? [sides[1], sides[0]] : sides;
}

/** Where a cutter who knows nothing of the other cuts: into halves of equal worth to themselves. */
export const halfway = (t: Taste): number => { const [a] = split(t, WHOLE, 0.5); return a.length ? a[a.length - 1][1] : 0; };

/** Three people, a fair share each (Dubins and Spanier, 1961): a knife moves along and whoever first thinks the piece worth a third shouts. */
export function movingKnife(tastes: readonly Taste[]): Piece[] {
  const shares: Piece[] = tastes.map(() => []);
  let left = tastes.map((_, i) => i);
  let from = 0;
  while (left.length > 1) {
    const marks = left.map((i) => { const [a] = split(tastes[i], [[from, 1]], 1 / tastes.length); return a.length ? a[a.length - 1][1] : from; });
    const at = Math.min(...marks);
    const who = left[marks.indexOf(at)];
    shares[who] = [[from, at]];
    from = at;
    left = left.filter((i) => i !== who);
  }
  shares[left[0]] = [[from, 1]];
  return shares;
}

/** Three people, nobody envious: Selfridge and Conway, about 1960. The first cuts, the second trims, and the trimmings are divided separately. */
export function selfridgeConway(tastes: readonly Taste[]): { shares: Piece[]; trimmed: Piece } {
  const [A, B, C] = tastes;
  const [p1, r1] = split(A, WHOLE, 1 / 3);
  const [p2, p3] = split(A, r1, 1 / 3);
  const pieces = [p1, p2, p3];
  const byB = [0, 1, 2].sort((x, y) => worthOf(B, pieces[y]) - worthOf(B, pieces[x]));
  const excess = worthOf(B, pieces[byB[0]]) - worthOf(B, pieces[byB[1]]);
  let trimmed: Piece = [];
  if (excess > 1e-9) [trimmed, pieces[byB[0]]] = split(B, pieces[byB[0]], excess);
  const favourite = (t: Taste, from: readonly number[]) => from.reduce((x, y) => (worthOf(t, pieces[y]) > worthOf(t, pieces[x]) + 1e-12 ? y : x));
  const c = favourite(C, [0, 1, 2]);
  const rest = [0, 1, 2].filter((k) => k !== c);
  const b = rest.includes(byB[0]) ? byB[0] : favourite(B, rest);
  const a = rest.find((k) => k !== b)!;
  const shares: Piece[] = [pieces[a], pieces[b], pieces[c]];
  if (trimmed.length === 0) return { shares, trimmed };
  // Whoever did not take the trimmed piece cuts the trimmings into three; the one who took it picks first, then the first cutter.
  const cutter = c === byB[0] ? 1 : 2;
  const taker = 3 - cutter;
  const t = tastes[cutter];
  const third = worthOf(t, trimmed) / 3;
  const [q1, s1] = split(t, trimmed, third);
  const [q2, q3] = split(t, s1, third);
  let bits: Piece[] = [q1, q2, q3];
  for (const who of [taker, 0, cutter]) {
    const pick = bits.reduce((x, y) => (worthOf(tastes[who], y) > worthOf(tastes[who], x) + 1e-12 ? y : x));
    shares[who] = [...shares[who], ...pick];
    bits = bits.filter((p) => p !== pick);
  }
  return { shares, trimmed };
}
