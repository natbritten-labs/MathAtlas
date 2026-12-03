import { describe, expect, it } from 'vitest';
import { seededRng, shuffle, randomInt } from '@/lib/crypto/random';
import { connectedSum, crossEdge, polygonLayout, reduceToNormalForm } from '@/lib/poincare/gluing';
import { analyseSurface, formatSurfaceWord, normalForm, parseSurfaceWord, type EdgeLabel } from '@/lib/poincare/surfaces';

const word = (text: string): EdgeLabel[] => {
  const p = parseSurfaceWord(text);
  if ('error' in p) throw new Error(p.error);
  return p.edges;
};

/** A random valid gluing word with `pairs` letters, each used twice with random arrows. */
function randomWord(rng: () => number, pairs: number): EdgeLabel[] {
  const edges: EdgeLabel[] = [];
  for (let k = 0; k < pairs; k++) {
    const letter = 'abcdefghijkl'[k];
    edges.push({ letter, dir: rng() < 0.5 ? 1 : -1 }, { letter, dir: rng() < 0.5 ? 1 : -1 });
  }
  return shuffle(rng, edges);
}

function checkReduction(edges: EdgeLabel[]) {
  const start = analyseSurface(edges);
  const r = reduceToNormalForm(edges);
  expect(r.complete).toBe(true);
  // Every intermediate word is a valid gluing word of the same surface.
  let current = edges;
  for (const s of r.steps) {
    expect(formatSurfaceWord(s.before)).toBe(formatSurfaceWord(current));
    const counts = new Map<string, number>();
    for (const e of s.after) counts.set(e.letter, (counts.get(e.letter) ?? 0) + 1);
    expect([...counts.values()].every((c) => c === 2)).toBe(true);
    const a = analyseSurface(s.after);
    expect(a.euler).toBe(start.euler);
    expect(a.orientable).toBe(start.orientable);
    if (s.cut) {
      const [i, j] = s.cut;
      expect(i).toBeGreaterThanOrEqual(0);
      expect(j).toBeLessThan(s.before.length);
      expect(i).not.toBe(j);
    }
    current = s.after;
  }
  expect(formatSurfaceWord(r.final)).toBe(normalForm(start.orientable, start.genus));
  return r;
}

describe('reduction to normal form', () => {
  it('reduces the standard examples', () => {
    expect(formatSurfaceWord(checkReduction(word('aba⁻¹b⁻¹')).final)).toBe('aba⁻¹b⁻¹');
    expect(checkReduction(word('aba⁻¹b⁻¹')).steps).toHaveLength(0);
    expect(formatSurfaceWord(checkReduction(word('abab⁻¹')).final)).toBe('aabb');
    expect(formatSurfaceWord(checkReduction(word('abab')).final)).toBe('aa');
    expect(formatSurfaceWord(checkReduction(word('abb⁻¹a⁻¹')).final)).toBe('aa⁻¹');
    expect(formatSurfaceWord(checkReduction(word('abcc⁻¹b⁻¹a⁻¹')).final)).toBe('aa⁻¹');
    expect(formatSurfaceWord(checkReduction(word('aabb')).final)).toBe('aabb');
  });

  it('names the genus-2 normal form', () => {
    const r = checkReduction(word('abca⁻¹b⁻¹c⁻¹'));
    // abca⁻¹b⁻¹c⁻¹ is a torus (χ = 0), a classic disguise of the hexagon
    expect(r.info.name).toBe('torus');
    const g2 = checkReduction(word('abcda⁻¹b⁻¹c⁻¹d⁻¹'));
    expect(g2.info.name).toBe('genus-2 surface');
    expect(formatSurfaceWord(g2.final)).toBe('aba⁻¹b⁻¹cdc⁻¹d⁻¹');
  });

  it('trades a handle and a cross-cap for three cross-caps', () => {
    for (const w of ['xxaba⁻¹b⁻¹', 'aba⁻¹b⁻¹xx', 'x⁻¹x⁻¹ab⁻¹a⁻¹b', 'aba⁻¹b⁻¹ccdd', 'aba⁻¹b⁻¹cc']) {
      const r = checkReduction(word(w));
      expect(r.info.orientable).toBe(false);
      expect(r.info.genus).toBe(3 + (w.includes('dd') ? 1 : 0));
      expect(r.steps.some((s) => s.kind === 'trade')).toBe(true);
    }
  });

  it('reduces random words (seeded, up to 12 letters) and every step keeps χ and orientability', () => {
    const rng = seededRng(20261201);
    for (let trial = 0; trial < 400; trial++) {
      checkReduction(randomWord(rng, 1 + randomInt(rng, 6)));
    }
  });

  it('handles longer words', () => {
    const rng = seededRng(7);
    for (let trial = 0; trial < 30; trial++) checkReduction(randomWord(rng, 10));
  });

  it('two-letter words need no moves', () => {
    expect(checkReduction(word('aa⁻¹')).steps).toHaveLength(0);
    expect(checkReduction(word('aa')).steps).toHaveLength(0);
    expect(formatSurfaceWord(checkReduction(word('b⁻¹b')).final)).toBe('aa⁻¹');
    expect(formatSurfaceWord(checkReduction(word('b⁻¹b⁻¹')).final)).toBe('aa');
  });
});

describe('connected sum', () => {
  it('adds Euler characteristics minus 2', () => {
    const rng = seededRng(99);
    for (let trial = 0; trial < 100; trial++) {
      const p = randomWord(rng, 1 + randomInt(rng, 4));
      const q = randomWord(rng, 1 + randomInt(rng, 4));
      const s = connectedSum(p, q)!;
      expect(analyseSurface(s).euler).toBe(analyseSurface(p).euler + analyseSurface(q).euler - 2);
      expect(analyseSurface(s).orientable).toBe(analyseSurface(p).orientable && analyseSurface(q).orientable);
    }
  });

  it('torus # torus is genus 2 and torus # projective plane is three cross-caps', () => {
    expect(formatSurfaceWord(connectedSum(word('aba⁻¹b⁻¹'), word('aba⁻¹b⁻¹'))!)).toBe('aba⁻¹b⁻¹cdc⁻¹d⁻¹');
    expect(analyseSurface(connectedSum(word('aba⁻¹b⁻¹'), word('aa'))!).name).toBe('3 cross-caps');
    expect(analyseSurface(connectedSum(word('aa'), word('aa'))!).name).toBe('Klein bottle');
  });

  it('refuses when the letters run out', () => {
    const big = word('abcdefghijklmn' + 'abcdefghijklmn');
    expect(connectedSum(big, big)).toBeNull();
  });
});

describe('polygon layout', () => {
  it('puts corners on the unit circle with edge 0 along the bottom', () => {
    const sq = polygonLayout(4)!;
    expect(sq.corners[0][0]).toBeCloseTo(-Math.SQRT1_2);
    expect(sq.corners[0][1]).toBeCloseTo(-Math.SQRT1_2);
    expect(sq.corners[1][0]).toBeCloseTo(Math.SQRT1_2);
    expect(sq.edges[0].normal[1]).toBeCloseTo(-1);
    for (const n of [2, 3, 6, 12]) {
      const p = polygonLayout(n)!;
      for (const c of p.corners) expect(Math.hypot(...c)).toBeCloseTo(1);
      for (const e of p.edges) {
        expect(Math.hypot(...e.tangent)).toBeCloseTo(1);
        // the outward normal points away from the centre
        expect(e.mid[0] * e.normal[0] + e.mid[1] * e.normal[1]).toBeGreaterThan(0);
      }
    }
  });

  it('rejects impossible polygons', () => {
    expect(polygonLayout(1)).toBeNull();
    expect(polygonLayout(0)).toBeNull();
    expect(polygonLayout(2.5)).toBeNull();
  });
});

describe('walking off an edge of the square', () => {
  // Square edges in boundary order: 0 bottom, 1 right, 2 top, 3 left.
  it('torus: straight across, never mirrored', () => {
    const t = word('aba⁻¹b⁻¹');
    const c = crossEdge(t, 1, 0.3, 0.2, 1)!; // off the right edge, 30% of the way up
    expect(c.edge).toBe(3);
    expect(c.s).toBeCloseTo(0.7); // the left edge runs downwards, so 30% up is 70% along it
    expect(c.mirrored).toBe(false);
    expect(c.along).toBeCloseTo(-0.2); // still moving up: along the left edge (downwards) is negative
    expect(c.out).toBe(-1);
  });

  it('Klein bottle: across the a edges comes back mirrored', () => {
    const k = word('abab⁻¹');
    const c = crossEdge(k, 0, 0.25, 0, 1)!;
    expect(c.edge).toBe(2);
    expect(c.mirrored).toBe(true);
    // the top edge runs right to left with its arrow pointing left: 25% from the left of the bottom
    // edge is 75% from the right, so the walker comes in at the right-hand quarter of the top
    expect(c.s).toBeCloseTo(0.25);
    expect(crossEdge(k, 1, 0.5, 0, 1)!.mirrored).toBe(false);
  });

  it('projective plane: both pairs mirror; sphere: neither', () => {
    const p = word('abab');
    expect(crossEdge(p, 0, 0.1, 0, 1)!.mirrored).toBe(true);
    expect(crossEdge(p, 1, 0.1, 0, 1)!.mirrored).toBe(true);
    const s = word('abb⁻¹a⁻¹');
    const c = crossEdge(s, 0, 0.2, 0, 1)!; // off the bottom near the corner (0, 0)
    expect(c.edge).toBe(3);
    expect(c.mirrored).toBe(false);
    expect(c.s).toBeCloseTo(0.8); // comes back on the left edge near the same corner
  });

  it('crossing twice brings the walker back where it was', () => {
    const rng = seededRng(3);
    for (let t = 0; t < 50; t++) {
      const w = randomWord(rng, 2);
      const i = randomInt(rng, 4);
      const s = rng();
      const a = rng() - 0.5;
      const c1 = crossEdge(w, i, s, a, 1)!;
      const c2 = crossEdge(w, c1.edge, c1.s, c1.along, -c1.out)!;
      expect(c2.edge).toBe(i);
      expect(c2.s).toBeCloseTo(s);
      expect(c2.along).toBeCloseTo(a);
    }
  });

  it('rejects bad input', () => {
    expect(crossEdge(word('aa'), 5, 0.5, 0, 1)).toBeNull();
    expect(crossEdge(word('aa'), 0, NaN, 0, 1)).toBeNull();
  });
});
