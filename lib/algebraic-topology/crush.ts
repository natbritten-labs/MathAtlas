import { mix, norm, sub, type Vec } from '@/lib/polytopes/vec';

/** Triangles named by their corners. Corners that are gone simply no longer appear. */
export interface Crushed {
  points: number[][];
  faces: number[][];
}
const neighbours = (faces: readonly (readonly number[])[], v: number): Set<number> => new Set(faces.filter((f) => f.includes(v)).flat().filter((w) => w !== v));
/**
 * Whether the two ends of an edge can be pushed together without changing the shape up to bending: their only common
 * neighbours are the corners opposite the edge (the link condition), and something is left afterwards.
 */
export function safeToCrush(faces: readonly (readonly number[])[], a: number, b: number): boolean {
  if (faces.length <= 4) return false;
  const [A, B] = [neighbours(faces, a), neighbours(faces, b)];
  const shared = [...A].filter((v) => B.has(v));
  const opposite = faces.filter((f) => f.includes(a) && f.includes(b)).map((f) => f.find((v) => v !== a && v !== b)!);
  return shared.length === opposite.length;
}
/** Pushes b into a. Triangles that become flat vanish; two that become the same are kept once. */
export function crushEdge(s: Crushed, a: number, b: number): Crushed {
  const seen = new Set<string>();
  const faces: number[][] = [];
  for (const f of s.faces) {
    const g = f.map((v) => (v === b ? a : v));
    if (new Set(g).size < 3) continue;
    const key = g.slice().sort((x, y) => x - y).join();
    if (seen.has(key)) continue;
    seen.add(key);
    faces.push(g);
  }
  const points = s.points.slice();
  points[a] = mix(s.points[a], s.points[b], 0.5);
  return { points, faces };
}
const length = (p: readonly Vec[], a: number, b: number) => norm(sub(p[a], p[b]));
/** Crushes short edges for as long as it is safe, up to a number of times. Says how many it did. */
export function crushMany(s: Crushed, times: number): { shape: Crushed; done: number } {
  let shape = s;
  let done = 0;
  while (done < times) {
    const edges = new Map<string, [number, number, number]>();
    for (const f of shape.faces) f.forEach((a, i) => {
      const b = f[(i + 1) % 3];
      if (a < b) edges.set(`${a},${b}`, [length(shape.points, a, b), a, b]);
      else if (!edges.has(`${b},${a}`)) edges.set(`${b},${a}`, [length(shape.points, a, b), b, a]);
    });
    const sorted = [...edges.values()].sort((x, y) => x[0] - y[0]);
    const batch = Math.max(1, Math.min(times - done, Math.floor(sorted.length / 24)));
    const touched = new Set<number>();
    let now = 0;
    for (const [, a, b] of sorted) {
      if (now >= batch) break;
      if (touched.has(a) || touched.has(b) || !safeToCrush(shape.faces, a, b)) continue;
      neighbours(shape.faces, b).forEach((v) => touched.add(v));
      touched.add(a);
      shape = crushEdge(shape, a, b);
      now++;
    }
    if (!now) break;
    done += now;
  }
  return { shape, done };
}
/** An edge that cannot be crushed without damage, if there is one. */
export function riskyEdge(s: Crushed): [number, number] | null {
  let best: [number, number] | null = null;
  let short = Infinity;
  for (const f of s.faces) for (let i = 0; i < 3; i++) {
    const [a, b] = [f[i], f[(i + 1) % 3]];
    const l = length(s.points, a, b);
    if (l < short && !safeToCrush(s.faces, a, b)) [short, best] = [l, [a, b]];
  }
  return best;
}
