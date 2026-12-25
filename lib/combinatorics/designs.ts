import type { Rng } from './random';
import { shuffled } from './random';

/** Finite fields small enough to tabulate, then planes, difference sets and triple systems. */

export interface Field {
  q: number;
  add: number[][];
  mul: number[][];
}

/** Coefficients of the polynomial that gives each field its rule, lowest power first, without the leading 1. */
const RULES: Record<number, { p: number; low: number[] }> = {
  2: { p: 2, low: [0] }, 3: { p: 3, low: [0] }, 5: { p: 5, low: [0] }, 7: { p: 7, low: [0] },
  4: { p: 2, low: [1, 1] }, 8: { p: 2, low: [1, 1, 0] }, 9: { p: 3, low: [1, 0] },
};
export const ORDERS = [2, 3, 4, 5, 7, 8, 9] as const;

export function field(q: number): Field {
  const { p, low } = RULES[q];
  const k = low.length;
  const read = (n: number) => Array.from({ length: k }, (_, i) => Math.floor(n / p ** i) % p);
  const write = (c: readonly number[]) => c.reduce((s, v, i) => s + v * p ** i, 0);
  const times = (a: number[], b: number[]) => {
    const c = new Array<number>(2 * k - 1).fill(0);
    a.forEach((x, i) => b.forEach((y, j) => (c[i + j] = (c[i + j] + x * y) % p)));
    for (let d = 2 * k - 2; d >= k; d--) low.forEach((v, i) => (c[d - k + i] = (c[d - k + i] + (p - v) * c[d]) % p));
    return c.slice(0, k);
  };
  const all = Array.from({ length: q }, (_, i) => read(i));
  return { q, add: all.map((a) => all.map((b) => write(a.map((v, i) => (v + b[i]) % p)))), mul: all.map((a) => all.map((b) => write(k === 1 ? [(a[0] * b[0]) % p] : times(a, b)))) };
}

export interface Plane {
  order: number;
  points: [number, number, number][];
  /** The points on each line. */
  lines: number[][];
}

/** The projective plane over a field: q² + q + 1 points, as many lines, q + 1 points on each. */
export function projectivePlane(q: number): Plane {
  const { add, mul } = field(q);
  const points: [number, number, number][] = [];
  // One triple from each direction: the first non-zero entry is 1.
  for (let a = 0; a < q; a++) for (let b = 0; b < q; b++) points.push([1, a, b]);
  for (let b = 0; b < q; b++) points.push([0, 1, b]);
  points.push([0, 0, 1]);
  const lines = points.map((l) => points.flatMap((x, i) => (add[add[mul[l[0]][x[0]]][mul[l[1]][x[1]]]][mul[l[2]][x[2]]] === 0 ? [i] : [])));
  return { order: q, points, lines };
}

/* Blocks chosen by hand. */

export interface DesignCheck {
  /** covered[a][b] is how many blocks hold both points. */
  covered: number[][];
  missing: number;
  repeated: number;
  /** Pairs of blocks that share no point, or more than one. */
  badMeetings: number;
}
export function checkBlocks(points: number, blocks: readonly (readonly number[])[]): DesignCheck {
  const covered = Array.from({ length: points }, () => new Array<number>(points).fill(0));
  for (const b of blocks) for (const x of b) for (const y of b) if (x !== y) covered[x][y]++;
  let [missing, repeated, badMeetings] = [0, 0, 0];
  for (let a = 0; a < points; a++) for (let b = a + 1; b < points; b++) {
    if (!covered[a][b]) missing++;
    if (covered[a][b] > 1) repeated++;
  }
  blocks.forEach((a, i) => blocks.forEach((b, j) => i < j && a.filter((v) => b.includes(v)).length !== 1 && badMeetings++));
  return { covered, missing, repeated, badMeetings };
}

/** Whether triples can be added to these until every pair of points is covered exactly once; returns the added triples. */
export function completeTriples(points: number, blocks: readonly (readonly number[])[]): number[][] | null {
  const used = Array.from({ length: points }, () => new Array<boolean>(points).fill(false));
  for (const b of blocks) for (const x of b) for (const y of b) {
    if (x === y) continue;
    if (x < y && used[x][y]) return null;
    used[x][y] = used[y][x] = true;
  }
  const out: number[][] = [];
  const go = (): boolean => {
    for (let a = 0; a < points; a++) for (let b = a + 1; b < points; b++) {
      if (used[a][b]) continue;
      for (let c = b + 1; c < points; c++) {
        if (used[a][c] || used[b][c]) continue;
        for (const [x, y] of [[a, b], [a, c], [b, c]]) used[x][y] = used[y][x] = true;
        out.push([a, b, c]);
        if (go()) return true;
        out.pop();
        for (const [x, y] of [[a, b], [a, c], [b, c]]) used[x][y] = used[y][x] = false;
      }
      return false;
    }
    return true;
  };
  return go() ? out : null;
}

/* Marks on a clock. */

/** counts[d] is how many ordered pairs of marks are d hours apart, going forwards. */
export function differences(hours: number, marks: readonly number[]): number[] {
  const counts = new Array<number>(hours).fill(0);
  for (const a of marks) for (const b of marks) if (a !== b) counts[(((a - b) % hours) + hours) % hours]++;
  return counts;
}
export const isDifferenceSet = (hours: number, marks: readonly number[]): boolean => {
  const c = differences(hours, marks).slice(1);
  return c.length > 0 && c[0] > 0 && c.every((v) => v === c[0]);
};
/** Clocks on which every difference can appear exactly once, with a set of marks that does it (Singer, 1938). */
export const PERFECT_CLOCKS: Record<number, number[]> = {
  7: [0, 1, 3],
  13: [0, 1, 3, 9],
  21: [0, 1, 4, 14, 16],
  31: [0, 1, 3, 8, 12, 18],
  57: [0, 1, 3, 13, 32, 36, 43, 52],
};
/** Marks that finish a set so that every difference appears once, or null. */
export function completeMarks(hours: number, size: number, start: readonly number[]): number[] | null {
  const used = new Uint8Array(hours);
  const marks: number[] = [];
  const add = (m: number): boolean => {
    const fresh: number[] = [];
    for (const v of marks) for (const d of [(m - v + hours) % hours, (v - m + hours) % hours]) {
      if (used[d] || fresh.includes(d)) return false;
      fresh.push(d);
    }
    fresh.forEach((d) => (used[d] = 1));
    marks.push(m);
    return true;
  };
  const remove = () => {
    const m = marks.pop()!;
    for (const v of marks) for (const d of [(m - v + hours) % hours, (v - m + hours) % hours]) used[d] = 0;
  };
  for (const m of start) if (!add(m)) return null;
  const go = (from: number): boolean => {
    if (marks.length === size) return true;
    for (let m = from; m < hours; m++) {
      if (marks.includes(m) || !add(m)) continue;
      if (go(m + 1)) return true;
      remove();
    }
    return false;
  };
  return go(0) ? marks : null;
}

/* Kirkman's schoolgirls. */

/** For each pair, how often two of the fifteen walk in the same row over the week. */
export function walkingPairs(week: readonly (readonly number[])[]): { counts: number[][]; repeats: number; never: number } {
  const counts = Array.from({ length: 15 }, () => new Array<number>(15).fill(0));
  for (const day of week) for (let r = 0; r < 15; r += 3) for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) {
    counts[day[r + a]][day[r + b]]++;
    counts[day[r + b]][day[r + a]]++;
  }
  let [repeats, never] = [0, 0];
  for (let a = 0; a < 15; a++) for (let b = a + 1; b < 15; b++) {
    if (!counts[a][b]) never++;
    if (counts[a][b] > 1) repeats++;
  }
  return { counts, repeats, never };
}

/**
 * One of the week's arrangements: the 35 lines of the space with 15 points over {0, 1}, sorted into
 * seven days that use each point once. Found by search; the names are then shuffled.
 */
export function kirkmanWeek(rng: Rng): number[][] {
  const lines: number[][] = [];
  for (let a = 1; a < 16; a++) for (let b = a + 1; b < 16; b++) if ((a ^ b) > b) lines.push([a - 1, b - 1, (a ^ b) - 1]);
  const days: number[][] = [];
  const used = new Set<number>();
  const spreads: number[][] = [];
  const find = (picked: number[], covered: number) => {
    if (picked.length === 5) {
      spreads.push([...picked]);
      return;
    }
    let first = 0;
    while (covered & (1 << first)) first++;
    lines.forEach((l, i) => {
      if (l[0] !== first || l.some((v) => covered & (1 << v))) return;
      picked.push(i);
      find(picked, covered | (1 << l[0]) | (1 << l[1]) | (1 << l[2]));
      picked.pop();
    });
  };
  find([], 0);
  const pack = (): boolean => {
    if (days.length === 7) return true;
    let line = 0;
    while (used.has(line)) line++;
    for (const s of spreads) {
      if (!s.includes(line) || s.some((i) => used.has(i))) continue;
      s.forEach((i) => used.add(i));
      days.push(s);
      if (pack()) return true;
      days.pop();
      s.forEach((i) => used.delete(i));
    }
    return false;
  };
  pack();
  const name = shuffled(15, rng);
  return days.map((d) => d.flatMap((i) => lines[i].map((v) => name[v])));
}
