/**
 * Hilbert's and Peano's curves as exact functions of time. A time is a whole number of steps of
 * size 1/base^depth, held as a BigInt, so a journey along the curve can be followed to any depth.
 */
import { floorDiv, powBig, type Q } from './rational';

export type CurveName = 'hilbert' | 'peano';
export const SIDE: Record<CurveName, number> = { hilbert: 2, peano: 3 };
/** Cells per level: 4 for Hilbert, 9 for Peano. */
export const base = (c: CurveName) => SIDE[c] ** 2;

/** One of the eight ways to turn or flip a square, as columns of a matrix about its middle. */
type Turn = readonly [number, number, number, number];
const ID: Turn = [1, 0, 0, 1];
const compose = (p: Turn, q: Turn): Turn => [p[0] * q[0] + p[1] * q[2], p[0] * q[1] + p[1] * q[3], p[2] * q[0] + p[3] * q[2], p[2] * q[1] + p[3] * q[3]];

interface Step {
  /** The cell, counted from the middle: −1, 1 for Hilbert, −1, 0, 1 for Peano (in units of half a cell or a cell). */
  x: number;
  y: number;
  turn: Turn;
}
// Hilbert: from the bottom left corner to the bottom right one
const HILBERT: readonly Step[] = [
  { x: -1, y: -1, turn: [0, 1, 1, 0] },
  { x: -1, y: 1, turn: ID },
  { x: 1, y: 1, turn: ID },
  { x: 1, y: -1, turn: [0, -1, -1, 0] },
];
// Peano: columns up, down, up, from the bottom left corner to the top right one
const PEANO: readonly Step[] = Array.from({ length: 9 }, (_, k) => {
  const col = Math.floor(k / 3);
  const row = col % 2 ? 2 - (k % 3) : k % 3;
  return { x: col - 1, y: row - 1, turn: [row % 2 ? -1 : 1, 0, 0, col % 2 ? -1 : 1] as Turn };
});
const STEPS: Record<CurveName, readonly Step[]> = { hilbert: HILBERT, peano: PEANO };
/** Distance between neighbouring cell middles, and the size of a cell, as shares of the parent's half side. */
const OFFSET: Record<CurveName, number> = { hilbert: 1 / 2, peano: 2 / 3 };

export interface Cell {
  /** The middle of the square, in [0, 1]². */
  x: number;
  y: number;
  half: number;
  turn: Turn;
}
const WHOLE: Cell = { x: 0.5, y: 0.5, half: 0.5, turn: ID };
export function childCell(c: CurveName, p: Cell, k: number): Cell {
  const s = STEPS[c][k];
  const o = OFFSET[c] * p.half;
  return { x: p.x + (p.turn[0] * s.x + p.turn[1] * s.y) * o, y: p.y + (p.turn[2] * s.x + p.turn[3] * s.y) * o, half: p.half / SIDE[c], turn: compose(p.turn, s.turn) };
}
/** Where the curve enters and leaves a cell. */
export function doors(c: CurveName, p: Cell): { inX: number; inY: number; outX: number; outY: number } {
  const at = (x: number, y: number): [number, number] => [p.x + (p.turn[0] * x + p.turn[1] * y) * p.half, p.y + (p.turn[2] * x + p.turn[3] * y) * p.half];
  const [inX, inY] = at(-1, -1);
  const [outX, outY] = c === 'hilbert' ? at(1, -1) : at(1, 1);
  return { inX, inY, outX, outY };
}

/** The point at time t ∈ [0, 1], in doubles. */
export function pointAt(c: CurveName, t: number): [number, number] {
  if (t >= 1) return c === 'hilbert' ? [1, 0] : [1, 1];
  const b = base(c);
  let cell = WHOLE;
  let r = Math.max(0, t);
  for (let k = 0; k < (c === 'hilbert' ? 26 : 17); k++) {
    r *= b;
    const d = Math.min(b - 1, Math.floor(r));
    r -= d;
    cell = childCell(c, cell, d);
  }
  const { inX, inY } = doors(c, cell);
  return [inX, inY];
}

/** The middles of the first-n-levels cells in order: the usual drawing of the curve. */
export function polyline(c: CurveName, level: number): Float64Array {
  const total = base(c) ** level;
  const out = new Float64Array(2 * total);
  let at = 0;
  const go = (cell: Cell, left: number) => {
    if (!left) {
      out[at++] = cell.x;
      out[at++] = cell.y;
      return;
    }
    for (let k = 0; k < base(c); k++) go(childCell(c, cell, k), left - 1);
  };
  go(WHOLE, level);
  return out;
}

/** The stretch of the curve that can be seen from a place, with squares measured from that place in units of `size`. */
export interface Local {
  /** Middles of cells, in order; NaN pairs where the curve leaves the window. */
  path: number[];
  /** The time of each middle, from −1 to 1 across the stretch shown, or NaN. */
  when: number[];
}
/**
 * The curve near time T/base^depth, in a window `zoom` levels down. Everything is computed relative to
 * the traveller, so the picture is as sharp at level 200 as at level 2.
 */
export function around(c: CurveName, digits: readonly number[], zoom: number, detail: number): Local {
  const b = base(c);
  const S = SIDE[c];
  const top = Math.max(0, Math.floor(zoom) - 1);
  // The chain of cells that hold the traveller, from the whole square down; sizes in units of the cell at `top`
  const turns: Turn[] = [ID];
  for (const d of digits) turns.push(compose(turns[turns.length - 1], STEPS[c][d].turn));
  const depth = Math.min(digits.length, Math.floor(zoom) + detail + 24);
  // position of the traveller relative to the middle of its ancestor at `level`
  const offsetFrom = (level: number, unit: number): [number, number] => {
    let [x, y, half] = [0, 0, unit];
    for (let k = level; k < depth; k++) {
      const s = STEPS[c][digits[k]];
      const t = turns[k];
      const o = OFFSET[c] * half;
      x += (t[0] * s.x + t[1] * s.y) * o;
      y += (t[2] * s.x + t[3] * s.y) * o;
      half /= S;
    }
    return [x, y];
  };
  const unitOf = (level: number) => S ** (zoom - level);
  const path: number[] = [];
  const when: number[] = [];
  const [hx, hy] = offsetFrom(top, unitOf(top));
  // neighbours of the ancestor at `top` in time order, a few to each side
  const span = 6;
  const start = digits.slice(0, top);
  const cells: { d: number[] | null; k: number }[] = [];
  for (let k = -span; k <= span; k++) cells.push({ d: addDigits(start, k, b), k });
  const finest = Math.floor(zoom) + detail;
  const place = (d: readonly number[]): { x: number; y: number; turn: Turn } | null => {
    // middle of that cell relative to the ancestor's middle, by walking up to where the two paths part
    let part = 0;
    while (part < top && d[part] === start[part]) part++;
    if (part === top) return { x: 0, y: 0, turn: turns[top] };
    const walkDown = (list: readonly number[]) => {
      let [x, y, half, t] = [0, 0, unitOf(part), turns[part]];
      for (let k = part; k < top; k++) {
        const s = STEPS[c][list[k]];
        const o = OFFSET[c] * half;
        x += (t[0] * s.x + t[1] * s.y) * o;
        y += (t[2] * s.x + t[3] * s.y) * o;
        half /= S;
        t = compose(t, s.turn);
      }
      return { x, y, turn: t };
    };
    const [p, h] = [walkDown(d), walkDown(start)];
    return { x: p.x - h.x, y: p.y - h.y, turn: p.turn };
  };
  const reach = 1.5;
  const emit = (cell: Cell, level: number, t0: number, dt: number) => {
    if (Math.abs(cell.x) - cell.half > reach || Math.abs(cell.y) - cell.half > reach) {
      if (path.length && !Number.isNaN(path[path.length - 1])) {
        path.push(NaN, NaN);
        when.push(NaN);
      }
      return;
    }
    if (level >= finest) {
      path.push(cell.x, cell.y);
      when.push(t0 + dt / 2);
      return;
    }
    for (let k = 0; k < b; k++) emit(childCell(c, cell, k), level + 1, t0 + (dt * k) / b, dt / b);
  };
  for (const { d, k } of cells) {
    if (!d) continue;
    const p = place(d);
    if (p) emit({ x: p.x - hx, y: p.y - hy, half: unitOf(top), turn: p.turn }, top, k / (span + 1), 1 / (span + 1));
  }
  return { path, when };
}
/** Add a small whole number to a number written in digits; null when it runs off an end. */
export function addDigits(d: readonly number[], k: number, b: number): number[] | null {
  const out = [...d];
  let carry = k;
  for (let i = out.length - 1; i >= 0 && carry; i--) {
    const v = out[i] + carry;
    out[i] = ((v % b) + b) % b;
    carry = Math.floor(v / b);
  }
  return carry ? null : out;
}
/** The first `count` digits of t in the curve's own base. */
export function timeDigits(c: CurveName, t: Q, count: number): number[] {
  const b = base(c);
  let v = floorDiv(t.n * powBig(b, count), t.d);
  const out: number[] = [];
  for (let k = 0; k < count; k++) {
    out.unshift(Number(v % BigInt(b)));
    v /= BigInt(b);
  }
  return out;
}

/** Every time at which the curve passes a point: neighbouring times that agree to `depth` levels are one. */
export function timesAt(c: CurveName, x: Q, y: Q, depth = 24): { from: bigint; to: bigint }[] {
  const S = BigInt(SIDE[c]);
  const b = BigInt(base(c));
  // work in half-cells of the finest level, where every middle and edge is a whole number
  const unit = BigInt(2) * powBig(S, depth);
  const [px, py, D] = [x.n * y.d * unit, y.n * x.d * unit, x.d * y.d];
  interface Node {
    x: bigint;
    y: bigint;
    half: bigint;
    turn: Turn;
    index: bigint;
  }
  let live: Node[] = [{ x: unit / BigInt(2), y: unit / BigInt(2), half: unit / BigInt(2), turn: ID, index: BigInt(0) }];
  const near = (a: bigint, p: bigint, half: bigint) => {
    const d = a * D - p;
    return (d < BigInt(0) ? -d : d) <= half * D;
  };
  for (let k = 0; k < depth; k++) {
    const next: Node[] = [];
    for (const n of live) {
      // the step between middles is half (Hilbert) or two thirds (Peano) of the half side
      const o = c === 'hilbert' ? n.half / BigInt(2) : (n.half / BigInt(3)) * BigInt(2);
      STEPS[c].forEach((s, i) => {
        const cx = n.x + BigInt(n.turn[0] * s.x + n.turn[1] * s.y) * o;
        const cy = n.y + BigInt(n.turn[2] * s.x + n.turn[3] * s.y) * o;
        const half = n.half / S;
        if (near(cx, px, half) && near(cy, py, half)) next.push({ x: cx, y: cy, half, turn: compose(n.turn, s.turn), index: n.index * b + BigInt(i) });
      });
    }
    live = next;
  }
  live.sort((p, q2) => (p.index < q2.index ? -1 : 1));
  const out: { from: bigint; to: bigint }[] = [];
  for (const n of live) {
    const last = out[out.length - 1];
    if (last && n.index - last.to <= BigInt(1)) last.to = n.index;
    else out.push({ from: n.index, to: n.index });
  }
  return out;
}
/** Hilbert's curve in a cube: middles of 8^level cells in order (Butz's construction by Gray code). */
export function cubeCurve(level: number): Float64Array {
  const total = 8 ** level;
  const out = new Float64Array(3 * total);
  const n = 3;
  const mask = 7;
  const rotL = (v: number, k: number) => ((v << (k % n)) | (v >> (n - (k % n)))) & mask;
  const gray = (i: number) => i ^ (i >> 1);
  const trailing = (i: number) => {
    let k = 0;
    while (i & 1) {
      i >>= 1;
      k++;
    }
    return k;
  };
  const entry = (i: number) => (i === 0 ? 0 : gray(2 * Math.floor((i - 1) / 2)));
  const dir = (i: number) => (i === 0 ? 0 : i % 2 === 0 ? trailing(i - 1) % n : trailing(i) % n);
  for (let t = 0; t < total; t++) {
    let [e, d] = [0, 0];
    const p = [0, 0, 0];
    for (let k = level - 1; k >= 0; k--) {
      const w = (t >> (3 * k)) & mask;
      const l = rotL(gray(w), d + 1) ^ e;
      for (let j = 0; j < 3; j++) p[j] = 2 * p[j] + ((l >> j) & 1);
      e ^= rotL(entry(w), d + 1);
      d = (d + dir(w) + 1) % n;
    }
    for (let j = 0; j < 3; j++) out[3 * t + j] = (p[j] + 0.5) / 2 ** level;
  }
  return out;
}
