/**
 * Closed surfaces from gluing words, for the Poincaré Conjecture demos.
 *
 * Label the edges of a polygon with letters, each letter on exactly two edges, with an arrow; glue
 * the edges with the same letter so that the arrows match. The word read round the boundary — for
 * example aba⁻¹b⁻¹ for the torus — describes the surface completely. From it we read:
 *   - V, E, F after gluing (vertices that end up identified are counted once), and the Euler
 *     characteristic χ = V − E + F;
 *   - orientability (the surface is orientable exactly when every letter appears once each way);
 *   - which surface it is, by the classification theorem: a sphere, a connected sum of g tori, or a
 *     connected sum of k projective planes (χ = 2 − 2g or 2 − k);
 *   - a presentation of the fundamental group: generators are the edge letters off a spanning tree of
 *     the glued vertices, and the single relator is the boundary word.
 */

import { abelianise, formatAbelian, type Presentation, type Word } from './groups';

export interface EdgeLabel {
  letter: string;
  /** +1 if the arrow points along the boundary direction, −1 if against. */
  dir: 1 | -1;
}

/**
 * Parse a gluing word such as "aba⁻¹b⁻¹", "a b a' b'" or "abAB" (capital letter = reversed edge).
 * Each letter must appear exactly twice.
 */
export function parseSurfaceWord(text: string): { edges: EdgeLabel[] } | { error: string } {
  const s = text.replace(/⁻¹/g, "'").replace(/\^-1/g, "'").replace(/\s+/g, '');
  const edges: EdgeLabel[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (!/[a-zA-Z]/.test(c)) return { error: `“${c}” is not a letter (position ${i + 1})` };
    let dir: 1 | -1 = c === c.toLowerCase() ? 1 : -1;
    if (s[i + 1] === "'") {
      dir = dir === 1 ? -1 : 1;
      i++;
    }
    edges.push({ letter: c.toLowerCase(), dir });
  }
  if (edges.length === 0) return { error: 'the word is empty' };
  const counts = new Map<string, number>();
  for (const e of edges) counts.set(e.letter, (counts.get(e.letter) ?? 0) + 1);
  for (const [l, n] of counts) if (n !== 2) return { error: `“${l}” appears ${n === 1 ? 'once' : `${n} times`}; each letter must appear exactly twice` };
  return { edges };
}

/** The word written with ⁻¹ for reversed edges. */
export function formatSurfaceWord(edges: readonly EdgeLabel[]): string {
  return edges.map((e) => (e.dir === 1 ? e.letter : `${e.letter}⁻¹`)).join('');
}

export interface SurfaceInfo {
  vertices: number;
  edges: number;
  faces: number;
  euler: number;
  orientable: boolean;
  /** Genus for an orientable surface (number of handles), or number of cross-caps otherwise. */
  genus: number;
  /** "sphere", "torus", "genus-2 surface", "projective plane", "Klein bottle", "3 cross-caps". */
  name: string;
  /** Which corner of the polygon each glued vertex class contains (corner i sits before edge i). */
  vertexClass: number[];
  /** A presentation of the fundamental group. */
  pi1: Presentation;
  /** The first homology group, written out ("ℤ²", "ℤ ⊕ ℤ/2"). */
  homology: string;
}

/** Everything the gluing word tells us about the surface. */
export function analyseSurface(edges: readonly EdgeLabel[]): SurfaceInfo {
  const k = edges.length;
  // Corner i is the start of edge i (and the end of edge i − 1). Edge i runs from corner i to corner i + 1;
  // its arrow goes start → end when dir = +1, end → start when dir = −1.
  const parent = Array.from({ length: k }, (_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const union = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[Math.max(ra, rb)] = Math.min(ra, rb);
  };
  const tail = (i: number) => (edges[i].dir === 1 ? i : (i + 1) % k);
  const head = (i: number) => (edges[i].dir === 1 ? (i + 1) % k : i);
  const byLetter = new Map<string, number[]>();
  edges.forEach((e, i) => byLetter.set(e.letter, [...(byLetter.get(e.letter) ?? []), i]));
  for (const [i, j] of byLetter.values()) {
    union(tail(i), tail(j));
    union(head(i), head(j));
  }
  const roots = [...new Set(Array.from({ length: k }, (_, i) => find(i)))].sort((a, b) => a - b);
  const vertexClass = Array.from({ length: k }, (_, i) => roots.indexOf(find(i)));
  const V = roots.length;
  const E = k / 2;
  const F = 1;
  const euler = V - E + F;
  const orientable = [...byLetter.values()].every(([i, j]) => edges[i].dir !== edges[j].dir);
  const genus = orientable ? (2 - euler) / 2 : 2 - euler;
  const name = orientable
    ? genus === 0
      ? 'sphere'
      : genus === 1
        ? 'torus'
        : `genus-${genus} surface`
    : genus === 1
      ? 'projective plane'
      : genus === 2
        ? 'Klein bottle'
        : `${genus} cross-caps`;

  // Fundamental group: letters are edges of a graph on the V glued vertices; a spanning tree's
  // edges become trivial, the rest generate, and the boundary word is the one relator.
  const letters = [...byLetter.keys()];
  const vp = Array.from({ length: V }, (_, i) => i);
  const vfind = (x: number): number => (vp[x] === x ? x : (vp[x] = vfind(vp[x])));
  const tree = new Set<string>();
  for (const l of letters) {
    const i = byLetter.get(l)![0];
    const a = vfind(vertexClass[tail(i)]);
    const b = vfind(vertexClass[head(i)]);
    if (a !== b) {
      vp[a] = b;
      tree.add(l);
    }
  }
  const gens = letters.filter((l) => !tree.has(l));
  const relator: Word = [];
  for (const e of edges) {
    const g = gens.indexOf(e.letter);
    if (g >= 0) relator.push(e.dir * (g + 1));
  }
  const pi1: Presentation = { generators: gens, relators: relator.length ? [relator] : [] };
  return { vertices: V, edges: E, faces: F, euler, orientable, genus, name, vertexClass, pi1, homology: formatAbelian(abelianise(pi1)) };
}

/** The standard word for a classified surface: a⁻¹… normal forms. */
export function normalForm(orientable: boolean, genus: number): string {
  if (orientable) {
    if (genus === 0) return 'aa⁻¹';
    const parts: string[] = [];
    const letters = 'abcdefghijklmnopqrstuvwxyz';
    for (let i = 0; i < genus; i++) {
      const x = letters[2 * i];
      const y = letters[2 * i + 1];
      parts.push(`${x}${y}${x}⁻¹${y}⁻¹`);
    }
    return parts.join('');
  }
  return 'abcdefghijklmnopqrstuvwxyz'
    .slice(0, genus)
    .split('')
    .map((x) => x + x)
    .join('');
}
