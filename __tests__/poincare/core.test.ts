import { describe, expect, it } from 'vitest';
import {
  PRESENTATIONS,
  abelianise,
  cyclicallyReduce,
  enumerateCosets,
  formatAbelian,
  formatWord,
  parseWord,
  reduce,
  smithInvariants,
  type Presentation,
} from '@/lib/poincare/groups';
import { analyseSurface, formatSurfaceWord, normalForm, parseSurfaceWord } from '@/lib/poincare/surfaces';
import {
  Q_ONE,
  binaryIcosahedral,
  hopf,
  inverseStereographic,
  nearestIndex,
  qdistance,
  qexp,
  qmul,
  qnorm,
  qnormalize,
  quatOrder,
  sphereAngle,
  stereographic,
  type Quat,
} from '@/lib/poincare/s3';

const surface = (w: string) => {
  const p = parseSurfaceWord(w);
  if ('error' in p) throw new Error(p.error);
  return analyseSurface(p.edges);
};

describe('words and reduction', () => {
  it('reduces freely and cyclically', () => {
    expect(reduce([1, 2, -2, -1, 3])).toEqual([3]);
    expect(cyclicallyReduce([-1, 2, 3, 1])).toEqual([2, 3]);
    expect(formatWord([1, 1, 1, -2], ['a', 'b'])).toBe('a³b⁻¹');
    expect(formatWord([], ['a'])).toBe('1');
  });

  it('parses several notations to the same word', () => {
    const names = ['a', 'b'];
    const want = [1, 2, -1, -2];
    for (const t of ['aba⁻¹b⁻¹', 'a b A B', "aba'b'", 'a b a^-1 b^-1']) expect(parseWord(t, names)).toEqual({ word: want });
    expect(parseWord('(ab)^2', names)).toEqual({ word: [1, 2, 1, 2] });
    expect(parseWord('a³', names)).toEqual({ word: [1, 1, 1] });
    expect(parseWord('(ab)⁻¹', names)).toEqual({ word: [-2, -1] });
    const bad = parseWord('ac', names);
    expect('error' in bad && bad.error).toMatch(/unknown letter “c” at position 2/);
    expect('error' in parseWord('(ab', names)).toBe(true);
  });
});

describe('abelianisation by Smith normal form', () => {
  it('finds invariant factors', () => {
    expect(smithInvariants([[2, 4], [6, 8]])).toEqual([2, 4]);
    expect(smithInvariants([[2, 0], [0, 3]])).toEqual([1, 6]);
    expect(smithInvariants([[0, 0]])).toEqual([]);
  });

  it('gives the homology of standard spaces', () => {
    expect(formatAbelian(abelianise(PRESENTATIONS.torus))).toBe('ℤ²');
    expect(formatAbelian(abelianise(PRESENTATIONS.freeTwo))).toBe('ℤ²');
    expect(formatAbelian(abelianise(PRESENTATIONS.cyclic(5)))).toBe('ℤ/5');
    expect(formatAbelian(abelianise(PRESENTATIONS.trivial))).toBe('0');
    // Poincaré's point: the binary icosahedral group is perfect, so its H₁ is 0 like the sphere's.
    expect(formatAbelian(abelianise(PRESENTATIONS.binaryIcosahedral))).toBe('0');
  });
});

describe('Todd–Coxeter coset enumeration', () => {
  const order = (p: Presentation) => enumerateCosets(p).index;
  it('finds the orders of finite groups', () => {
    expect(order({ generators: ['a', 'b'], relators: [[1, 1], [2, 2, 2], [1, 2, 1, 2]] })).toBe(6); // S₃
    expect(order({ generators: ['a', 'b'], relators: [[1, 1], [2, 2, 2], [1, 2, 1, 2, 1, 2, 1, 2, 1, 2]] })).toBe(60); // A₅
    expect(order(PRESENTATIONS.binaryIcosahedral)).toBe(120);
    expect(order(PRESENTATIONS.cyclic(7))).toBe(7);
    // Quaternion group: i⁴ = 1, i² = j², j⁻¹ij = i⁻¹.
    expect(order({ generators: ['i', 'j'], relators: [[1, 1, 1, 1], [1, 1, -2, -2], [-2, 1, 2, 1]] })).toBe(8);
    expect(order(PRESENTATIONS.trivial)).toBe(1);
    expect(order({ generators: ['a'], relators: [[1]] })).toBe(1);
  });

  it('computes the index of a subgroup', () => {
    // t⁵ = s³ = (st)² is the central element −1, so t has order 10 and ⟨t⟩ has index 12.
    expect(enumerateCosets(PRESENTATIONS.binaryIcosahedral, [[2]]).index).toBe(12);
    expect(enumerateCosets(PRESENTATIONS.binaryIcosahedral, [[1]]).index).toBe(20); // s has order 6
  });

  it('gives up on infinite groups', () => {
    expect(enumerateCosets(PRESENTATIONS.torus, [], 2000).index).toBeNull();
    expect(enumerateCosets({ generators: ['a', 'b'], relators: [[1, 1, 1], [2, 2, 2], [1, 2, 1, 2, 1, 2]] }, [], 3000).index).toBeNull();
  });

  it('produces a consistent coset table', () => {
    const p = PRESENTATIONS.binaryIcosahedral;
    const { table } = enumerateCosets(p);
    const col = (x: number) => (x > 0 ? 2 * (x - 1) : 2 * (-x - 1) + 1);
    for (let c = 0; c < table!.length; c++) {
      for (let k = 0; k < 4; k++) expect(table![table![c][k]][k ^ 1]).toBe(c);
      for (const r of p.relators) {
        let d = c;
        for (const x of r) d = table![d][col(x)];
        expect(d).toBe(c);
      }
    }
  });
});

describe('surfaces from gluing words', () => {
  it('classifies the standard surfaces', () => {
    const cases: [string, string, number, boolean, string][] = [
      ['aa⁻¹', 'sphere', 2, true, '0'],
      ['aba⁻¹b⁻¹', 'torus', 0, true, 'ℤ²'],
      ['aa', 'projective plane', 1, false, 'ℤ/2'],
      ['abab⁻¹', 'Klein bottle', 0, false, 'ℤ ⊕ ℤ/2'],
      ['aabb', 'Klein bottle', 0, false, 'ℤ ⊕ ℤ/2'],
      ['aba⁻¹b⁻¹cdc⁻¹d⁻¹', 'genus-2 surface', -2, true, 'ℤ⁴'],
      ['abc a⁻¹b⁻¹c⁻¹', 'torus', 0, true, 'ℤ²'],
      ['abab', 'projective plane', 1, false, 'ℤ/2'],
    ];
    for (const [w, name, chi, orient, h] of cases) {
      const s = surface(w);
      expect([s.name, s.euler, s.orientable, s.homology]).toEqual([name, chi, orient, h]);
    }
  });

  it('agrees with χ = V − E + F and the normal forms', () => {
    for (let g = 0; g <= 4; g++) {
      const s = surface(normalForm(true, g));
      expect(s.euler).toBe(2 - 2 * g);
      expect(s.genus).toBe(g);
    }
    for (let k = 1; k <= 4; k++) {
      const s = surface(normalForm(false, k));
      expect(s.euler).toBe(2 - k);
      expect(s.orientable).toBe(false);
    }
  });

  it('gives a fundamental group whose order matches', () => {
    expect(enumerateCosets(surface('aa').pi1).index).toBe(2);
    expect(enumerateCosets(surface('aa⁻¹').pi1).index).toBe(1);
    expect(enumerateCosets(surface('abba⁻¹').pi1).index).toBe(2); // projective plane in disguise
    expect(surface('abba⁻¹').name).toBe('projective plane');
  });

  it('rejects bad words with a reason', () => {
    expect(parseSurfaceWord('aab')).toEqual({ error: '“b” appears once; each letter must appear exactly twice' });
    expect('error' in parseSurfaceWord('a1a')).toBe(true);
    expect('error' in parseSurfaceWord('')).toBe(true);
    const p = parseSurfaceWord('abAB');
    expect('edges' in p && formatSurfaceWord(p.edges)).toBe('aba⁻¹b⁻¹');
  });
});

describe('the 3-sphere', () => {
  it('multiplies quaternions (Hamilton’s rules)', () => {
    const i: Quat = [0, 1, 0, 0];
    const j: Quat = [0, 0, 1, 0];
    const k: Quat = [0, 0, 0, 1];
    expect(qmul(i, j)).toEqual(k);
    expect(qmul(j, i)).toEqual([0, 0, 0, -1]);
    expect(qmul(qmul(i, j), k)).toEqual([-1, 0, 0, 0]);
    expect(qnormalize([0, 0, 0, 0])).toBeNull();
  });

  it('round-trips stereographic projection', () => {
    for (let t = 0; t < 50; t++) {
      const q = qnormalize([Math.sin(t), Math.cos(3 * t), Math.sin(5 * t + 1), Math.cos(t * 0.7)])!;
      const p = stereographic(q);
      if (!p) continue;
      expect(qdistance(inverseStereographic(p), q)).toBeLessThan(1e-12);
    }
    expect(stereographic([-1, 0, 0, 0])).toBeNull();
    expect(stereographic(Q_ONE)).toEqual([0, 0, 0]);
  });

  it('builds the binary icosahedral group', () => {
    const g = binaryIcosahedral();
    expect(g.length).toBe(120);
    for (const q of g) expect(qnorm(q)).toBeCloseTo(1, 12);
    // Closed under multiplication and all distinct.
    for (let a = 0; a < 120; a += 7)
      for (let b = 0; b < 120; b += 5) {
        const p = qmul(g[a], g[b]);
        expect(qdistance(g[nearestIndex(g, p)], p)).toBeLessThan(1e-9);
      }
    let minGap = Infinity;
    for (let a = 0; a < 120; a++) for (let b = a + 1; b < 120; b++) minGap = Math.min(minGap, sphereAngle(g[a], g[b]));
    expect(minGap).toBeCloseTo(Math.PI / 5, 9); // nearest vertices of the 600-cell are 36° apart
    // Orders: 1×1, 1×2, 30×4, 20×3, 20×6, 24×5, 24×10.
    const counts = new Map<number, number>();
    for (const q of g) {
      const o = quatOrder(q)!;
      counts.set(o, (counts.get(o) ?? 0) + 1);
    }
    expect(Object.fromEntries([...counts].sort((a, b) => a[0] - b[0]))).toEqual({ 1: 1, 2: 1, 3: 20, 4: 30, 5: 24, 6: 20, 10: 24 });
  });

  it('sends Hopf fibres to points', () => {
    const q = qnormalize([0.3, -0.2, 0.8, 0.1])!;
    const base = hopf(q);
    for (const th of [0.4, 1.3, 2.9]) {
      const p = hopf(qmul(q, qexp(th, [1, 0, 0])));
      expect(Math.hypot(p[0] - base[0], p[1] - base[1], p[2] - base[2])).toBeLessThan(1e-12);
    }
  });
});
