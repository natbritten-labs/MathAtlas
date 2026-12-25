import { Dinic } from './flow';

/** Cutting a picture in two along its least cut (Greig, Porteous and Seheult, 1989; Boykov and Jolly, 2001). */

export const SUBJECT = 1;
export const REST = 2;

/** What each pixel looks like, as three numbers from 0 to 1, and the marks the reader has made. */
export interface Picture {
  width: number;
  height: number;
  rgb: Float32Array;
}

/** Colours of the marked pixels, gathered into at most `k` typical ones. */
function typical(p: Picture, marks: Uint8Array, kind: number, k = 6): number[][] {
  const at = [...marks.keys()].filter((i) => marks[i] === kind);
  if (!at.length) return [];
  const colour = (i: number) => [p.rgb[3 * i], p.rgb[3 * i + 1], p.rgb[3 * i + 2]];
  const far = (a: readonly number[], b: readonly number[]) => a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0);
  const centres = [colour(at[0])];
  while (centres.length < Math.min(k, at.length)) {
    let [best, most] = [at[0], -1];
    for (const i of at) {
      const d = Math.min(...centres.map((c) => far(c, colour(i))));
      if (d > most) [best, most] = [i, d];
    }
    if (most < 1e-4) break;
    centres.push(colour(best));
  }
  for (let round = 0; round < 6; round++) {
    const sum = centres.map(() => [0, 0, 0, 0]);
    for (const i of at) {
      const c = colour(i);
      const j = centres.reduce((b, m, x) => (far(m, c) < far(centres[b], c) ? x : b), 0);
      c.forEach((v, x) => (sum[j][x] += v));
      sum[j][3]++;
    }
    sum.forEach((s, j) => s[3] && (centres[j] = s.slice(0, 3).map((v) => v / s[3])));
  }
  return centres;
}

/**
 * Each pixel is tied to 'subject' and to 'rest' by how well its colour suits the marks of each, and to its
 * neighbours strongly where the colours are alike. The cheapest set of ties to cut settles which is which.
 */
export function segment(p: Picture, marks: Uint8Array, smooth: number): { inside: Uint8Array; cost: number; border: number } | null {
  const [front, back] = [typical(p, marks, SUBJECT), typical(p, marks, REST)];
  if (!front.length || !back.length) return null;
  const n = p.width * p.height;
  const [S, T] = [n, n + 1];
  const net = new Dinic(n + 2, 3 * n);
  const near = (i: number, list: readonly number[][]) => Math.sqrt(Math.min(...list.map((c) => (c[0] - p.rgb[3 * i]) ** 2 + (c[1] - p.rgb[3 * i + 1]) ** 2 + (c[2] - p.rgb[3 * i + 2]) ** 2)));
  // Whole numbers keep the arithmetic exact.
  const whole = (v: number) => Math.round(1000 * v);
  for (let i = 0; i < n; i++) {
    if (marks[i] === SUBJECT) net.link(S, i, 1e9, 0);
    else if (marks[i] === REST) net.link(i, T, 1e9, 0);
    else {
      const [a, b] = [near(i, front), near(i, back)];
      const share = a + b > 1e-9 ? b / (a + b) : 0.5;
      // One link is enough: only the difference of the two ties matters.
      if (share > 0.5) net.link(S, i, whole(2 * share - 1), 0);
      else net.link(i, T, whole(1 - 2 * share), 0);
    }
  }
  const alike = (i: number, j: number) => {
    const d = (p.rgb[3 * i] - p.rgb[3 * j]) ** 2 + (p.rgb[3 * i + 1] - p.rgb[3 * j + 1]) ** 2 + (p.rgb[3 * i + 2] - p.rgb[3 * j + 2]) ** 2;
    return whole(smooth * (0.04 + Math.exp(-60 * d)));
  };
  for (let y = 0; y < p.height; y++) {
    for (let x = 0; x < p.width; x++) {
      const i = y * p.width + x;
      if (x + 1 < p.width) net.link(i, i + 1, alike(i, i + 1), alike(i, i + 1));
      if (y + 1 < p.height) net.link(i, i + p.width, alike(i, i + p.width), alike(i, i + p.width));
    }
  }
  const cost = net.run(S, T);
  const inside = net.sourceSide(S).slice(0, n);
  let border = 0;
  for (let i = 0; i < n; i++) border += (i % p.width < p.width - 1 && inside[i] !== inside[i + 1] ? 1 : 0) + (i + p.width < n && inside[i] !== inside[i + p.width] ? 1 : 0);
  return { inside, cost: cost / 1000, border };
}
