import { Merger } from './random';

/**
 * A net of n + 1 columns and n rows in which every link is open or closed by chance. Each link gets a number
 * between 0 and 1, and at p the links below p are open, so that one net can be watched at every p.
 */
export interface Net {
  n: number;
  /** Link from (x, y) to the right, at y(n + 1) + x; the last column has none and holds 2. */
  right: Float32Array;
  /** Link from (x, y) down; the last row has none and holds 2. */
  down: Float32Array;
}

export function randomNet(n: number, rand: () => number): Net {
  const w = n + 1;
  const [right, down] = [new Float32Array(w * n).fill(2), new Float32Array(w * n).fill(2)];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < w; x++) {
      if (x < n) right[y * w + x] = rand();
      if (y < n - 1) down[y * w + x] = rand();
    }
  }
  return { n, right, down };
}

/** The pieces at p, and which of them reach from the first column to the last. */
export function pieces({ n, right, down }: Net, p: number): { m: Merger; across: Set<number> } {
  const w = n + 1;
  const m = new Merger(w * n);
  for (let v = 0; v < w * n; v++) {
    if (right[v] < p) m.join(v, v + 1);
    if (down[v] < p) m.join(v, v + w);
  }
  const start = new Set(Array.from({ length: n }, (_, y) => m.find(y * w)));
  return { m, across: new Set(Array.from({ length: n }, (_, y) => m.find(y * w + n)).filter((r) => start.has(r))) };
}

/** The smallest p at which the net can be crossed. */
export function crossedFrom({ n, right, down }: Net): number {
  const w = n + 1;
  const links: number[] = [];
  for (let v = 0; v < w * n; v++) {
    if (right[v] <= 1) links.push(2 * v);
    if (down[v] <= 1) links.push(2 * v + 1);
  }
  const of = (l: number) => (l & 1 ? down : right)[l >> 1];
  links.sort((a, b) => of(a) - of(b));
  // Two extra vertices stand for the whole first and the whole last column.
  const m = new Merger(w * n + 2);
  for (let y = 0; y < n; y++) {
    m.join(w * n, y * w);
    m.join(w * n + 1, y * w + n);
  }
  for (const l of links) {
    m.join(l >> 1, (l >> 1) + (l & 1 ? w : 1));
    if (m.find(w * n) === m.find(w * n + 1)) return of(l);
  }
  return 1;
}
