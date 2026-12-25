import { distances } from './graph';

/** Large graphs with three neighbours per vertex. A vertex listed as its own neighbour has a loop. */
export type Links = number[][];

/** A honeycomb of w by h vertices whose edges are joined so that it has no border; w and h are even. */
export function honeycomb(w: number, h: number): Links {
  if (w % 2 || h % 2) throw new Error('honeycomb: even sides only');
  return Array.from({ length: w * h }, (_, i) => {
    const [x, y] = [i % w, Math.floor(i / w)];
    return [y * w + ((x + 1) % w), y * w + ((x + w - 1) % w), ((y + ((x + y) % 2 ? 1 : h - 1)) % h) * w + x];
  });
}

/** The numbers 0 to p − 1, each joined to the next, to the one before and to its inverse modulo the prime p. Zero, 1 and −1 are their own partners. */
export function byInverse(p: number): Links {
  const inverse = new Array<number>(p).fill(0);
  inverse[1] = 1;
  for (let x = 2; x < p; x++) inverse[x] = (p - (Math.floor(p / x) * inverse[p % x]) % p) % p;
  return inverse.map((y, x) => [(x + 1) % p, (x + p - 1) % p, y]);
}

/** The second largest eigenvalue of a graph in which everyone has d links, by repeated multiplication. */
export function secondLargest(links: Links, d: number, rounds = 1500): number {
  const n = links.length;
  let x = Float64Array.from({ length: n }, (_, i) => Math.sin(1 + 7.13 * i * i) + Math.cos((2 * Math.PI * i) / n));
  let value = 0;
  for (let k = 0; k < rounds; k++) {
    let mean = 0;
    for (const v of x) mean += v / n;
    let size = 0;
    for (let i = 0; i < n; i++) size += (x[i] - mean) ** 2;
    size = Math.sqrt(size);
    for (let i = 0; i < n; i++) x[i] = (x[i] - mean) / size;
    // Shifted by d, so that the largest eigenvalue is also the largest in size.
    const y = new Float64Array(n);
    value = 0;
    for (let i = 0; i < n; i++) {
      for (const j of links[i]) y[i] += x[j];
      value += x[i] * y[i];
      y[i] += d * x[i];
    }
    x = y;
  }
  return value;
}

/** How many vertices lie within 0, 1, 2, … steps of one of them. */
export function growth(links: Links, from: number): number[] {
  const d = distances(links, [from]);
  const out: number[] = [];
  for (const k of d) if (k >= 0) out[k] = (out[k] ?? 0) + 1;
  for (let k = 1; k < out.length; k++) out[k] += out[k - 1];
  return out;
}
