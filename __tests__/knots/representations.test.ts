import { describe, expect, it } from 'vitest';
import { braidClosure } from '@/lib/knots/braids';
import { countColourings } from '@/lib/knots/colourings';
import { mirror } from '@/lib/knots/diagram';
import type { Diagram } from '@/lib/knots/diagram';
import { A4, A5, type FiniteGroup, GROUPS, S3, S4, S5, generatedOrder, wirtinger } from '@/lib/knots/group';
import { conjugacyClasses, countHomomorphisms } from '@/lib/knots/representations';
import { diagramOf, findKnot, knotsTo10 } from '@/lib/knots/table';

/**
 * A plain reference search, with none of countHomomorphisms's savings: try every image of the first
 * generator, propagate the relations, and branch on the first unknown generator, which must go into
 * the same conjugacy class.
 */
function plainCount(d: Diagram, G: FiniteGroup) {
  const { generators, relations } = wirtinger(d);
  const conj = (o: number, a: number, s: 1 | -1) => (s === 1 ? G.mul[G.mul[o][a]][G.inv[o]] : G.mul[G.mul[G.inv[o]][a]][o]);
  const classOf = (g: number) => [...new Set(G.elements.map((_, h) => G.mul[G.mul[h][g]][G.inv[h]]))];
  let homomorphisms = 0, onto = 0, nonAbelian = 0;
  const propagate = (img: number[]): boolean => {
    for (let changed = true; changed; ) {
      changed = false;
      for (const r of relations) {
        const o = img[r.o], a = img[r.a], b = img[r.b];
        if (o < 0) continue;
        if (a >= 0) {
          const v = conj(o, a, r.sign);
          if (b >= 0 && b !== v) return false;
          if (b < 0) [img[r.b], changed] = [v, true];
        } else if (b >= 0) [img[r.a], changed] = [conj(o, b, r.sign === 1 ? -1 : 1), true];
      }
    }
    return true;
  };
  const search = (img: number[], cls: number[]) => {
    if (!propagate(img)) return;
    const free = img.indexOf(-1);
    if (free < 0) {
      homomorphisms++;
      const distinct = [...new Set(img)];
      if (distinct.length > 1) nonAbelian++;
      if (generatedOrder(G, distinct) === G.elements.length) onto++;
      return;
    }
    for (const g of cls) search(img.map((x, i) => (i === free ? g : x)), cls);
  };
  for (let g = 0; g < G.elements.length; g++) search([g, ...new Array(generators - 1).fill(-1)], classOf(g));
  return { homomorphisms, onto, nonAbelian };
}

const knots = knotsTo10().filter((k) => k.crossings > 0);
const counts = (d: Parameters<typeof countHomomorphisms>[0]) => GROUPS.map((G) => countHomomorphisms(d, G));

describe('conjugacy classes', () => {
  it('have the known sizes', () => {
    const sizes = (G: typeof S3) => conjugacyClasses(G).map((c) => c.length).sort((a, b) => a - b);
    expect(sizes(S3)).toEqual([1, 2, 3]);
    expect(sizes(A4)).toEqual([1, 3, 4, 4]);
    expect(sizes(S4)).toEqual([1, 3, 6, 6, 8]);
    expect(sizes(A5)).toEqual([1, 12, 12, 15, 20]);
    expect(sizes(S5)).toEqual([1, 10, 15, 20, 20, 24, 30]);
  });
});

describe('counting homomorphisms', () => {
  it('agrees with a plain search up to 8 crossings', () => {
    for (const k of knots.filter((k) => k.crossings <= 8)) {
      const d = diagramOf(k);
      for (const G of [S3, A4, S4, A5]) {
        const fast = countHomomorphisms(d, G);
        const slow = plainCount(d, G);
        expect(fast.complete).toBe(true);
        expect([fast.homomorphisms, fast.onto, fast.nonAbelian], `${k.name} ${G.name}`).toEqual([slow.homomorphisms, slow.onto, slow.nonAbelian]);
      }
    }
  });

  it('finishes within the default budget for every knot to 10 crossings, and the abelian part is |G|', () => {
    for (const k of knots) {
      for (const c of counts(diagramOf(k))) expect(c.complete).toBe(true);
      const cs = counts(diagramOf(k));
      GROUPS.forEach((G, i) => expect(cs[i].homomorphisms - cs[i].nonAbelian).toBe(G.elements.length));
    }
  });

  it('non-abelian maps to S3 are the non-trivial 3-colourings', () => {
    for (const k of knots) {
      const d = diagramOf(k);
      expect(countHomomorphisms(d, S3).nonAbelian, k.name).toBe(countColourings(d, 3) - 3);
    }
  });

  it('are invariants: KnotInfo braid closures and mirror images give the same counts', () => {
    for (const k of knots) {
      const want = counts(diagramOf(k)).map((c) => c.homomorphisms);
      expect(counts(braidClosure(k.braid)).map((c) => c.homomorphisms), k.name).toEqual(want);
      expect(counts(mirror(diagramOf(k))).map((c) => c.homomorphisms), k.name).toEqual(want);
    }
  });

  it('separate knots that share their HOMFLY-PT polynomial', () => {
    const a = counts(diagramOf(findKnot('8_16')!)), b = counts(diagramOf(findKnot('10_156')!));
    expect(a[3].homomorphisms).toBe(300);
    expect(b[3].homomorphisms).toBe(420);
  });

  it('gives onto maps with an example that satisfies the relations', () => {
    const d = diagramOf(findKnot('5_2')!);
    const c = countHomomorphisms(d, A5);
    expect(c.onto).toBe(120);
    const img = c.example!;
    for (const r of wirtinger(d).relations) {
      const o = img[r.o], a = img[r.a];
      const v = r.sign === 1 ? A5.mul[A5.mul[o][a]][A5.inv[o]] : A5.mul[A5.mul[A5.inv[o]][a]][o];
      expect(img[r.b]).toBe(v);
    }
  });

  it('stops honestly at the budget', () => {
    const c = countHomomorphisms(diagramOf(findKnot('10_123')!), S5, 50);
    expect(c.complete).toBe(false);
  });
});
