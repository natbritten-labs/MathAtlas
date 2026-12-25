import { makeRng } from './random';

/** Boxes stacked in the corner of a room: heights that never rise along a row or down a column. */
export interface Room {
  /** Rows, columns and the ceiling. */
  a: number;
  b: number;
  c: number;
}
export type Heights = Uint8Array;

/** MacMahon's count of all stacks: the product of (i + j + k − 1) / (i + j + k − 2) over the room. */
export function macMahon({ a, b, c }: Room): bigint {
  let top = BigInt(1);
  let bottom = BigInt(1);
  // The product over k telescopes to (i + j + c − 1) / (i + j − 1).
  for (let i = 1; i <= a; i++) for (let j = 1; j <= b; j++) {
    top *= BigInt(i + j + c - 1);
    bottom *= BigInt(i + j - 1);
  }
  return top / bottom;
}

export const canRaise = (r: Room, h: Heights, i: number, j: number): boolean => {
  const v = h[i * r.b + j];
  return v < r.c && (i === 0 || h[(i - 1) * r.b + j] > v) && (j === 0 || h[i * r.b + j - 1] > v);
};
export const canLower = (r: Room, h: Heights, i: number, j: number): boolean => {
  const v = h[i * r.b + j];
  return v > 0 && (i + 1 === r.a || h[(i + 1) * r.b + j] < v) && (j + 1 === r.b || h[i * r.b + j + 1] < v);
};

/** Raise a column, together with whatever has to stand behind it. */
export function raise(r: Room, h: Heights, i: number, j: number): Heights {
  const to = Math.min(r.c, h[i * r.b + j] + 1);
  return h.map((v, k) => (Math.floor(k / r.b) <= i && k % r.b <= j ? Math.max(v, to) : v));
}
/** Lower a column, together with whatever leaned on it. */
export function lower(r: Room, h: Heights, i: number, j: number): Heights {
  const to = Math.max(0, h[i * r.b + j] - 1);
  return h.map((v, k) => (Math.floor(k / r.b) >= i && k % r.b >= j ? Math.min(v, to) : v));
}

function run(r: Room, h: Heights, seed: number, steps: number) {
  const rng = makeRng(seed);
  const { a, b, c } = r;
  const n = a * b;
  for (let s = 0; s < steps; s++) {
    const u = rng() * 2 * n;
    const up = u < n;
    const k = Math.floor(up ? u : u - n);
    const v = h[k];
    const j = k % b;
    if (up) {
      if (v < c && (k < b || h[k - b] > v) && (j === 0 || h[k - 1] > v)) h[k] = v + 1;
    } else if (v > 0 && (k + b >= n || h[k + b] < v) && (j + 1 === b || h[k + 1] < v)) h[k] = v - 1;
  }
}

/**
 * A stack drawn from all of them with exactly equal chances: coupling from the past (Propp and
 * Wilson, 1996). An empty and a full room are driven by the same random moves from further and
 * further back in time until they arrive at the present as the same stack. Yields between slices of
 * work so that a page can stay responsive.
 */
export function* sampleStack(r: Room, seed: number, slice = 200_000): Generator<number, Heights> {
  const n = r.a * r.b;
  const block = Math.max(64, n * 8);
  const lengths: number[] = [];
  for (let back = 0; ; back++) {
    lengths.push(block * 2 ** back);
    const low = new Uint8Array(n);
    const high = new Uint8Array(n).fill(r.c);
    // Oldest block first; block i always replays the same moves.
    for (let i = back; i >= 0; i--) {
      const parts = Math.ceil(lengths[i] / slice);
      for (let p = 0; p < parts; p++) {
        const steps = Math.min(slice, lengths[i] - p * slice);
        const s = (seed * 1000003 + i * 8191 + p * 131) >>> 0;
        run(r, low, s, steps);
        run(r, high, s, steps);
        yield back;
      }
    }
    if (low.every((v, k) => v === high[k])) return low;
  }
}

export function randomStack(r: Room, seed: number): Heights {
  const g = sampleStack(r, seed);
  for (;;) {
    const s = g.next();
    if (s.done) return s.value;
  }
}

/** How many of the three kinds of lozenge a picture has: tops, and the two kinds of side. Always b·a, a·c and b·c. */
export interface Lozenge {
  kind: 'top' | 'left' | 'right';
  /** The nearest corner of the face, in box coordinates. */
  i: number;
  j: number;
  k: number;
}

/** Every visible face of the stack and of the room behind it. */
export function lozenges(r: Room, h: Heights): Lozenge[] {
  const out: Lozenge[] = [];
  const at = (i: number, j: number) => (i < 0 || j < 0 ? r.c : h[i * r.b + j]);
  for (let i = 0; i < r.a; i++) for (let j = 0; j < r.b; j++) out.push({ kind: 'top', i, j, k: at(i, j) });
  // Faces that look along i, between column (i − 1, j) and (i, j), and those that look along j.
  for (let i = 0; i <= r.a; i++) for (let j = 0; j < r.b; j++) for (let k = i < r.a ? at(i, j) : 0; k < at(i - 1, j); k++) out.push({ kind: 'left', i, j, k });
  for (let i = 0; i < r.a; i++) for (let j = 0; j <= r.b; j++) for (let k = j < r.b ? at(i, j) : 0; k < at(i, j - 1); k++) out.push({ kind: 'right', i, j, k });
  return out;
}

/**
 * The same stack as walkers that never meet: walker j follows column edges from one side of the
 * hexagon to the other. walker[t] is its height after t of the a + c steps, each step up or down.
 */
export function stackToWalkers(r: Room, h: Heights): number[][] {
  // Column j of the stack is a partition with a parts of at most c: its edge is a path of a + c steps.
  return Array.from({ length: r.b }, (_, j) => {
    const path = [2 * (r.b - 1 - j)];
    let level = r.c;
    let i = 0;
    while (path.length <= r.a + r.c) {
      const down = i < r.a && h[i * r.b + j] === level;
      path.push(path[path.length - 1] + (down ? 1 : -1));
      if (down) i++;
      else level--;
    }
    return path;
  });
}
