import { LIFE, next, type LifeRule } from './rules';

/** The bits of a number moved apart to every second place. */
const SPREAD = Uint32Array.from({ length: 65536 }, (_, v) => {
  let out = 0;
  for (let k = 0; k < 16; k++) out |= ((v >> k) & 1) << (2 * k);
  return out >>> 0;
});

/** Cells a parent has to turn into: 1 live, 0 dead, null for "either will do". */
export type Target = readonly (readonly (0 | 1 | null)[])[];

/** The widest board the search takes on, counted along its shorter side. Each further cell makes the search four times as long. */
export const WIDEST = 10;

export type Search = { found: number[][] } | { orphan: true; row: number };

/**
 * Looks for a parent of a pattern: a board, one cell larger all round, that the rule turns into it. The search goes cell by
 * cell and keeps, as one bit each, all fillings of the last two rows of the parent that can still work. If none are left there is no
 * parent, whatever lies outside: the pattern is an orphan, and no position that contains it ever has a past.
 */
export function findParent(target: Target, rule: LifeRule = LIFE): Search {
  const [h, w] = [target.length, target[0].length];
  if (w > h) {
    const out = findParent(target[0].map((_, x) => target.map((r) => r[x])), rule);
    return 'found' in out ? { found: out.found[0].map((_, x) => out.found.map((r) => r[x])) } : out;
  }
  if (w > WIDEST) throw new Error(`The shorter side can be at most ${WIDEST} cells`);
  if (w < 4) {
    // The bit tricks below want at least four columns; extra ones that may turn into anything change nothing.
    const out = findParent(target.map((r) => [...r, ...Array<null>(4 - w).fill(null)]).concat(h < 4 ? Array.from({ length: 4 - h }, () => Array<null>(4).fill(null)) : []), rule);
    return 'found' in out ? { found: out.found.slice(0, h + 2).map((r) => r.slice(0, w + 2)) } : out;
  }
  const W = w + 2;
  const ok = Array.from({ length: 512 }, (_, s) => {
    let n = 0;
    for (let k = 0; k < 9; k++) if (k !== 4) n += (s >> k) & 1;
    return next(rule, (s >> 4) & 1, n);
  });
  /*
   * Lay the parent down cell by cell in reading order. A state is the last cells laid down, the newest in bit 0. Between rows
   * two full rows are kept, 2W cells. Within a row two more are needed, so that all nine neighbours of a cell are at hand.
   */
  const between = 2 ** (2 * W - 5);
  const within = between * 4;
  // For the three rows of a neighbourhood: which of the 32 states in a word survive when the new cell is 0 or 1.
  const mask = (upper: number, middle: number, cell: number, wanted: number) => {
    let m = 0;
    for (let k = 0; k < 32; k++) if (ok[(upper << 6) | (middle << 3) | ((k & 3) << 1) | cell] === wanted) m |= 1 << k;
    return m;
  };
  const masks = [0, 1].map((wanted) => Int32Array.from({ length: 128 }, (_, i) => mask(i >> 4, (i >> 1) & 7, i & 1, wanted)));
  let now = new Uint32Array(between).fill(0xffffffff);
  const kept: Uint32Array[] = [now];
  let wide = new Uint32Array(within);
  let grown = new Uint32Array(within);
  for (let y = 0; y < h; y++) {
    wide.fill(0);
    wide.set(now);
    let words = between;
    for (let x = 0; x < W; x++) {
      const wanted = x < 2 ? null : target[y][x - 2];
      grown.fill(0);
      const keep = wanted === null ? null : masks[wanted];
      for (let i = 0; i < words; i++) {
        const v = wide[i];
        if (!v) continue;
        let [v0, v1] = [v, v];
        if (keep) {
          const at = ((i >>> (2 * W - 6)) << 4) | (((i >>> (W - 6)) & 7) << 1);
          v0 = v & keep[at];
          v1 = v & keep[at | 1];
        }
        const to = (2 * i) & (within - 1);
        grown[to] |= SPREAD[v0 & 0xffff] | (SPREAD[v1 & 0xffff] << 1);
        grown[to + 1] |= SPREAD[v0 >>> 16] | (SPREAD[v1 >>> 16] << 1);
      }
      [wide, grown] = [grown, wide];
      words = Math.min(within, words * 2);
    }
    // Only the last two rows matter from here on.
    now = new Uint32Array(between);
    for (let i = 0; i < within; i++) now[i & (between - 1)] |= wide[i];
    if (now.every((v) => !v)) return { orphan: true, row: y + 1 };
    kept.push(now);
  }
  // Walk back up: from a state that survived, look for one a row earlier that leads to it.
  const has = (set: Uint32Array, s: number) => (set[s >>> 5] >>> (s & 31)) & 1;
  let state = 0;
  while (!has(now, state)) state++;
  const rowMask = 2 ** W - 1;
  const rows = [state & rowMask, Math.floor(state / 2 ** W)];
  for (let y = h - 1; y >= 0; y--) {
    const [low, mid] = [state & rowMask, Math.floor(state / 2 ** W)];
    let found = -1;
    for (let top = 0; top <= rowMask && found < 0; top++) {
      const before = top * 2 ** W + mid;
      if (!has(kept[y], before)) continue;
      let fits = true;
      for (let x = 0; x < w && fits; x++) {
        const at = W - 3 - x;
        const nine = ((low >> at) & 7) | (((mid >> at) & 7) << 3) | (((top >> at) & 7) << 6);
        const want = target[y][x];
        if (want !== null && ok[nine] !== want) fits = false;
      }
      if (fits) found = before;
    }
    if (found < 0) throw new Error('The search lost its way');
    state = found;
    rows.push(Math.floor(found / 2 ** W));
  }
  return { found: rows.reverse().map((r) => Array.from({ length: W }, (_, x) => (r >> (W - 1 - x)) & 1)) };
}
/** Runs a board, dead outside, one generation, and returns the inside: for checking a parent. */
export function childOf(parent: readonly (readonly number[])[], rule: LifeRule = LIFE): number[][] {
  return parent.slice(1, -1).map((row, j) =>
    row.slice(1, -1).map((_, i) => {
      let n = 0;
      for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) if (dx !== 1 || dy !== 1) n += parent[j + dy][i + dx];
      return next(rule, parent[j + 1][i + 1], n);
    }),
  );
}

/** Patterns without a parent found by Steven Eker, listed by Achim Flammenkamp: # live, . dead, a blank where either will do. */
export const ORPHANS = {
  /** April 2016. */
  twelve: ['#..##.#..###', '.##..##.#.#.', '#.#.#..#.#.#', '.####..##..#', '#...###.####', '##.#.#..#.##', '#.#..###.#.#', '.####.#.####'],
  /** 2015. */
  eleven: ['#.########.', '###.#.#..##', '#.####.#.#.', '.###..#.###', '#.###.###.#', '###..###.#.', '#..#.#.#..#', '.#.####.###', '#.####.#.##'],
  /** January 2017: 88 cells that matter. */
  fewest: ['  ##.###.# ', ' #..#.#.#. ', '#.###..### ', '.#.#.#..#.#', '.###..##..#', '##...##..# ', '#.#.#.###. ', '#..#.#..#. ', ' ###..#### '],
} as const;
export const targetOf = (rows: readonly string[]): (0 | 1 | null)[][] => rows.map((r) => [...r].map((c) => (c === ' ' ? null : c === '#' ? 1 : 0)));
