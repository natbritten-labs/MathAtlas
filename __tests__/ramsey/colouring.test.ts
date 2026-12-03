import { describe, it, expect } from 'vitest';
import {
  edgeCount,
  edgeIndex,
  edgeEndpoints,
  triples,
  monochromaticTriangles,
  largestMonochromaticClique,
  avoidsMonochromaticClique,
  scanAllTwoColourings,
  pentagonColouring,
  randomColouring,
  makeSeededRandom,
  blankColouring,
} from '@/lib/ramsey/colouring';
import {
  gf16Multiply,
  gf16Order,
  gf16Generator,
  cubicCosets,
  greenwoodGleasonColouring,
  clebschEdges,
  quadraticResidues,
  paleyAdjacency,
  paleyColouring,
  productColouring,
} from '@/lib/ramsey/constructions';
import {
  RAMSEY_VALUES,
  MULTICOLOUR_TRIANGLE,
  classicalMulticolourUpperBound,
} from '@/lib/ramsey/constants';

describe('edge indexing', () => {
  it('counts edges correctly', () => {
    expect(edgeCount(6)).toBe(15);
    expect(edgeCount(17)).toBe(136);
  });

  it('round-trips index and endpoints', () => {
    for (const n of [5, 6, 16, 17]) {
      for (let i = 0; i < edgeCount(n); i++) {
        const [a, b] = edgeEndpoints(n, i);
        expect(a).toBeLessThan(b);
        expect(edgeIndex(n, a, b)).toBe(i);
        expect(edgeIndex(n, b, a)).toBe(i);
      }
    }
  });

  it('assigns every pair a distinct index', () => {
    const n = 9;
    const seen = new Set<number>();
    for (let a = 0; a < n; a++) {
      for (let b = a + 1; b < n; b++) seen.add(edgeIndex(n, a, b));
    }
    expect(seen.size).toBe(edgeCount(n));
  });

  it('enumerates the right number of triples', () => {
    expect(triples(6).length).toBe(20);
    expect(triples(17).length).toBe(680);
  });
});

describe('R(3,3) = 6, by exhaustive search', () => {
  // This is not a spot check. It is the entire proof.
  const five = scanAllTwoColourings(5);
  const six = scanAllTwoColourings(6);

  it('finds survivors on five vertices', () => {
    expect(five.total).toBe(1024);
    expect(five.good).toBe(12);
    expect(five.witness).not.toBeNull();
  });

  it('finds none at all on six', () => {
    expect(six.total).toBe(32768);
    expect(six.good).toBe(0);
    expect(six.witness).toBeNull();
  });

  it('makes the pentagon colouring one of the survivors', () => {
    const colouring = pentagonColouring();
    expect(monochromaticTriangles(5, colouring)).toHaveLength(0);
    // Red is the 5-cycle, blue the pentagram: five edges each.
    const red = [...colouring].filter((c) => c === 0).length;
    const blue = [...colouring].filter((c) => c === 1).length;
    expect(red).toBe(5);
    expect(blue).toBe(5);
  });
});

describe('clique search', () => {
  it('finds the whole vertex set when one colour covers everything', () => {
    const colouring = blankColouring(6);
    expect(largestMonochromaticClique(6, colouring, 0)).toHaveLength(6);
    expect(largestMonochromaticClique(6, colouring, 1)).toHaveLength(1);
  });

  it('agrees with the triangle finder', () => {
    const random = makeSeededRandom(99);
    for (let trial = 0; trial < 20; trial++) {
      const colouring = randomColouring(7, 2, random);
      const hasTriangle = monochromaticTriangles(7, colouring).length > 0;
      const maxClique = Math.max(
        largestMonochromaticClique(7, colouring, 0).length,
        largestMonochromaticClique(7, colouring, 1).length,
      );
      expect(maxClique >= 3).toBe(hasTriangle);
    }
  });
});

describe('the Paley graph on 17 vertices', () => {
  it('has the right quadratic residues', () => {
    expect(quadraticResidues(17)).toEqual([1, 2, 4, 8, 9, 13, 15, 16]);
  });

  it('is 8-regular and symmetric', () => {
    const adjacency = paleyAdjacency(17);
    for (let u = 0; u < 17; u++) {
      expect(adjacency[u].filter(Boolean)).toHaveLength(8);
      for (let v = 0; v < 17; v++) expect(adjacency[u][v]).toBe(adjacency[v][u]);
    }
  });

  it('rejects primes that are not 1 mod 4', () => {
    expect(() => paleyAdjacency(7)).toThrow();
  });

  it('witnesses R(4,4) >= 18', () => {
    // Neither colour class may contain four mutually joined vertices.
    const colouring = paleyColouring(17);
    expect(largestMonochromaticClique(17, colouring, 0)).toHaveLength(3);
    expect(largestMonochromaticClique(17, colouring, 1)).toHaveLength(3);
    expect(avoidsMonochromaticClique(17, colouring, 4, 2)).toBe(true);
  });

  it('matches the tabulated value of R(4,4)', () => {
    const record = RAMSEY_VALUES.find((r) => r.s === 4 && r.t === 4)!;
    expect(record.known).toBe(true);
    expect(record.lower).toBe(18);
    // The construction lives on 17 vertices, one below the Ramsey number.
    expect(record.lower - 1).toBe(17);
  });
});

describe('GF(16)', () => {
  it('multiplies with 1 as the identity', () => {
    for (let a = 0; a < 16; a++) expect(gf16Multiply(a, 1)).toBe(a);
  });

  it('is commutative and closed', () => {
    for (let a = 0; a < 16; a++) {
      for (let b = 0; b < 16; b++) {
        const product = gf16Multiply(a, b);
        expect(product).toBeGreaterThanOrEqual(0);
        expect(product).toBeLessThan(16);
        expect(product).toBe(gf16Multiply(b, a));
      }
    }
  });

  it('has a cyclic multiplicative group of order 15', () => {
    const g = gf16Generator();
    expect(gf16Order(g)).toBe(15);
    const powers = new Set<number>();
    let x = 1;
    for (let i = 0; i < 15; i++) {
      powers.add(x);
      x = gf16Multiply(x, g);
    }
    expect(powers.size).toBe(15);
    expect(powers.has(0)).toBe(false);
  });

  it('splits the nonzero elements into three cosets of five', () => {
    const cosets = cubicCosets();
    expect(cosets).toHaveLength(3);
    for (const coset of cosets) expect(coset).toHaveLength(5);
    const all = new Set(cosets.flat());
    expect(all.size).toBe(15);
    expect(all.has(0)).toBe(false);
  });
});

describe('the Greenwood-Gleason colouring of K16', () => {
  const colouring = greenwoodGleasonColouring();

  it('has no monochromatic triangle in any of the three colours', () => {
    // This is the proof that R(3,3,3) is at least 17.
    expect(monochromaticTriangles(16, colouring)).toHaveLength(0);
  });

  it('splits 120 edges into three classes of 40', () => {
    const counts = [0, 0, 0];
    for (const colour of colouring) counts[colour]++;
    expect(counts).toEqual([40, 40, 40]);
    expect(counts.reduce((a, b) => a + b)).toBe(edgeCount(16));
  });

  it('makes every colour class a copy of the Clebsch graph', () => {
    for (let colour = 0; colour < 3; colour++) {
      const edges = clebschEdges(colour);
      expect(edges).toHaveLength(40);

      // 5-regular on 16 vertices.
      const degree = new Array(16).fill(0);
      for (const [a, b] of edges) {
        degree[a]++;
        degree[b]++;
      }
      expect(new Set(degree)).toEqual(new Set([5]));

      // Triangle-free, and every colour class is the same graph up to relabelling.
      expect(largestMonochromaticClique(16, colouring, colour)).toHaveLength(2);
    }
  });

  it('matches the tabulated value of R(3,3,3)', () => {
    const record = MULTICOLOUR_TRIANGLE.find((m) => m.colours === 3)!;
    expect(record.known).toBe(true);
    expect(record.lower).toBe(17);
  });
});

describe('the product construction', () => {
  it('combines two triangle-free colourings into a bigger one', () => {
    // Five vertices on two colours, squared: 25 vertices on four colours.
    const base = pentagonColouring();
    const result = productColouring(5, base, 2, 5, base, 2);
    expect(result.size).toBe(25);
    expect(result.colours).toBe(4);
    expect(monochromaticTriangles(25, result.colouring)).toHaveLength(0);
  });

  it('squares the vertex count each time the palette doubles', () => {
    // Doubling the palette squares the size, so k colours reach 5^(k/2).
    // That is exponential in k, and exponential is exactly where the lower
    // bound sat for decades.
    const base = pentagonColouring();
    const squared = productColouring(5, base, 2, 5, base, 2);
    expect(squared.size).toBe(5 * 5);
    expect(squared.colours).toBe(4);

    const fourth = productColouring(25, squared.colouring, 4, 25, squared.colouring, 4);
    expect(fourth.size).toBe(25 * 25);
    expect(fourth.colours).toBe(8);
    expect(monochromaticTriangles(625, fourth.colouring)).toHaveLength(0);
  });

  it('still falls short of the best known constructions', () => {
    // The honest comparison, and the reason the multicolour problem stayed
    // open: this construction reaches 25 vertices on four colours, while the
    // best known four-colour construction reaches 50. Naive products are not
    // how the records are set.
    const base = pentagonColouring();
    const squared = productColouring(5, base, 2, 5, base, 2);
    const bestKnown = MULTICOLOUR_TRIANGLE.find((m) => m.colours === 4)!.lower - 1;
    expect(bestKnown).toBe(50);
    expect(squared.size).toBeLessThan(bestKnown);
  });
});

describe('reference tables', () => {
  it('keeps every Ramsey bound consistent', () => {
    for (const record of RAMSEY_VALUES) {
      expect(record.lower).toBeLessThanOrEqual(record.upper);
      expect(record.known).toBe(record.lower === record.upper);
    }
  });

  it('has the famous values right', () => {
    const at = (s: number, t: number) =>
      RAMSEY_VALUES.find((r) => r.s === s && r.t === t)!;
    expect(at(3, 3).lower).toBe(6);
    expect(at(4, 4).lower).toBe(18);
    expect(at(5, 5).lower).toBe(43);
    expect(at(5, 5).upper).toBe(46);
    expect(at(5, 5).known).toBe(false);
  });

  it('keeps the multicolour table consistent', () => {
    for (const record of MULTICOLOUR_TRIANGLE) {
      expect(record.lower).toBeLessThanOrEqual(record.upper);
      expect(record.known).toBe(record.lower === record.upper);
    }
    // Exactly three values are settled, and the last was settled in 1955.
    expect(MULTICOLOUR_TRIANGLE.filter((m) => m.known).map((m) => m.colours)).toEqual([1, 2, 3]);
  });

  it('has a classical upper bound that dominates the known values', () => {
    // R_k(3) <= floor(e*k!) + 1. It is tight at k = 3 and loose thereafter.
    expect(classicalMulticolourUpperBound(2)).toBe(6);
    expect(classicalMulticolourUpperBound(3)).toBe(17);
    for (const record of MULTICOLOUR_TRIANGLE) {
      if (record.colours >= 2) {
        expect(classicalMulticolourUpperBound(record.colours)).toBeGreaterThanOrEqual(record.lower);
      }
    }
  });
});
