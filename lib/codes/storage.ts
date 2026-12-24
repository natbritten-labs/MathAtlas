import { GF256 } from './gf';
import type { Rng } from './random';

/**
 * Erasure codes for storage. Every scheme is a list of rows over GF(256): disk i stores the combination
 * rows[i] of the data blocks. Losing disks deletes rows; the data survives exactly when the rows that are
 * left still have full rank.
 */
export interface StorageScheme {
  id: string;
  name: string;
  /** Data blocks. */
  k: number;
  /** One row of k coefficients for each disk, data disks first. */
  rows: number[][];
  /** For each disk, the group of disks that can rebuild it alone most cheaply, if smaller than k. */
  groups: number[][];
  note: string;
}

const f = GF256;

/** Reduce a set of rows and report the rank. Rows may carry a payload on the right. */
function eliminate(rows: number[][], k: number): number {
  let r = 0;
  for (let c = 0; c < k && r < rows.length; c++) {
    const p = rows.findIndex((row, i) => i >= r && row[c] !== 0);
    if (p < 0) continue;
    [rows[r], rows[p]] = [rows[p], rows[r]];
    const inv = f.inv(rows[r][c]);
    rows[r] = rows[r].map((v) => f.mul(v, inv));
    for (let i = 0; i < rows.length; i++) {
      if (i === r || rows[i][c] === 0) continue;
      const m = rows[i][c];
      rows[i] = rows[i].map((v, j) => v ^ f.mul(m, rows[r][j]));
    }
    r++;
  }
  return r;
}

export const recoverable = (scheme: StorageScheme, lost: ReadonlySet<number>): boolean =>
  eliminate(scheme.rows.filter((_, i) => !lost.has(i)).map((r) => [...r]), scheme.k) === scheme.k;

/** What each disk holds: one byte per disk for each byte position. */
export const store = (scheme: StorageScheme, data: readonly number[]): number[] =>
  scheme.rows.map((row) => row.reduce((s, c, j) => s ^ f.mul(c, data[j]), 0));

/** Recover the data bytes from the surviving disks, or null when they are not enough. */
export function rebuild(scheme: StorageScheme, disks: readonly number[], lost: ReadonlySet<number>): number[] | null {
  const rows = scheme.rows.flatMap((r, i) => (lost.has(i) ? [] : [[...r, disks[i]]]));
  if (eliminate(rows, scheme.k) < scheme.k) return null;
  return rows.slice(0, scheme.k).map((r) => r[scheme.k]);
}

const unit = (k: number, i: number) => Array.from({ length: k }, (_, j) => (i === j ? 1 : 0));

/** Reed–Solomon in Cauchy form: any k of the k + m disks are enough. */
export function reedSolomonStorage(k: number, m: number): StorageScheme {
  const parity = Array.from({ length: m }, (_, i) => Array.from({ length: k }, (_, j) => f.inv((k + i) ^ j)));
  return { id: `rs-${k}-${m}`, name: `Reed–Solomon ${k} + ${m}`, k, rows: [...Array.from({ length: k }, (_, i) => unit(k, i)), ...parity], groups: Array.from({ length: k + m }, () => []), note: `any ${k} of the ${k + m} disks give everything back` };
}

export function copies(k: number, times: number): StorageScheme {
  const rows = Array.from({ length: k * times }, (_, i) => unit(k, i % k));
  return { id: `copy-${times}`, name: `${times} copies`, k, rows, groups: rows.map((_, i) => Array.from({ length: times }, (_, t) => (i % k) + t * k).filter((d) => d !== i)), note: 'each block survives while one of its copies does' };
}

/** RAID 5 and 6: one parity disk, or a second whose coefficients are the powers of x. */
export function raid(k: number, level: 5 | 6): StorageScheme {
  const rows = [...Array.from({ length: k }, (_, i) => unit(k, i)), new Array<number>(k).fill(1)];
  if (level === 6) rows.push(Array.from({ length: k }, (_, j) => f.pow(j)));
  return { id: `raid-${level}`, name: `RAID ${level}`, k, rows, groups: rows.map(() => []), note: level === 5 ? 'one disk of plain parity' : 'plain parity and a second, weighted one' };
}

/**
 * Local reconstruction codes, in the layout Microsoft published for Azure (Huang and others, USENIX ATC
 * 2012): data in two groups, a plain parity for each group, and two global parities. The coefficients follow
 * the paper: α_j in one group and β_j in the other, squared for the second global parity.
 */
export function localCode(k: 6 | 12): StorageScheme {
  const half = k / 2;
  // Each group's α_i + α_j never equals a β_s + β_t, and the sets are disjoint: low bits for one, high for the other.
  const alpha = Array.from({ length: half }, (_, i) => i + 1);
  const beta = alpha.map((a) => a << 4);
  const coef = [...alpha, ...beta];
  const rows = [
    ...Array.from({ length: k }, (_, i) => unit(k, i)),
    coef.map((_, j) => (j < half ? 1 : 0)),
    coef.map((_, j) => (j < half ? 0 : 1)),
    coef,
    coef.map((c) => f.mul(c, c)),
  ];
  const groupA = [...Array.from({ length: half }, (_, i) => i), k];
  const groupB = [...Array.from({ length: half }, (_, i) => half + i), k + 1];
  return {
    id: `lrc-${k}`, name: `Local groups ${k} + 2 + 2`, k, rows,
    groups: rows.map((_, d) => (groupA.includes(d) ? groupA : groupB.includes(d) ? groupB : []).filter((x) => x !== d)),
    note: 'two groups with a parity each, and two parities over everything',
  };
}

/** Disks that must be read to rebuild one lost disk when all the others are healthy. */
export const readsToRepair = (scheme: StorageScheme, disk: number): number => {
  const g = scheme.groups[disk];
  if (g.length === 0) return scheme.k;
  return scheme.id.startsWith('copy') ? 1 : g.length;
};

/** Of all ways to lose `count` disks at once, how many leave the data recoverable. Exhaustive. */
export function survivalCount(scheme: StorageScheme, count: number): { survived: number; total: number } {
  const n = scheme.rows.length;
  let survived = 0;
  let total = 0;
  const lost = new Set<number>();
  const go = (from: number) => {
    if (lost.size === count) {
      total++;
      if (recoverable(scheme, lost)) survived++;
      return;
    }
    for (let i = from; i < n; i++) {
      lost.add(i);
      go(i + 1);
      lost.delete(i);
    }
  };
  go(0);
  return { survived, total };
}

/* Fountain codes (Luby's LT codes). */

/** Luby's robust soliton distribution over degrees 1 … k: index d holds the chance of degree d. */
export function robustSoliton(k: number, c = 0.1, delta = 0.5): number[] {
  const R = c * Math.log(k / delta) * Math.sqrt(k);
  const spike = Math.max(1, Math.min(k, Math.round(k / R)));
  const p = Array.from({ length: k + 1 }, (_, d) => {
    if (d === 0) return 0;
    const ideal = d === 1 ? 1 / k : 1 / (d * (d - 1));
    const extra = d < spike ? R / (d * k) : d === spike ? (R * Math.log(Math.max(R / delta, 1))) / k : 0;
    return ideal + extra;
  });
  const total = p.reduce((a, b) => a + b, 0);
  return p.map((v) => v / total);
}

export interface Drop {
  /** Blocks XORed into this drop. */
  blocks: number[];
}

export function makeDrop(k: number, degrees: readonly number[], rng: Rng): Drop {
  let u = rng();
  let d = 1;
  while (d < k && u > degrees[d]) u -= degrees[d++];
  const blocks = new Set<number>();
  while (blocks.size < d) blocks.add(Math.floor(rng() * k));
  return { blocks: [...blocks].sort((a, b) => a - b) };
}

/** Peel: any drop with one unknown block reveals it, which may open others. Returns the known blocks in the order found. */
export function peel(k: number, drops: readonly Drop[]): number[] {
  const left = drops.map((d) => new Set(d.blocks));
  const known = new Set<number>();
  const order: number[] = [];
  for (let moved = true; moved && order.length < k; ) {
    moved = false;
    for (const s of left) {
      if (s.size !== 1) continue;
      const [b] = s;
      if (!known.has(b)) {
        known.add(b);
        order.push(b);
      }
      for (const t of left) t.delete(b);
      moved = true;
    }
  }
  return order;
}

/**
 * Chance that data is lost when each disk is down independently with probability p. Exact: copies by formula,
 * the others by listing every loss of up to n − k disks (more than that is always fatal).
 */
export function lossChance(scheme: StorageScheme, p: number): number {
  const n = scheme.rows.length;
  const { k } = scheme;
  // log1p and expm1 keep the digits of very small chances.
  if (scheme.id.startsWith('copy')) return -Math.expm1(k * Math.log1p(-(p ** (n / k))));
  let loss = 0;
  let ways = 1;
  for (let c = 1; c <= n; c++) {
    ways = (ways * (n - c + 1)) / c;
    const fatal = c > n - k ? ways : ways - survivors(scheme, c);
    loss += fatal * p ** c * (1 - p) ** (n - c);
  }
  return loss;
}

const counted = new Map<string, number>();
/** survivalCount remembered, since the lists do not depend on p. */
function survivors(scheme: StorageScheme, count: number): number {
  const key = `${scheme.id}/${scheme.k}/${count}`;
  let v = counted.get(key);
  if (v === undefined) counted.set(key, (v = survivalCount(scheme, count).survived));
  return v;
}

/** Fill a bucket: each drop arrives as the XOR of its blocks, and peeling recovers their values. Null where nothing is known yet. */
export function fillBucket(values: readonly number[], drops: readonly Drop[]): (number | null)[] {
  const known: (number | null)[] = values.map(() => null);
  const left = drops.map((d) => ({ blocks: new Set(d.blocks), sum: d.blocks.reduce((s, b) => s ^ values[b], 0) }));
  const holding: number[][] = values.map(() => []);
  drops.forEach((d, i) => d.blocks.forEach((b) => holding[b].push(i)));
  const ready = left.flatMap((d, i) => (d.blocks.size === 1 ? [i] : []));
  while (ready.length) {
    const d = left[ready.pop()!];
    if (d.blocks.size !== 1) continue;
    const [b] = d.blocks;
    const value = d.sum;
    known[b] = value;
    for (const i of holding[b]) {
      if (!left[i].blocks.delete(b)) continue;
      left[i].sum ^= value;
      if (left[i].blocks.size === 1) ready.push(i);
    }
  }
  return known;
}
