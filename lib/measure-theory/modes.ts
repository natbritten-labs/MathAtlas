/** Ways for a sequence of functions to approach 0, the sequences that tell them apart, and what implies what. */

export const MODES = ['uniform', 'almostUniform', 'everywhere', 'measure', 'mean', 'square'] as const;
export type Mode = (typeof MODES)[number];
export const MODE_NAMES: Record<Mode, string> = {
  uniform: 'uniformly',
  almostUniform: 'almost uniformly',
  everywhere: 'almost everywhere',
  measure: 'in measure',
  mean: 'in L^1',
  square: 'in L^2',
};
/** A block: height on [from, from + width). All but two of the sequences are single blocks. */
export interface Block {
  from: number;
  width: number;
  height: number;
}
export interface Sequence {
  id: string;
  name: string;
  /** Whether it lives on [0, 1] or on the whole half-line. */
  finite: boolean;
  /** Whether one integrable function lies above every member. */
  dominated: boolean;
  tends: readonly Mode[];
  block?(n: number): Block;
  value(n: number, x: number): number;
  /** Largest value, integral, square root of the integral of the square. */
  sup(n: number): number;
  mean(n: number): number;
  square(n: number): number;
  /** Length of the set where the value exceeds e. */
  above(n: number, e: number): number;
  /** Why it does what it does, in a sentence. */
  note: string;
}

const block = (o: Pick<Sequence, 'id' | 'name' | 'finite' | 'dominated' | 'tends' | 'note'> & { block(n: number): Block }): Sequence => ({
  ...o,
  value: (n, x) => {
    const b = o.block(n);
    return x >= b.from && x < b.from + b.width ? b.height : 0;
  },
  sup: (n) => o.block(n).height,
  mean: (n) => o.block(n).height * o.block(n).width,
  square: (n) => o.block(n).height * Math.sqrt(o.block(n).width),
  above: (n, e) => (o.block(n).height > e ? o.block(n).width : 0),
});

/** The nth interval of the typewriter: 1; ½, ½; four quarters; and so on. */
export function typewriter(n: number): { row: number; col: number; from: number; width: number } {
  const row = Math.floor(Math.log2(n));
  const col = n - 2 ** row;
  return { row, col, from: col / 2 ** row, width: 2 ** -row };
}

const ALL: readonly Mode[] = MODES;
export const SEQUENCES: readonly Sequence[] = [
  block({ id: 'slide', name: 'Sliding block', finite: false, dominated: false, tends: ['everywhere'], block: (n) => ({ from: n, width: 1, height: 1 }), note: 'Every fixed point is passed once and then left at 0 for good, yet the block never gets smaller.' }),
  block({ id: 'typewriter', name: 'Typewriter', finite: true, dominated: true, tends: ['measure', 'mean', 'square'], block: (n) => ({ ...typewriter(n), height: 1 }), note: 'The block narrows, but every point is hit again on every line, so no point ever settles.' }),
  block({ id: 'spike', name: 'Growing spike', finite: true, dominated: false, tends: ['almostUniform', 'everywhere', 'measure'], block: (n) => ({ from: 0, width: 1 / n, height: n }), note: 'Its area is 1 at every step. The area escapes upwards, over a point that is gone in the limit.' }),
  block({ id: 'pancake', name: 'Pancake', finite: false, dominated: false, tends: ['uniform', 'almostUniform', 'everywhere', 'measure', 'square'], block: (n) => ({ from: 0, width: n, height: 1 / n }), note: 'It sinks everywhere at once and keeps its area of 1 by spreading out.' }),
  {
    id: 'powers', name: 'Powers of x', finite: true, dominated: true, tends: ['almostUniform', 'everywhere', 'measure', 'mean', 'square'],
    value: (n, x) => (x >= 0 && x < 1 ? x ** n : 0), sup: () => 1, mean: (n) => 1 / (n + 1), square: (n) => 1 / Math.sqrt(2 * n + 1),
    above: (n, e) => (e >= 1 ? 0 : 1 - e ** (1 / n)),
    note: 'It fails to be uniform only near 1. Cut off any sliver there and the rest goes down together.',
  },
  block({ id: 'needle', name: 'Thin needle', finite: true, dominated: true, tends: ['almostUniform', 'everywhere', 'measure', 'mean'], block: (n) => ({ from: 0, width: 1 / n, height: n ** (2 / 3) }), note: 'Its area shrinks, but squaring the height makes the total grow.' }),
  block({ id: 'hammer', name: 'Heavy typewriter', finite: true, dominated: false, tends: ['measure'], block: (n) => { const t = typewriter(n); return { from: t.from, width: t.width, height: 2 ** t.row }; }, note: 'A typewriter whose strokes get harder as they get thinner. Only convergence in measure survives.' }),
  block({ id: 'train', name: 'Shrinking train', finite: false, dominated: false, tends: ['everywhere', 'measure', 'mean', 'square'], block: (n) => ({ from: n, width: 1 / n, height: 1 }), note: 'The blocks shrink, but their widths 1, 1/2, 1/3, … add up to infinity, so no small set holds them all.' }),
  block({ id: 'wide', name: 'Wide pancake', finite: false, dominated: false, tends: ['uniform', 'almostUniform', 'everywhere', 'measure'], block: (n) => ({ from: 0, width: n, height: 1 / Math.sqrt(n) }), note: 'It sinks so slowly that even the total of its squares stays at 1.' }),
  {
    id: 'fade', name: 'Fading slope', finite: true, dominated: true, tends: ALL,
    value: (n, x) => (x >= 0 && x <= 1 ? x / n : 0), sup: (n) => 1 / n, mean: (n) => 1 / (2 * n), square: (n) => 1 / (n * Math.sqrt(3)),
    above: (n, e) => Math.max(0, 1 - n * Math.max(0, e)),
    note: 'Nothing goes wrong here. It converges in every way there is.',
  },
];

export type Setting = 'any' | 'finite' | 'dominated';
const ARROWS: Record<Setting, readonly (readonly [Mode, Mode, string])[]> = {
  any: [
    ['uniform', 'almostUniform', 'Take away nothing at all.'],
    ['almostUniform', 'everywhere', 'The points left out lie in sets as small as you like, so they have length 0.'],
    ['almostUniform', 'measure', 'Off a small set the values are soon all below any height you name.'],
    ['mean', 'measure', 'Markov’s inequality: the set where f exceeds e has length at most the integral of f divided by e.'],
    ['square', 'measure', 'Chebyshev’s inequality: the same with squares.'],
  ],
  finite: [
    ['everywhere', 'almostUniform', 'Egorov’s theorem.'],
    ['uniform', 'square', 'The integral of the square is at most the total length times the largest value squared.'],
    ['square', 'mean', 'The Cauchy–Schwarz inequality.'],
  ],
  dominated: [
    ['everywhere', 'almostUniform', 'Egorov’s theorem, which also holds under an integrable ceiling.'],
    ['everywhere', 'mean', 'The dominated convergence theorem.'],
    ['measure', 'mean', 'Dominated convergence again: it needs only convergence in measure.'],
    ['uniform', 'square', 'The square is at most the largest value times the ceiling.'],
  ],
};
/** The arrows that hold in a setting, each with its reason. */
export const arrows = (s: Setting) => (s === 'any' ? ARROWS.any : [...ARROWS.any, ...ARROWS[s]]);

/** A chain of arrows from one mode to another, or null when there is none. */
export function chain(s: Setting, from: Mode, to: Mode): Mode[] | null {
  const queue: Mode[][] = [[from]];
  const seen = new Set<Mode>([from]);
  for (let path = queue.shift(); path; path = queue.shift()) {
    const end = path[path.length - 1];
    if (end === to) return path;
    for (const [a, b] of arrows(s)) if (a === end && !seen.has(b)) {
      seen.add(b);
      queue.push([...path, b]);
    }
  }
  return null;
}
export const allowed = (q: Sequence, s: Setting) => s === 'any' || (s === 'finite' ? q.finite : q.dominated);
export const counterexample = (s: Setting, from: Mode, to: Mode) => SEQUENCES.find((q) => allowed(q, s) && q.tends.includes(from) && !q.tends.includes(to)) ?? null;
