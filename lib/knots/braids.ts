/**
 * Braids and their closures.
 *
 * A braid on n strands is a word in the generators σ₁, …, σₙ₋₁ and their inverses, written as signed
 * integers: 2 is σ₂, −2 is σ₂⁻¹. In σᵢ the strand in position i crosses over the strand in position
 * i + 1 as both move up the page, giving a right-handed (+1) crossing. Joining the top of each strand
 * to its bottom (the closure) gives a knot or link, and Alexander's theorem (1923) says every link
 * arises this way. Markov's theorem (1936) says two braids close to the same link exactly when they
 * are related by conjugation and stabilisation.
 */
import { type Diagram, type Quad, canonical } from './diagram';

export type BraidWord = readonly number[];

/** Number of strands needed by a word (at least `min`). */
export const strandsOf = (w: BraidWord, min = 1) => Math.max(min, ...w.map((g) => Math.abs(g) + 1));

/** The PD code of the closure of a braid. */
export function braidClosure(w: BraidWord, strands = strandsOf(w)): Diagram {
  let next = 1;
  const bottom = Array.from({ length: strands }, () => next++);
  const cur = bottom.slice();
  const x: Quad[] = [];
  const sign: (1 | -1)[] = [];
  for (const g of w) {
    const i = Math.abs(g) - 1;
    if (i < 0 || i >= strands - 1) throw new Error(`σ${Math.abs(g)} needs more than ${strands} strands`);
    const l = cur[i];
    const r = cur[i + 1];
    const lOut = next++;
    const rOut = next++;
    // Strand A runs from bottom-left (l) to top-right (rOut); strand B from bottom-right (r) to top-left (lOut).
    // Counterclockwise from bottom-left: l, r, rOut, lOut.
    if (g > 0) {
      // A over B: B is the under-strand, from r to lOut.
      x.push([r, rOut, lOut, l]);
      sign.push(1);
    } else {
      x.push([l, r, rOut, lOut]);
      sign.push(-1);
    }
    cur[i] = lOut;
    cur[i + 1] = rOut;
  }
  // Close up: the top label at each position is the bottom label there.
  const rename = new Map<number, number>();
  let loops = 0;
  for (let k = 0; k < strands; k++) {
    if (cur[k] === bottom[k]) loops++; // a strand that never crosses anything
    else rename.set(cur[k], bottom[k]);
  }
  const closed = x.map((q) => q.map((e) => rename.get(e) ?? e) as unknown as Quad);
  return canonical({ x: closed, sign, loops: closed.length ? loops : Math.max(loops, 1) });
}

/** The permutation a braid induces on strand positions (bottom position → top position). */
export function braidPermutation(w: BraidWord, strands = strandsOf(w)): number[] {
  const at = Array.from({ length: strands }, (_, i) => i); // at[pos] = strand
  for (const g of w) {
    const i = Math.abs(g) - 1;
    [at[i], at[i + 1]] = [at[i + 1], at[i]];
  }
  const perm = new Array(strands);
  at.forEach((strand, pos) => (perm[strand] = pos));
  return perm;
}

/** Number of components of the closure: cycles of the permutation. */
export function closureComponents(w: BraidWord, strands = strandsOf(w)): number {
  const p = braidPermutation(w, strands);
  const seen = new Array(strands).fill(false);
  let c = 0;
  for (let i = 0; i < strands; i++) {
    if (seen[i]) continue;
    c++;
    for (let j = i; !seen[j]; j = p[j]) seen[j] = true;
  }
  return c;
}

// ---------------------------------------------------------------------------
// Braid relations
// ---------------------------------------------------------------------------

/** Cancels adjacent σᵢσᵢ⁻¹ pairs. */
export function freeReduce(w: BraidWord): number[] {
  const out: number[] = [];
  for (const g of w) {
    if (out.length && out[out.length - 1] === -g) out.pop();
    else out.push(g);
  }
  return out;
}

export interface BraidMove {
  kind: 'cancel' | 'commute' | 'braid' | 'conjugate' | 'stabilise' | 'destabilise';
  at: number;
  result: number[];
}

/** All single relation moves available at each position of a word (not conjugation or stabilisation). */
export function relationMoves(w: BraidWord): BraidMove[] {
  const out: BraidMove[] = [];
  for (let k = 0; k + 1 < w.length; k++) {
    const a = w[k], b = w[k + 1];
    if (a === -b) out.push({ kind: 'cancel', at: k, result: [...w.slice(0, k), ...w.slice(k + 2)] });
    if (Math.abs(Math.abs(a) - Math.abs(b)) >= 2) out.push({ kind: 'commute', at: k, result: [...w.slice(0, k), b, a, ...w.slice(k + 2)] });
    if (k + 2 < w.length) {
      const c = w[k + 2];
      // σᵢσⱼσᵢ = σⱼσᵢσⱼ for |i − j| = 1, all with the same sign.
      if (a === c && Math.abs(Math.abs(a) - Math.abs(b)) === 1 && Math.sign(a) === Math.sign(b)) {
        out.push({ kind: 'braid', at: k, result: [...w.slice(0, k), b, a, b, ...w.slice(k + 3)] });
      }
    }
  }
  return out;
}

/** Conjugate by moving the last letter to the front (same closure). */
export const conjugate = (w: BraidWord): number[] => (w.length ? [w[w.length - 1], ...w.slice(0, -1)] : []);

/** Markov stabilisation: add a new strand and the letter σₙ^(±1) (same closure, one more crossing). */
export function stabilise(w: BraidWord, strands: number, positive = true): { word: number[]; strands: number } {
  return { word: [...w, positive ? strands : -strands], strands: strands + 1 };
}

/** Formats a word as σ₁σ₂⁻¹σ₁…, with powers grouped. */
export function formatBraid(w: BraidWord): string {
  if (!w.length) return 'the empty braid';
  const SUB = '₀₁₂₃₄₅₆₇₈₉';
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const sub = (n: number) => String(n).split('').map((c) => SUB[Number(c)]).join('');
  const sup = (n: number) => String(n).split('').map((c) => SUP[Number(c)]).join('');
  const parts: string[] = [];
  for (let k = 0; k < w.length; ) {
    let j = k;
    while (j < w.length && w[j] === w[k]) j++;
    const run = j - k;
    const g = w[k];
    const power = g > 0 ? (run > 1 ? sup(run) : '') : `⁻${run > 1 ? sup(run) : '¹'}`;
    parts.push(`σ${sub(Math.abs(g))}${power}`);
    k = j;
  }
  return parts.join('');
}

// ---------------------------------------------------------------------------
// Seifert matrix of a braid closure
// ---------------------------------------------------------------------------

export interface BraidSeifert {
  /** Seifert matrix V, V[a][b] = lk(γa, γb⁺). */
  V: number[][];
  /** Each generator γ runs through two consecutive bands at the same position: [band k1, band k2, index i]. */
  generators: [number, number, number][];
}

/**
 * Seifert's algorithm on a braid closure gives n stacked discs joined by one half-twisted band per
 * letter. Between two consecutive bands at the same position i there is a loop on the surface (up
 * through one band, down through the next); these loops generate its first homology. V records how
 * each loop links the others pushed off the surface. The formula below is checked against KnotInfo's
 * Alexander polynomials and signatures for every knot in the table.
 */
export function braidSeifertMatrix(w: BraidWord): BraidSeifert {
  const generators: [number, number, number][] = [];
  const lastAt = new Map<number, number>();
  w.forEach((g, k) => {
    const i = Math.abs(g);
    if (lastAt.has(i)) generators.push([lastAt.get(i)!, k, i]);
    lastAt.set(i, k);
  });
  generators.sort((p, q) => p[0] - q[0]);
  const m = generators.length;
  const V = Array.from({ length: m }, () => new Array(m).fill(0));
  for (let a = 0; a < m; a++) {
    const [s1, e1, i1] = generators[a];
    V[a][a] = -(Math.sign(w[s1]) + Math.sign(w[e1])) / 2;
    for (let b = a + 1; b < m; b++) {
      const [s2, e2, i2] = generators[b];
      if (i1 === i2) {
        if (e1 === s2) {
          if (w[s2] > 0) V[a][b] = 1;
          else V[b][a] = -1;
        }
        continue;
      }
      // Generators at neighbouring positions that interleave: s1 < s2 < e1 < e2.
      if (Math.abs(i1 - i2) !== 1 || !(s1 < s2 && s2 < e1 && e1 < e2)) continue;
      if (i1 === i2 + 1) V[b][a] = -1;
      else V[a][b] = 1;
    }
  }
  return { V, generators };
}
