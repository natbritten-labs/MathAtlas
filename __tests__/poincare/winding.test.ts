import { describe, expect, it } from 'vitest';
import { exponentSums, reduce } from '@/lib/poincare/groups';
import { parseSurfaceWord } from '@/lib/poincare/surfaces';
import {
  composeLoops,
  cutWord,
  foldToSquare,
  loopFromWord,
  polarHomotopy,
  reductionPartners,
  straightenPath,
  surfaceGroup,
  torusClass,
  windingNumber,
  type Point,
} from '@/lib/poincare/winding';
import { seededRng } from '@/lib/crypto/random';

const O: Point = { x: 0, y: 0 };

/** A circle of radius r about c, traversed k times (anticlockwise for k > 0), starting and ending at angle a0. */
function circle(c: Point, r: number, k: number, a0 = 0, steps = 60): Point[] {
  const n = Math.max(1, Math.abs(k)) * steps;
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + (2 * Math.PI * k * i) / n;
    return { x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) };
  });
}

const wind = (path: Point[], c: Point) => {
  const w = windingNumber(path, c);
  if ('error' in w) throw new Error(w.error);
  return w.winding;
};

const PUNCTURES: Point[] = [
  { x: -1.5, y: 0 },
  { x: 1.5, y: 0 },
];
const BASE: Point = { x: 0, y: -2 };

describe('winding numbers', () => {
  it('counts a circle traversed k times, with sign', () => {
    for (let k = -4; k <= 4; k++) expect(wind(circle(O, 1, k, 0.3), O)).toBe(k);
  });

  it('is zero round a point outside the loop', () => {
    expect(wind(circle({ x: 5, y: 0 }, 1, 3), O)).toBe(0);
  });

  it('gives +1 and −1 round the two lobes of a figure eight', () => {
    // Lemniscate of Gerono as traced here the right lobe goes clockwise and the left anticlockwise.
    const eight = Array.from({ length: 400 }, (_, i) => {
      const t = (2 * Math.PI * i) / 400;
      return { x: Math.sin(t), y: Math.sin(t) * Math.cos(t) };
    });
    expect(wind(eight, { x: 0.6, y: 0 })).toBe(-1);
    expect(wind(eight, { x: -0.6, y: 0 })).toBe(1);
    expect(wind(eight, { x: 0, y: 2 })).toBe(0);
  });

  it('does not change under small random perturbations', () => {
    const rng = seededRng(7);
    for (let trial = 0; trial < 30; trial++) {
      const k = Math.floor(rng() * 7) - 3;
      const loop = circle(O, 1, k, rng() * 6).map((p) => ({ x: p.x + (rng() - 0.5) * 0.4, y: p.y + (rng() - 0.5) * 0.4 }));
      expect(wind(loop, O)).toBe(k);
    }
  });

  it('reports an error when the curve passes through the point, or is empty', () => {
    const through = [
      { x: -1, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
    ];
    expect('error' in windingNumber(through, O)).toBe(true);
    expect('error' in windingNumber(circle(O, 1, 1), { x: 1, y: 0 }, 0.05)).toBe(true);
    expect('error' in windingNumber([], O)).toBe(true);
    expect('error' in windingNumber([{ x: NaN, y: 0 }], O)).toBe(true);
    // A loop of zero length away from the point winds zero times.
    expect(wind([{ x: 1, y: 1 }], O)).toBe(0);
  });

  it('adds when loops are composed', () => {
    const base = { x: 2, y: 0 };
    const twice = circle(O, 2, 2);
    const back = circle(O, 2, -3);
    expect(base.x).toBeCloseTo(twice[0].x);
    expect(wind(composeLoops(twice, back), O)).toBe(-1);
    expect(wind(composeLoops([], back), O)).toBe(-3);
  });
});

describe('words from cut crossings', () => {
  const read = (path: Point[]) => {
    const r = cutWord(path, PUNCTURES);
    if ('error' in r) throw new Error(r.error);
    return r;
  };

  it('reads back the word a loop was built from', () => {
    const words = [[1], [2], [-1], [1, 2], [2, 1], [1, 2, -1, -2], [1, 1, -2, 1], [1, -1], [2, -2, 1, 2, -2]];
    for (const w of words) {
      const r = read(loopFromWord(w, PUNCTURES, BASE));
      expect(r.letters).toEqual(w);
      expect(r.reduced).toEqual(reduce(w));
    }
  });

  it('reads back random words, and the exponent sums are the winding numbers', () => {
    const rng = seededRng(42);
    for (let trial = 0; trial < 40; trial++) {
      const len = Math.floor(rng() * 8);
      const w = Array.from({ length: len }, () => (rng() < 0.5 ? 1 : 2) * (rng() < 0.5 ? 1 : -1));
      const loop = loopFromWord(w, PUNCTURES, BASE).map((p, i, all) =>
        i === 0 || i === all.length - 1 ? p : { x: p.x + (rng() - 0.5) * 0.05, y: p.y + (rng() - 0.5) * 0.05 },
      );
      const r = read(loop);
      expect(r.reduced).toEqual(reduce(w));
      const sums = exponentSums({ generators: ['a', 'b'], relators: [r.letters] })[0];
      expect(wind(loop, PUNCTURES[0])).toBe(sums[0]);
      expect(wind(loop, PUNCTURES[1])).toBe(sums[1]);
    }
  });

  it('does not reduce the commutator aba⁻¹b⁻¹ to 1, though both winding numbers are 0', () => {
    const loop = loopFromWord([1, 2, -1, -2], PUNCTURES, BASE);
    expect(read(loop).reduced).toEqual([1, 2, -1, -2]);
    expect(wind(loop, PUNCTURES[0])).toBe(0);
    expect(wind(loop, PUNCTURES[1])).toBe(0);
    // ab and ba are different elements.
    expect(read(loopFromWord([1, 2], PUNCTURES, BASE)).reduced).not.toEqual(read(loopFromWord([2, 1], PUNCTURES, BASE)).reduced);
  });

  it('orders crossings along the loop and counts a crossing through a vertex once', () => {
    const r = read(loopFromWord([1, 2, -1], PUNCTURES, BASE));
    for (let i = 1; i < r.crossings.length; i++) expect(r.crossings[i].distance).toBeGreaterThan(r.crossings[i - 1].distance);
    // A square round puncture a with a vertex exactly on the cut.
    const square = [
      { x: -1, y: -1 },
      { x: -1, y: 1 },
      { x: -1.5, y: 1 },
      { x: -2, y: 1 },
      { x: -2, y: -1 },
    ];
    expect(read(square).letters).toEqual([1]);
  });

  it('reports an error when the loop hits a puncture', () => {
    const r = cutWord(
      [
        { x: 0, y: -2 },
        { x: 1.5, y: 0 },
        { x: 2, y: -2 },
      ],
      PUNCTURES,
    );
    expect('error' in r).toBe(true);
  });

  it('pairs cancelling letters exactly as free reduction does', () => {
    const rng = seededRng(3);
    for (let trial = 0; trial < 50; trial++) {
      const w = Array.from({ length: Math.floor(rng() * 12) }, () => (rng() < 0.5 ? 1 : 2) * (rng() < 0.5 ? 1 : -1));
      const partner = reductionPartners(w);
      expect(w.filter((_, i) => partner[i] < 0)).toEqual(reduce(w));
      partner.forEach((j, i) => {
        if (j >= 0) {
          expect(partner[j]).toBe(i);
          expect(w[j]).toBe(-w[i]);
        }
      });
    }
  });
});

describe('deforming a loop round one puncture', () => {
  it('keeps the winding number at every stage and ends at the standard loop', () => {
    const rng = seededRng(11);
    for (const k of [-2, -1, 0, 1, 3]) {
      const base = { x: 1.5, y: -1.5 };
      const r0 = Math.hypot(base.x, base.y);
      const a0 = Math.atan2(base.y, base.x);
      const raw = circle(O, r0, k, a0).map((p, i, all) =>
        i === 0 || i === all.length - 1 ? base : { x: p.x + (rng() - 0.5) * 0.6, y: p.y + (rng() - 0.5) * 0.6 },
      );
      const h = polarHomotopy(raw, O);
      if ('error' in h) throw new Error(h.error);
      expect(h.winding).toBe(k);
      for (const s of [0, 0.25, 0.5, 0.75, 1]) {
        const loop = h.at(s);
        expect(wind(loop, O)).toBe(k);
        expect(loop[0].x).toBeCloseTo(base.x, 9);
        expect(loop[loop.length - 1].y).toBeCloseTo(base.y, 9);
        expect(Math.min(...loop.map((p) => Math.hypot(p.x, p.y)))).toBeGreaterThan(0.1);
      }
      if (k === 0) for (const p of h.at(1)) expect(Math.hypot(p.x - base.x, p.y - base.y)).toBeLessThan(1e-9);
    }
  });

  it('starts from the drawn loop itself', () => {
    const loop = circle(O, 2, 1);
    const h = polarHomotopy(loop, O);
    if ('error' in h) throw new Error(h.error);
    const first = h.at(0);
    for (const p of first) expect(Math.hypot(p.x, p.y)).toBeCloseTo(2, 9);
  });

  it('refuses a loop through the puncture', () => {
    expect('error' in polarHomotopy([{ x: -1, y: 0 }, { x: 1, y: 0 }], O)).toBe(true);
  });
});

describe('loops on the torus', () => {
  const path = (...xy: [number, number][]) => xy.map(([x, y]) => ({ x, y }));
  const cls = (p: Point[]) => {
    const c = torusClass(p);
    if ('error' in c) throw new Error(c.error);
    return c;
  };

  it('finds (p, q) from the covering path, and the commutator is trivial', () => {
    expect(cls(path([0, 0], [1, 0]))).toEqual({ p: 1, q: 0 });
    expect(cls(path([0, 0], [1, 0], [1, 1]))).toEqual({ p: 1, q: 1 });
    expect(cls(path([0, 0], [0, 1], [1, 1]))).toEqual({ p: 1, q: 1 });
    expect(cls(path([0, 0], [1, 0], [1, 1], [0, 1], [0, 0]))).toEqual({ p: 0, q: 0 });
    expect(cls(path([0.2, 0.3], [-1.8, 3.3]))).toEqual({ p: -2, q: 3 });
    expect('error' in torusClass(path([0, 0], [0.5, 1]))).toBe(true);
    expect('error' in torusClass([])).toBe(true);
  });

  it('folds a path into the unit square without losing length', () => {
    const p = path([0.1, 0.2], [2.4, 1.7], [-0.6, -1.3]);
    const pieces = foldToSquare(p);
    let folded = 0;
    for (const piece of pieces) {
      for (const q of piece) {
        expect(q.x).toBeGreaterThanOrEqual(-1e-9);
        expect(q.x).toBeLessThanOrEqual(1 + 1e-9);
        expect(q.y).toBeGreaterThanOrEqual(-1e-9);
        expect(q.y).toBeLessThanOrEqual(1 + 1e-9);
      }
      for (let i = 1; i < piece.length; i++) folded += Math.hypot(piece[i].x - piece[i - 1].x, piece[i].y - piece[i - 1].y);
    }
    const original = Math.hypot(2.3, 1.5) + Math.hypot(3, 3);
    expect(folded).toBeCloseTo(original, 9);
    expect(foldToSquare([])).toEqual([]);
  });

  it('pulls a loop straight with its ends fixed, keeping its class', () => {
    const p = path([0, 0], [0.4, 1.3], [1.6, 0.7], [2, 1]);
    const at = straightenPath(p)!;
    for (const s of [0, 0.5, 1]) {
      const q = at(s);
      expect(q[0]).toEqual({ x: 0, y: 0 });
      expect(q[q.length - 1].x).toBeCloseTo(2, 12);
      expect(cls(q)).toEqual({ p: 2, q: 1 });
    }
    for (const q of at(1)) expect(q.y).toBeCloseTo(q.x / 2, 9);
    // The commutator loop pulls in to its base point.
    const commutator = straightenPath(path([0, 0], [1, 0], [1, 1], [0, 1], [0, 0]))!;
    for (const q of commutator(1)) expect(Math.hypot(q.x, q.y)).toBeLessThan(1e-12);
    expect(straightenPath([])).toBeNull();
  });
});

describe('π₁ from a gluing word', () => {
  const group = (word: string) => {
    const parsed = parseSurfaceWord(word);
    if ('error' in parsed) throw new Error(parsed.error);
    return surfaceGroup(parsed.edges);
  };

  it('finds the sphere simply connected and the projective plane of order 2', () => {
    const sphere = group('aa⁻¹');
    expect(sphere.simplyConnected).toBe(true);
    expect(sphere.order).toBe(1);
    expect(sphere.presentation.generators).toEqual([]);
    expect(sphere.treeLetters).toEqual(['a']);
    const rp2 = group('aa');
    expect(rp2.order).toBe(2);
    expect(rp2.abelian).toBe('ℤ/2');
    expect(rp2.simplyConnected).toBe(false);
  });

  it('gives up on the torus, Klein bottle and genus 2, whose H₁ shows they are infinite', () => {
    const torus = group('aba⁻¹b⁻¹');
    expect(torus.order).toBeNull();
    expect(torus.abelian).toBe('ℤ²');
    expect(torus.abelianRank).toBe(2);
    const klein = group('abab⁻¹');
    expect(klein.order).toBeNull();
    expect(klein.abelian).toBe('ℤ ⊕ ℤ/2');
    const genus2 = group('aba⁻¹b⁻¹cdc⁻¹d⁻¹');
    expect(genus2.order).toBeNull();
    expect(genus2.abelianRank).toBe(4);
  });

  it('collapses a spanning-tree letter in a torus in disguise', () => {
    const g = group('abca⁻¹c⁻¹b⁻¹');
    expect(g.info.name).toBe('torus');
    expect(g.treeLetters).toEqual(['b']);
    expect(g.presentation.generators).toEqual(['a', 'c']);
    expect(g.abelian).toBe('ℤ²');
  });

  it('finds a disguised sphere simply connected', () => {
    // abb⁻¹a⁻¹ folds up into a sphere.
    const g = group('abb⁻¹a⁻¹');
    expect(g.info.name).toBe('sphere');
    expect(g.simplyConnected).toBe(true);
  });
});
