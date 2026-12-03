import { describe, it, expect } from 'vitest';
import {
  e8Roots,
  e8SimpleRoots,
  e8MinimalEdges,
  norm2,
  dot,
  planeRotation,
  matMul,
  applyMatrix,
  coxeterPlaneBasis,
  coxeterRings,
} from '@/lib/sphere-packing/e8';
import {
  golayCodewords,
  golayGenerators,
  golayWeightDistribution,
  golayOctads,
  golayDecode,
  popcount,
  support,
} from '@/lib/sphere-packing/golay';
import {
  leechMinimalVectors,
  leechNorm2At,
  LEECH_KISSING_NUMBER,
  LEECH_DIMENSION,
  LEECH_SHAPES,
} from '@/lib/sphere-packing/leech';

describe('E8 root system', () => {
  const roots = e8Roots();

  it('has exactly 240 roots — the kissing number in dimension 8', () => {
    expect(roots.length).toBe(240);
  });

  it('splits into the two families of 112 and 128', () => {
    const integral = roots.filter((r) => r.every((x) => Number.isInteger(x)));
    const halfInteger = roots.filter((r) => r.every((x) => !Number.isInteger(x)));
    expect(integral.length).toBe(112);
    expect(halfInteger.length).toBe(128);
  });

  it('gives every root squared length 2', () => {
    for (const r of roots) {
      expect(norm2(r)).toBeCloseTo(2, 12);
    }
  });

  it('contains no duplicates', () => {
    const seen = new Set(roots.map((r) => r.join(',')));
    expect(seen.size).toBe(240);
  });

  it('is closed under negation', () => {
    const seen = new Set(roots.map((r) => r.join(',')));
    for (const r of roots) {
      expect(seen.has(r.map((x) => -x).join(','))).toBe(true);
    }
  });

  it('has integer inner products — the lattice condition', () => {
    for (let i = 0; i < roots.length; i += 7) {
      for (let j = 0; j < roots.length; j += 11) {
        const d = dot(roots[i], roots[j]);
        expect(Math.abs(d - Math.round(d))).toBeLessThan(1e-9);
      }
    }
  });

  it('only allows inner products in {-2,-1,0,1,2}', () => {
    for (let i = 0; i < roots.length; i += 5) {
      for (let j = 0; j < roots.length; j += 3) {
        const d = Math.round(dot(roots[i], roots[j]));
        expect([-2, -1, 0, 1, 2]).toContain(d);
      }
    }
  });

  it('has 6720 pairs at the minimal distance', () => {
    expect(e8MinimalEdges(roots).length).toBe(6720);
  });

  it('gives each root exactly 56 nearest neighbours', () => {
    // 6720 edges × 2 ends ÷ 240 roots = 56.
    const degree = new Array(240).fill(0);
    for (const [a, b] of e8MinimalEdges(roots)) {
      degree[a]++;
      degree[b]++;
    }
    for (const d of degree) expect(d).toBe(56);
  });

  it('has 8 simple roots of norm 2 spanning the space', () => {
    const simple = e8SimpleRoots();
    expect(simple.length).toBe(8);
    for (const s of simple) expect(norm2(s)).toBeCloseTo(2, 12);
  });
});

describe('E8 rotation helpers', () => {
  it('builds orthogonal plane rotations', () => {
    const m = planeRotation(0, 3, 0.7);
    const v = [1, 0, 0, 0, 0, 0, 0, 0];
    const rotated = applyMatrix(m, v);
    expect(norm2(rotated)).toBeCloseTo(1, 12);
    expect(rotated[0]).toBeCloseTo(Math.cos(0.7), 12);
    expect(rotated[3]).toBeCloseTo(Math.sin(0.7), 12);
  });

  it('preserves lengths when rotations are composed', () => {
    const m = matMul(planeRotation(0, 1, 0.3), planeRotation(2, 5, 1.1));
    for (const r of e8Roots().slice(0, 20)) {
      expect(norm2(applyMatrix(m, r))).toBeCloseTo(2, 10);
    }
  });

  it('produces an orthonormal Coxeter plane basis', () => {
    const { u, v } = coxeterPlaneBasis();
    expect(norm2(u)).toBeCloseTo(1, 10);
    expect(norm2(v)).toBeCloseTo(1, 10);
    expect(dot(u, v)).toBeCloseTo(0, 10);
  });

  it('sorts all 240 roots into eight rings of thirty', () => {
    // The signature of the Coxeter plane, and the reason this projection is
    // the famous picture of E8. Weighting the simple roots by anything other
    // than the Dynkin diagram's Perron-Frobenius eigenvector smears the rings
    // into a disc, and this test is what catches that.
    const rings = coxeterRings();
    expect(rings.length).toBe(8);
    for (const ring of rings) {
      expect(ring.count).toBe(30);
    }
    expect(rings.reduce((s, r) => s + r.count, 0)).toBe(240);
    // Radii strictly increase, so the rings are genuinely distinct.
    for (let i = 1; i < rings.length; i++) {
      expect(rings[i].radius).toBeGreaterThan(rings[i - 1].radius);
    }
  });
});

describe('extended binary Golay code', () => {
  it('has 12 generators and 4096 codewords', () => {
    expect(golayGenerators().length).toBe(12);
    expect(golayCodewords().length).toBe(4096);
  });

  it('has the Golay weight enumerator', () => {
    // 1 + 759x⁸ + 2576x¹² + 759x¹⁶ + x²⁴. Nothing else has this signature.
    const dist = golayWeightDistribution();
    expect([...dist.entries()].sort((a, b) => a[0] - b[0])).toEqual([
      [0, 1],
      [8, 759],
      [12, 2576],
      [16, 759],
      [24, 1],
    ]);
  });

  it('has minimum distance 8', () => {
    const words = golayCodewords();
    let minimum = 24;
    // Linearity means minimum distance equals minimum nonzero weight.
    for (const w of words) {
      if (w !== 0) minimum = Math.min(minimum, popcount(w));
    }
    expect(minimum).toBe(8);
  });

  it('is linear — closed under XOR', () => {
    const words = golayCodewords();
    const set = new Set(words);
    for (let i = 0; i < words.length; i += 137) {
      for (let j = 0; j < words.length; j += 271) {
        expect(set.has(words[i] ^ words[j])).toBe(true);
      }
    }
  });

  it('is self-dual — every pair of codewords is orthogonal', () => {
    const words = golayCodewords();
    for (let i = 0; i < words.length; i += 97) {
      for (let j = 0; j < words.length; j += 89) {
        expect(popcount(words[i] & words[j]) % 2).toBe(0);
      }
    }
  });

  it('has 759 octads forming a Steiner system S(5,8,24)', () => {
    const octads = golayOctads();
    expect(octads.length).toBe(759);
    for (const o of octads) expect(popcount(o)).toBe(8);

    // Every 5 coordinates lie in exactly one octad. Spot-check several 5-sets.
    const fiveSets = [
      [0, 1, 2, 3, 4],
      [5, 9, 13, 17, 21],
      [0, 6, 12, 18, 23],
      [2, 3, 11, 19, 20],
    ];
    for (const five of fiveSets) {
      const mask = five.reduce((m, i) => m | (1 << i), 0);
      const containing = octads.filter((o) => (o & mask) === mask);
      expect(containing.length).toBe(1);
    }
  });

  it('corrects up to 3 errors', () => {
    const words = golayCodewords();
    const sent = words[1234];
    // Flip three bits.
    const received = sent ^ (1 << 2) ^ (1 << 13) ^ (1 << 20);
    const decoded = golayDecode(received);
    expect(decoded).not.toBeNull();
    expect(decoded!.codeword).toBe(sent);
    expect(decoded!.errors).toBe(3);
  });

  it('refuses to decode beyond its radius', () => {
    const sent = golayCodewords()[7];
    const received = sent ^ 0b1111; // 4 errors — outside the sphere.
    const decoded = golayDecode(received);
    // Either it fails, or it lands somewhere that is not the sent word.
    if (decoded !== null) {
      expect(decoded.errors).toBeGreaterThan(3);
    }
  });

  it('reports supports consistent with popcount', () => {
    for (const w of golayOctads().slice(0, 20)) {
      expect(support(w).length).toBe(8);
    }
  });
});

describe('Leech lattice minimal vectors', () => {
  const vectors = leechMinimalVectors();

  it('produces exactly 196,560 vectors', () => {
    expect(vectors.length).toBe(LEECH_KISSING_NUMBER * LEECH_DIMENSION);
  });

  it('gives every vector the same squared length', () => {
    // 32 in integer coordinates, which is 4 after scaling by 1/√8.
    for (let i = 0; i < LEECH_KISSING_NUMBER; i += 97) {
      expect(leechNorm2At(vectors, i)).toBe(32);
    }
    // Check the boundaries of each shape block too.
    for (const i of [0, 1103, 1104, 98255, 98256, LEECH_KISSING_NUMBER - 1]) {
      expect(leechNorm2At(vectors, i)).toBe(32);
    }
  });

  it('matches the documented shape counts', () => {
    const total = LEECH_SHAPES.reduce((s, shape) => s + shape.count, 0);
    expect(total).toBe(LEECH_KISSING_NUMBER);

    const shapeOf = (index: number) => {
      const base = index * LEECH_DIMENSION;
      const values = [];
      for (let i = 0; i < LEECH_DIMENSION; i++) values.push(Math.abs(vectors[base + i]));
      const nonZero = values.filter((v) => v !== 0);
      if (nonZero.length === 2) return '(±4², 0²²)';
      if (nonZero.length === 8) return '(±2⁸, 0¹⁶)';
      return '(∓3, ±1²³)';
    };

    const counts = new Map<string, number>();
    for (let i = 0; i < LEECH_KISSING_NUMBER; i++) {
      const s = shapeOf(i);
      counts.set(s, (counts.get(s) ?? 0) + 1);
    }
    for (const shape of LEECH_SHAPES) {
      expect(counts.get(shape.name)).toBe(shape.count);
    }
  });

  it('contains no duplicate vectors', () => {
    // Hash each vector; a collision-free count proves distinctness.
    const seen = new Set<string>();
    for (let i = 0; i < LEECH_KISSING_NUMBER; i++) {
      const base = i * LEECH_DIMENSION;
      seen.add(vectors.slice(base, base + LEECH_DIMENSION).join(','));
    }
    expect(seen.size).toBe(LEECH_KISSING_NUMBER);
  });

  it('is closed under negation', () => {
    const seen = new Set<string>();
    for (let i = 0; i < LEECH_KISSING_NUMBER; i++) {
      const base = i * LEECH_DIMENSION;
      seen.add(vectors.slice(base, base + LEECH_DIMENSION).join(','));
    }
    for (let i = 0; i < LEECH_KISSING_NUMBER; i += 373) {
      const base = i * LEECH_DIMENSION;
      const negated = Array.from(vectors.slice(base, base + LEECH_DIMENSION), (x) => -x);
      expect(seen.has(negated.join(','))).toBe(true);
    }
  });

  it('keeps every pair at least the minimal distance apart', () => {
    // Minimal vectors of a lattice with minimum norm 32 must differ by a
    // lattice vector of norm >= 32. Spot-check pairs.
    const distance2 = (a: number, b: number) => {
      const ba = a * LEECH_DIMENSION;
      const bb = b * LEECH_DIMENSION;
      let sum = 0;
      for (let i = 0; i < LEECH_DIMENSION; i++) {
        const d = vectors[ba + i] - vectors[bb + i];
        sum += d * d;
      }
      return sum;
    };
    for (let i = 0; i < 400; i++) {
      for (let j = i + 1; j < 400; j++) {
        expect(distance2(i, j)).toBeGreaterThanOrEqual(32);
      }
    }
  });

  it('has inner products consistent with an even lattice', () => {
    // In integer coordinates every inner product must be divisible by 8,
    // since the true inner product carries a factor of 1/8.
    const innerProduct = (a: number, b: number) => {
      const ba = a * LEECH_DIMENSION;
      const bb = b * LEECH_DIMENSION;
      let sum = 0;
      for (let i = 0; i < LEECH_DIMENSION; i++) {
        sum += vectors[ba + i] * vectors[bb + i];
      }
      return sum;
    };
    for (let i = 0; i < 300; i += 7) {
      for (let j = 0; j < LEECH_KISSING_NUMBER; j += 4409) {
        // Math.abs because -8 % 8 is -0 in JavaScript, which toBe rejects.
        expect(Math.abs(innerProduct(i, j) % 8)).toBe(0);
      }
    }
  });
});
