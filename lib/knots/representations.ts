/**
 * Counting homomorphisms from a knot group to a small finite group, quickly enough to run on every
 * click. A homomorphism is fixed by where it sends the Wirtinger generators, and the relations let
 * the images propagate along the knot. Two savings make the search fast on the whole table (the
 * tests check it against a plain search over all assignments):
 *
 *  - Conjugating a homomorphism by an element of G gives another one, so the count with the first
 *    generator sent to g is the same for every g in a conjugacy class. Only one element per class is
 *    tried, and its count is multiplied by the size of the class.
 *  - After each choice the relations are propagated, and the next generator to choose is one that is
 *    the over-arc of a crossing whose under-arc is already known, so that choosing it determines more
 *    generators straight away. Following the knot this way, only about as many generators as the
 *    bridge number are ever free.
 *
 * Wirtinger generators of a knot are all conjugate, so every generator is sent into the class of the
 * first. Links are not handled.
 */
import { componentCount, type Diagram } from './diagram';
import { type FiniteGroup, generatedOrder, wirtinger } from './group';

export interface HomCount {
  /** All homomorphisms from the knot group to G, the abelian ones included. */
  homomorphisms: number;
  /** Those onto G. */
  onto: number;
  /** Those with non-abelian image. */
  nonAbelian: number;
  /** Images of the generators under one onto homomorphism, if there is one. */
  example: number[] | null;
  /** False if the search stopped at the budget; the counts are then lower bounds. */
  complete: boolean;
  /** Search steps used. */
  work: number;
}

/** The conjugacy classes of G, as lists of element indices (the identity's class first). */
export function conjugacyClasses(G: FiniteGroup): number[][] {
  const seen = new Set<number>();
  const out: number[][] = [];
  for (let g = 0; g < G.elements.length; g++) {
    if (seen.has(g)) continue;
    const cls = new Set<number>();
    for (let h = 0; h < G.elements.length; h++) cls.add(G.mul[G.mul[h][g]][G.inv[h]]);
    for (const c of cls) seen.add(c);
    out.push([...cls].sort((a, b) => a - b));
  }
  return out;
}

export function countHomomorphisms(d: Diagram, G: FiniteGroup, budget = 2_000_000): HomCount {
  if (componentCount(d) !== 1) throw new Error('countHomomorphisms works for knots (one component).');
  const { generators: n, relations } = wirtinger(d);
  const order = G.elements.length;
  const conj = (o: number, a: number, s: 1 | -1) => (s === 1 ? G.mul[G.mul[o][a]][G.inv[o]] : G.mul[G.mul[G.inv[o]][a]][o]);
  let work = 0;
  let stopped = false;

  const propagate = (img: number[]): boolean => {
    let changed = true;
    while (changed) {
      changed = false;
      for (const r of relations) {
        const o = img[r.o], a = img[r.a], b = img[r.b];
        if (o < 0) continue;
        if (a >= 0) {
          const v = conj(o, a, r.sign);
          if (b >= 0) {
            if (b !== v) return false;
          } else {
            img[r.b] = v;
            changed = true;
          }
        } else if (b >= 0) {
          img[r.a] = conj(o, b, r.sign === 1 ? -1 : 1);
          changed = true;
        }
      }
    }
    return true;
  };

  // The next generator to choose: an unknown over-arc at a crossing with a known under-arc if there
  // is one (choosing it fixes the other under-arc), otherwise the first unknown generator.
  const nextFree = (img: number[]): number => {
    let first = -1;
    for (const r of relations) {
      if (img[r.o] < 0 && (img[r.a] >= 0) !== (img[r.b] >= 0)) return r.o;
    }
    for (let i = 0; i < n; i++) if (img[i] < 0) return (first = i);
    return first;
  };

  const classes = conjugacyClasses(G);
  let homs = 0, onto = 0, nonAbelian = 0;
  let example: number[] | null = null;
  for (const cls of classes) {
    let h = 0, on = 0, na = 0;
    const search = (img: number[]) => {
      if (stopped) return;
      if (++work > budget) {
        stopped = true;
        return;
      }
      if (!propagate(img)) return;
      const free = nextFree(img);
      if (free < 0) {
        h++;
        const distinct = [...new Set(img)];
        if (distinct.length > 1) na++;
        if (generatedOrder(G, distinct) === order) {
          on++;
          if (!example) example = img.slice();
        }
        return;
      }
      for (const g of cls) {
        const next = img.slice();
        next[free] = g;
        search(next);
      }
    };
    const img = new Array(n).fill(-1);
    img[0] = cls[0];
    search(img);
    homs += h * cls.length;
    onto += on * cls.length;
    nonAbelian += na * cls.length;
  }
  return { homomorphisms: homs, onto, nonAbelian, example, complete: !stopped, work };
}
