import { canLower, canRaise, lozenges, type Heights, type Lozenge, type Room } from './boxes';
import { makeRng, type Rng } from './random';

/** Large stacks of blocks seen along the diagonal of their box, where they turn into tilings of a hexagon. */

const TALL = Math.sqrt(3) / 2;
/** Where a corner of the box lands when it is looked at exactly along the diagonal, one block edge being 1 long. */
export const flat = (x: number, y: number, z: number): [number, number] => [(y - x) * TALL, z - (x + y) / 2];

/** Every other column, each set to one of the heights its four neighbours leave open, all equally likely */
function sweep({ a, b, c }: Room, stacks: Heights[], parity: number, rng: Rng) {
  for (let i = 0; i < a; i++) for (let j = (i + parity) & 1; j < b; j += 2) {
    const k = i * b + j;
    const u = rng();
    for (const h of stacks) {
      const most = Math.min(i ? h[k - b] : c, j ? h[k - 1] : c);
      const least = Math.max(i + 1 < a ? h[k + b] : 0, j + 1 < b ? h[k + 1] : 0);
      h[k] = least + Math.floor(u * (most - least + 1));
    }
  }
}

const FIRST = 64;
/** Moves of block n, which lies further back in time the larger n is */
function play(room: Room, stacks: Heights[], seed: number, n: number, each?: (done: number) => void) {
  const rng = makeRng((seed * 1000003 + n * 8191) >>> 0);
  for (let s = 0; s < FIRST << n; s++) {
    sweep(room, stacks, 0, rng);
    sweep(room, stacks, 1, rng);
    each?.(s + 1);
  }
}

/**
 * A fair random stack, and how blocks came and went from `start` until it was there. It is found by
 * coupling from the past, as in `sampleStack`, but whole columns are redrawn at a time, which is quick
 * enough for a box of 60. All stacks that obey the same moves for long enough become one stack, so the
 * one we started from ends there too. Returns `count` stacks from that run, the last one the fair one.
 */
export function settle(room: Room, seed: number, start: Heights, count: number): Heights[] {
  const n = room.a * room.b;
  let back = 3;
  for (; ; back++) {
    const ends = [new Uint8Array(n), new Uint8Array(n).fill(room.c)];
    for (let k = back; k >= 0; k--) play(room, ends, seed, k);
    if (ends[0].every((v, k) => v === ends[1][k])) break;
  }
  // The same moves once more, from the stack we have. Much happens early on, so look more often there.
  const total = FIRST * (2 ** (back + 1) - 1);
  const h = start.slice();
  const shown: Heights[] = [];
  let before = 0;
  for (let k = back; k >= 0; k--) {
    play(room, [h], seed, k, (done) => { while (shown.length < count && before + done >= total * ((shown.length + 1) / count) ** 2.5) shown.push(h.slice()); });
    before += FIRST << k;
  }
  return shown;
}

/** Part of the way from one stack to another. The whole parts of these heights are always a stack again. */
export function between(from: Heights, to: Heights, s: number, out: Float32Array) {
  for (let k = 0; k < out.length; k++) out[k] = from[k] + (to[k] - from[k]) * s;
}

/** Every stack that fits, for boxes small enough to list them */
export function allStacks(room: Room): Heights[] {
  const { a, b, c } = room;
  const out: Heights[] = [];
  const h = new Uint8Array(a * b);
  const put = (k: number) => {
    if (k === a * b) { out.push(h.slice()); return; }
    const most = Math.min(k >= b ? h[k - b] : c, k % b ? h[k - 1] : c);
    for (let v = 0; v <= most; v++) { h[k] = v; put(k + 1); }
  };
  put(0);
  return out;
}

/** A block that could come or go, chosen blindly: a column, and whether it grows. Often there is none. */
export function chance(room: Room, h: Heights, rng: Rng): { i: number; j: number; up: boolean } | null {
  const [i, j, up] = [Math.floor(rng() * room.a), Math.floor(rng() * room.b), rng() < 0.5];
  return (up ? canRaise : canLower)(room, h, i, j) ? { i, j, up } : null;
}

export interface Ellipse {
  centre: [number, number];
  /** A point (u, v) from the centre is inside if p·u² + 2q·u·v + r·v² < 1 */
  p: number;
  q: number;
  r: number;
}

/** The ellipse that touches all six sides of the hexagon, a circle if the box has equal sides. Three pairs of parallel lines leave only one. */
export function arctic({ a, b, c }: Room): Ellipse {
  // Squared distances of the sides from the centre: those along z, along x and along y
  const [dz, dx, dy] = [a + b, b + c, a + c].map((s) => ((s * TALL) / 2) ** 2);
  // An ellipse with matrix M reaches as far as √(nᵀMn) in the direction n
  const [m, n, o] = [dz, (dy - dx) / Math.sqrt(3), (2 * (dx + dy) - dz) / 3];
  const det = m * o - n * n;
  return { centre: flat(a / 2, b / 2, c / 2), p: o / det, q: -n / det, r: m / det };
}

/** How the tiles outside the ellipse lie: how many there are, and how many point the way of their corner of the hexagon */
export function frozen(room: Room, h: Heights): { outside: number; aligned: number } {
  const { a, b, c } = room;
  const { centre, p, q, r } = arctic(room);
  const det = p * r - q * q;
  // The six corners in order round the hexagon, with the kind of tile that fits each
  const corners: [number, number, number, Lozenge['kind']][] = [[0, 0, c, 'top'], [0, b, c, 'left'], [0, b, 0, 'right'], [a, b, 0, 'top'], [a, 0, 0, 'left'], [a, 0, c, 'right']];
  const at = corners.map(([x, y, z]) => { const [u, v] = flat(x, y, z); return [u - centre[0], v - centre[1]]; });
  // Where the side from corner k to the next one touches the ellipse
  const touch = at.map(([u, v], k) => {
    const [x, y] = [v - at[(k + 1) % 6][1], at[(k + 1) % 6][0] - u];
    return [(r * x - q * y) / det, (p * y - q * x) / det];
  });
  const turn = ([u, v]: number[], x: number, y: number) => u * y - v * x;
  let [outside, aligned] = [0, 0];
  for (const { kind, i, j, k } of lozenges(room, h)) {
    const [u, v] = flat(i + (kind === 'left' ? 0 : 0.5), j + (kind === 'right' ? 0 : 0.5), k + (kind === 'top' ? 0 : 0.5)).map((w, d) => w - centre[d]);
    if (p * u * u + 2 * q * u * v + r * v * v <= 1) continue;
    outside++;
    const s = at.findIndex((_, n) => turn(touch[(n + 5) % 6], u, v) <= 0 && turn(touch[n], u, v) > 0);
    if (corners[s]?.[3] === kind) aligned++;
  }
  return { outside, aligned };
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** A stack as text, six steps to a letter: each row of columns is a path that goes one on or one down */
export function write({ a, b, c }: Room, h: Heights): string {
  const steps: number[] = [];
  for (let i = 0; i < a; i++) for (let j = 0, level = c; j < b || level > 0;) {
    if (j < b && h[i * b + j] === level) { steps.push(1); j++; } else { steps.push(0); level--; }
  }
  while (steps.length % 6) steps.push(0);
  let text = '';
  for (let s = 0; s < steps.length; s += 6) text += LETTERS[steps.slice(s, s + 6).reduce((n, bit) => 2 * n + bit, 0)];
  return text;
}
export function read({ a, b, c }: Room, text: string): Heights {
  const h = new Uint8Array(a * b);
  let s = 0;
  for (let i = 0; i < a; i++) for (let j = 0, level = c; j < b || level > 0; s++) {
    if ((LETTERS.indexOf(text[Math.floor(s / 6)]) >> (5 - (s % 6))) & 1) h[i * b + j++] = level;
    else level--;
  }
  return h;
}
