/**
 * A two-phase solver, after Herbert Kociemba (1992). Phase one uses all the moves to reach the
 * subgroup H made by U, D, R2, L2, F2 and B2: every corner untwisted, every edge unflipped, and the
 * four edges of the middle layer in the middle layer. Phase two finishes inside H. Each phase is a
 * search guided by tables of exact distances for parts of the state. The answers are short, but not
 * the shortest possible.
 */
import { FACES, canBeSolved, movePerm, toPieces, type Move, type Pieces } from './cube';
import type { Perm } from './perm';

const MOVES: Move[] = FACES.flatMap((face) => ([1, 2, 3] as const).map((quarters) => ({ face, quarters })));
/** The ten moves of phase two. */
const INNER = MOVES.flatMap((m, i) => (m.face === 'U' || m.face === 'D' || m.quarters === 2 ? [i] : []));
const axisOf = (m: number) => Math.floor(m / 3) % 3;
/** Never turn a face twice running, and take opposite faces in one order only. */
const allowed = (m: number, last: number) => last < 0 || (Math.floor(m / 3) !== Math.floor(last / 3) && !(axisOf(m) === axisOf(last) && m < last));

const TWIST = 2187;
const FLIP = 2048;
const SLICE = 495;
const PERM8 = 40320;
const PERM4 = 24;

const choose = (n: number, k: number) => {
  let r = 1;
  for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1);
  return n < k ? 0 : Math.round(r);
};
/** Rank a permutation among all of its length; the identity is 0. */
function rank(p: ArrayLike<number>, n: number): number {
  let r = 0;
  for (let i = 0; i < n; i++) {
    let c = 0;
    for (let j = i + 1; j < n; j++) if (p[j] < p[i]) c++;
    r = r * (n - i) + c;
  }
  return r;
}
function unrank(r: number, n: number): number[] {
  const digits = new Array<number>(n);
  for (let i = n - 1; i >= 0; i--) {
    digits[i] = r % (n - i);
    r = Math.floor(r / (n - i));
  }
  const left = Array.from({ length: n }, (_, i) => i);
  return digits.map((d) => left.splice(d, 1)[0]);
}

const twistOf = (co: ArrayLike<number>) => {
  let r = 0;
  for (let i = 0; i < 7; i++) r = 3 * r + co[i];
  return r;
};
const flipOf = (eo: ArrayLike<number>) => {
  let r = 0;
  for (let i = 0; i < 11; i++) r = 2 * r + eo[i];
  return r;
};
/** Which four places hold the middle-layer edges (numbers 8 to 11). Zero when they are at home. */
const sliceOf = (ep: ArrayLike<number>) => {
  let r = 0;
  let k = 4;
  for (let i = 0; i < 12 && k > 0; i++) if (ep[i] >= 8) {
    // Combinations counted so that places 8 to 11 come first.
    r += choose(11 - i, k);
    k--;
  }
  return r;
};

interface Tables {
  twist: Uint16Array;
  flip: Uint16Array;
  slice: Uint16Array;
  corner: Uint16Array;
  edge: Uint16Array;
  mid: Uint8Array;
  twistSlice: Uint8Array;
  flipSlice: Uint8Array;
  cornerMid: Uint8Array;
  edgeMid: Uint8Array;
}
let tables: Tables | null = null;

const MOVED = MOVES.map((m) => toPieces(movePerm(m))!);
/** Pieces after a move: place i receives what was in place m.cp[i], twisted by m.co[i] more. */
export function movePieces(q: Pieces, m: number): Pieces {
  const t = MOVED[m];
  return {
    cp: t.cp.map((c) => q.cp[c]),
    co: t.cp.map((c, i) => (q.co[c] + t.co[i]) % 3),
    ep: t.ep.map((e) => q.ep[e]),
    eo: t.ep.map((e, i) => (q.eo[e] + t.eo[i]) % 2),
  };
}

function distances(size: number, second: number, moves: readonly number[], step: (a: number, b: number, m: number) => number): Uint8Array {
  const out = new Uint8Array(size * second).fill(255);
  out[0] = 0;
  let front = [0];
  for (let d = 1; front.length; d++) {
    const next: number[] = [];
    for (const s of front) {
      const a = Math.floor(s / second);
      const b = s % second;
      for (const m of moves) {
        const t = step(a, b, m);
        if (out[t] === 255) {
          out[t] = d;
          next.push(t);
        }
      }
    }
    front = next;
  }
  return out;
}

/** Work out the tables. This takes about a second the first time, so the demos do it in a worker. */
export function prepare(): Tables {
  if (tables) return tables;
  const twist = new Uint16Array(TWIST * 18);
  const flip = new Uint16Array(FLIP * 18);
  const slice = new Uint16Array(SLICE * 18);
  const co = new Array<number>(8);
  const eo = new Array<number>(12);
  for (let r = 0; r < TWIST; r++) {
    let x = r;
    let sum = 0;
    for (let i = 6; i >= 0; i--) {
      co[i] = x % 3;
      sum += co[i];
      x = Math.floor(x / 3);
    }
    co[7] = (3 - (sum % 3)) % 3;
    for (let m = 0; m < 18; m++) twist[18 * r + m] = twistOf(MOVED[m].cp.map((c, i) => (co[c] + MOVED[m].co[i]) % 3));
  }
  for (let r = 0; r < FLIP; r++) {
    let x = r;
    let sum = 0;
    for (let i = 10; i >= 0; i--) {
      eo[i] = x % 2;
      sum += eo[i];
      x >>= 1;
    }
    eo[11] = sum % 2;
    for (let m = 0; m < 18; m++) flip[18 * r + m] = flipOf(MOVED[m].ep.map((e, i) => (eo[e] + MOVED[m].eo[i]) % 2));
  }
  for (let mask = 0; mask < 4096; mask++) {
    const ep = Array.from({ length: 12 }, (_, i) => (mask & (1 << i) ? 8 : 0));
    if (ep.filter((e) => e === 8).length !== 4) continue;
    const r = sliceOf(ep);
    for (let m = 0; m < 18; m++) slice[18 * r + m] = sliceOf(MOVED[m].ep.map((e) => ep[e]));
  }
  const corner = new Uint16Array(PERM8 * 18);
  const edge = new Uint16Array(PERM8 * 18);
  const mid = new Uint8Array(PERM4 * 18);
  const buffer = new Array<number>(8);
  for (let r = 0; r < PERM8; r++) {
    const p = unrank(r, 8);
    for (const m of INNER) {
      for (let i = 0; i < 8; i++) buffer[i] = p[MOVED[m].cp[i]];
      corner[18 * r + m] = rank(buffer, 8);
      for (let i = 0; i < 8; i++) buffer[i] = p[MOVED[m].ep[i]];
      edge[18 * r + m] = rank(buffer, 8);
    }
  }
  for (let r = 0; r < PERM4; r++) {
    const p = unrank(r, 4);
    for (const m of INNER) mid[18 * r + m] = rank([0, 1, 2, 3].map((i) => p[MOVED[m].ep[8 + i] - 8]), 4);
  }
  const every = MOVES.map((_, i) => i);
  tables = {
    twist, flip, slice, corner, edge, mid,
    twistSlice: distances(TWIST, SLICE, every, (a, b, m) => twist[18 * a + m] * SLICE + slice[18 * b + m]),
    flipSlice: distances(FLIP, SLICE, every, (a, b, m) => flip[18 * a + m] * SLICE + slice[18 * b + m]),
    cornerMid: distances(PERM8, PERM4, INNER, (a, b, m) => corner[18 * a + m] * PERM4 + mid[18 * b + m]),
    edgeMid: distances(PERM8, PERM4, INNER, (a, b, m) => edge[18 * a + m] * PERM4 + mid[18 * b + m]),
  };
  return tables;
}

export interface Solution {
  moves: Move[];
  /** How many of the moves belong to phase one. */
  split: number;
  /** Positions looked at. */
  visited: number;
}

/**
 * Solve a position. Improves on the first answer until `budget` positions have been looked at.
 * Null when the position cannot be reached by turning faces.
 */
export function solve(p: Perm, budget = 400_000): Solution | null {
  const start = toPieces(p);
  if (!start || !canBeSolved(start)) return null;
  const T = prepare();
  let best: Solution | null = null;
  let visited = 0;
  let limit = 31;
  const path: number[] = [];

  const second = (c: number, e: number, s: number, left: number, last: number, split: number): boolean => {
    const h = Math.max(T.cornerMid[c * PERM4 + s], T.edgeMid[e * PERM4 + s]);
    if (h > left) return false;
    visited++;
    if (h === 0) {
      best = { moves: path.map((m) => MOVES[m]), split, visited };
      limit = path.length - 1;
      return true;
    }
    for (const m of INNER) {
      if (!allowed(m, last)) continue;
      path.push(m);
      const found = second(T.corner[18 * c + m], T.edge[18 * e + m], T.mid[18 * s + m], left - 1, m, split);
      path.pop();
      if (found) return true;
      if (best && visited > budget) return false;
    }
    return false;
  };
  const first = (t: number, f: number, s: number, left: number, last: number): boolean => {
    const h = Math.max(T.twistSlice[t * SLICE + s], T.flipSlice[f * SLICE + s]);
    if (h > left) return false;
    visited++;
    if (left === 0) {
      // Phase one is done: read off what is left to do.
      let q = start;
      for (const m of path) q = movePieces(q, m);
      const [c, e, mid] = [rank(q.cp, 8), rank(q.ep.slice(0, 8), 8), rank(q.ep.slice(8).map((x) => x - 8), 4)];
      const split = path.length;
      const h2 = Math.max(T.cornerMid[c * PERM4 + mid], T.edgeMid[e * PERM4 + mid]);
      for (let depth = h2; depth <= limit - split; depth++) if (second(c, e, mid, depth, last, split)) break;
      return !!best && visited > budget;
    }
    for (let m = 0; m < 18; m++) {
      if (!allowed(m, last)) continue;
      path.push(m);
      const stop = first(T.twist[18 * t + m], T.flip[18 * f + m], T.slice[18 * s + m], left - 1, m);
      path.pop();
      if (stop) return true;
    }
    return false;
  };
  for (let depth = 0; depth <= limit; depth++) if (first(twistOf(start.co), flipOf(start.eo), sliceOf(start.ep), depth, -1)) break;
  return best && { ...(best as Solution), visited };
}
