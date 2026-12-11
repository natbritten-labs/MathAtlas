/**
 * Surfaces from polygons with labelled edges.
 *
 * A face is a polygon whose boundary is read anticlockwise as a word: each letter names an edge and
 * says which way its arrow points (a: along the reading direction, a⁻¹: against it). Two edges with
 * the same letter are glued so that their arrows match. A letter used once is left unglued and
 * becomes part of the boundary. This file parses such words, finds which corners are glued into the
 * same point, and reads off the Euler characteristic, orientability, the number of boundary circles
 * and the surface's name in the classification.
 */

export interface Letter {
  label: string;
  /** +1 when the arrow points along the anticlockwise reading direction, −1 against it. */
  e: 1 | -1;
}

export type Word = Letter[];

export const inverseLetter = (x: Letter): Letter => ({ label: x.label, e: (x.e === 1 ? -1 : 1) as 1 | -1 });

/** The inverse word: reversed, every letter inverted. */
export const inverseWord = (w: Word): Word => w.slice().reverse().map(inverseLetter);

/** Rotate a cyclic word so that position k comes first. */
export const rotate = (w: Word, k: number): Word => {
  const n = w.length;
  if (!n) return [];
  const s = ((k % n) + n) % n;
  return [...w.slice(s), ...w.slice(0, s)];
};

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';

/** A label for display: digits become subscripts, so a1 reads a₁. */
export const displayLabel = (label: string) => label.replace(/[0-9]/g, (d) => SUBSCRIPTS[Number(d)]);

function formatLetter(x: Letter): string {
  return x.e === 1 ? displayLabel(x.label) : `${displayLabel(x.label)}⁻¹`;
}

export function formatWord(w: Word): string {
  return w.length ? w.map(formatLetter).join('') : '∅';
}

export function formatFaces(faces: Word[]): string {
  return faces.map(formatWord).join(', ');
}

const MAX_EDGES = 24;

export type ParseResult = { ok: true; faces: Word[] } | { ok: false; error: string };

/**
 * Parse words such as "aba⁻¹b⁻¹", "a b a^-1 b^-1", "aba'b'" or "abAB" (a capital letter is the
 * inverse). Faces are separated by commas or semicolons. Letters may be followed by digits (a1, b2).
 */
export function parseFaces(input: string): ParseResult {
  const faces: Word[] = [];
  const parts = input.split(/[,;]/);
  for (const part of parts) {
    const s = part.replace(/\s+/g, '');
    if (!s) continue;
    const word: Word = [];
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (!/[A-Za-z]/.test(ch)) return { ok: false, error: `“${ch}” is not a letter. Use letters, with ⁻¹, ^-1 or ' for an inverse.` };
      let label = ch.toLowerCase();
      let e: 1 | -1 = ch === ch.toUpperCase() ? -1 : 1;
      i++;
      while (i < s.length && /[0-9₀-₉]/.test(s[i])) {
        label += SUBSCRIPTS.includes(s[i]) ? String(SUBSCRIPTS.indexOf(s[i])) : s[i];
        i++;
      }
      const rest = s.slice(i);
      const inv = rest.match(/^(⁻¹|\^-1|\^\(-1\)|\^{-1}|\^−1|'|’)/);
      if (inv) {
        e = e === 1 ? -1 : 1;
        i += inv[0].length;
      }
      word.push({ label, e });
    }
    faces.push(word);
  }
  if (!faces.length) return { ok: false, error: 'Type a word, such as aba⁻¹b⁻¹.' };
  const counts = letterCounts(faces);
  const total = faces.reduce((n, f) => n + f.length, 0);
  if (total > MAX_EDGES) return { ok: false, error: `Keep it to ${MAX_EDGES} edges or fewer.` };
  for (const [label, n] of counts) {
    if (n > 2) return { ok: false, error: `The letter ${label} appears ${n} times. Each edge can be glued to at most one other.` };
  }
  return { ok: true, faces };
}

export function letterCounts(faces: Word[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const f of faces) for (const x of f) counts.set(x.label, (counts.get(x.label) ?? 0) + 1);
  return counts;
}

/** Where each letter occurs: [face, position] pairs. */
function occurrences(faces: Word[]): Map<string, [number, number][]> {
  const occ = new Map<string, [number, number][]>();
  faces.forEach((f, fi) =>
    f.forEach((x, k) => {
      const list = occ.get(x.label) ?? [];
      list.push([fi, k]);
      occ.set(x.label, list);
    }),
  );
  return occ;
}

class UnionFind {
  parent: number[];
  constructor(n: number) {
    this.parent = Array.from({ length: n }, (_, i) => i);
  }
  find(i: number): number {
    while (this.parent[i] !== i) {
      this.parent[i] = this.parent[this.parent[i]];
      i = this.parent[i];
    }
    return i;
  }
  union(a: number, b: number) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent[Math.max(ra, rb)] = Math.min(ra, rb);
  }
}

/** Corner k of face f sits between edge k − 1 and edge k. Corner ids run through all faces. */
function cornerIds(faces: Word[]) {
  const offset: number[] = [];
  let n = 0;
  for (const f of faces) {
    offset.push(n);
    n += f.length;
  }
  const id = (fi: number, k: number) => offset[fi] + (((k % faces[fi].length) + faces[fi].length) % faces[fi].length);
  return { n, id };
}

/** The corners at the tail and head of a letter's arrow. */
function ends(faces: Word[], fi: number, k: number, id: (f: number, k: number) => number): [number, number] {
  const a = id(fi, k);
  const b = id(fi, k + 1);
  return faces[fi][k].e === 1 ? [a, b] : [b, a];
}

/**
 * Which corners become the same point. Returns, for each face, the class index (0, 1, 2, …,
 * numbered in order of first appearance) of each of its corners.
 */
export function vertexClasses(faces: Word[]): number[][] {
  const { n, id } = cornerIds(faces);
  const uf = new UnionFind(n);
  for (const list of occurrences(faces).values()) {
    if (list.length !== 2) continue;
    const [t1, h1] = ends(faces, list[0][0], list[0][1], id);
    const [t2, h2] = ends(faces, list[1][0], list[1][1], id);
    uf.union(t1, t2);
    uf.union(h1, h2);
  }
  const names = new Map<number, number>();
  return faces.map((f, fi) =>
    f.map((_, k) => {
      const r = uf.find(id(fi, k));
      if (!names.has(r)) names.set(r, names.size);
      return names.get(r)!;
    }),
  );
}

/** Faces linked by shared letters fall into pieces; returns the piece index of each face. */
function facePieces(faces: Word[]): number[] {
  const uf = new UnionFind(faces.length);
  for (const list of occurrences(faces).values()) if (list.length === 2) uf.union(list[0][0], list[1][0]);
  const names = new Map<number, number>();
  return faces.map((_, i) => {
    const r = uf.find(i);
    if (!names.has(r)) names.set(r, names.size);
    return names.get(r)!;
  });
}

/**
 * Orientability: can every face be given a sign (keep or flip its reading direction) so that each
 * glued pair of edges is read in opposite directions? A breadth-first 2-colouring of the faces.
 * Returns the signs found, or null and the letter that makes it impossible.
 */
function orientFaces(faces: Word[]): { signs: (1 | -1)[] | null; witness: string | null } {
  const signs: (1 | -1 | 0)[] = faces.map(() => 0);
  const occ = occurrences(faces);
  const pairsOf = new Map<number, { other: number; label: string; same: boolean }[]>();
  for (const [label, list] of occ) {
    if (list.length !== 2) continue;
    const [[f1, k1], [f2, k2]] = list;
    // The two faces need opposite reading directions on this edge: product sign·e must differ.
    const same = faces[f1][k1].e === faces[f2][k2].e;
    // If the exponents agree the faces need opposite signs; if they differ, equal signs.
    for (const [a, b] of [
      [f1, f2],
      [f2, f1],
    ]) {
      const list2 = pairsOf.get(a) ?? [];
      list2.push({ other: b, label, same });
      pairsOf.set(a, list2);
    }
  }
  for (let start = 0; start < faces.length; start++) {
    if (signs[start]) continue;
    signs[start] = 1;
    const queue = [start];
    while (queue.length) {
      const f = queue.shift()!;
      for (const { other, label, same } of pairsOf.get(f) ?? []) {
        const need = (same ? -signs[f] : signs[f]) as 1 | -1;
        if (!signs[other]) {
          signs[other] = need;
          queue.push(other);
        } else if (signs[other] !== need) {
          return { signs: null, witness: label };
        }
      }
    }
  }
  return { signs: signs as (1 | -1)[], witness: null };
}

export interface SurfaceAnalysis {
  V: number;
  E: number;
  F: number;
  chi: number;
  orientable: boolean;
  /** A letter whose gluing reverses orientation, when the surface is non-orientable. */
  twistedLetter: string | null;
  /** Number of boundary circles, made from unglued edges. */
  boundary: number;
  /** Number of separate pieces. */
  pieces: number;
  /** Orientable genus, or number of crosscaps when non-orientable (for one closed-up piece). */
  genus: number;
  name: string;
  /** The normal-form word of the closed surface obtained by capping every boundary circle. */
  normalForm: string;
}

/** The name of a connected surface from its Euler characteristic, orientability and boundary. */
export function classify(chi: number, orientable: boolean, boundary: number): { genus: number; name: string; normalForm: string } {
  const closedChi = chi + boundary;
  const genus = orientable ? (2 - closedChi) / 2 : 2 - closedChi;
  let base: string;
  let normalForm: string;
  if (orientable) {
    base = genus === 0 ? 'sphere' : genus === 1 ? 'torus' : `connected sum of ${genus} tori (genus ${genus})`;
    normalForm = genus === 0 ? 'aa⁻¹' : Array.from({ length: genus }, (_, i) => displayLabel(`a${i + 1}b${i + 1}a${i + 1}⁻¹b${i + 1}⁻¹`)).join('');
  } else {
    base = genus === 1 ? 'projective plane' : genus === 2 ? 'Klein bottle' : `connected sum of ${genus} projective planes`;
    normalForm = Array.from({ length: genus }, (_, i) => displayLabel(`a${i + 1}a${i + 1}`)).join('');
  }
  if (boundary === 0) return { genus, name: base, normalForm };
  let name: string;
  if (orientable && genus === 0) name = boundary === 1 ? 'disc' : boundary === 2 ? 'annulus (cylinder)' : boundary === 3 ? 'pair of pants (sphere with 3 holes)' : `sphere with ${boundary} holes`;
  else if (!orientable && genus === 1 && boundary === 1) name = 'Möbius band';
  else name = `${base} with ${boundary === 1 ? 'a hole' : `${boundary} holes`}`;
  return { genus, name, normalForm };
}

/** Everything that can be read from the words. */
export function analyse(faces: Word[]): SurfaceAnalysis {
  const classes = vertexClasses(faces);
  const V = new Set(classes.flat()).size;
  const counts = letterCounts(faces);
  const E = counts.size;
  const F = faces.length;
  const chi = V - E + F;
  const { signs, witness } = orientFaces(faces);
  const boundary = boundaryCircles(faces, classes);
  const pieces = new Set(facePieces(faces)).size;
  const { genus, name, normalForm } = classify(chi, signs !== null, boundary);
  return {
    V,
    E,
    F,
    chi,
    orientable: signs !== null,
    twistedLetter: witness,
    boundary,
    pieces,
    genus,
    name: pieces > 1 ? `${pieces} separate pieces` : name,
    normalForm,
  };
}

/**
 * Boundary circles: the unglued edges join vertex classes, and at every boundary point exactly two
 * unglued edge-ends meet, so the unglued edges form disjoint circles. Count them as components.
 */
function boundaryCircles(faces: Word[], classes = vertexClasses(faces)): number {
  const counts = letterCounts(faces);
  const V = new Set(classes.flat()).size;
  const uf = new UnionFind(V);
  const touched = new Set<number>();
  faces.forEach((f, fi) =>
    f.forEach((x, k) => {
      if (counts.get(x.label) !== 1) return;
      const a = classes[fi][k];
      const b = classes[fi][(k + 1) % f.length];
      uf.union(a, b);
      touched.add(a);
      touched.add(b);
    }),
  );
  return new Set([...touched].map((v) => uf.find(v))).size;
}
