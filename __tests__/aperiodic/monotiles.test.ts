import { describe, it, expect } from 'vitest';

import { containsPoint } from '@/lib/aperiodic/hat';
import {
  QUAD_PRESETS,
  isSimpleQuadrilateral,
  latticeDeterminant,
  quadArea,
  quadLattice,
  quadTiling,
  type Quadrilateral,
} from '@/lib/aperiodic/monotiles';

/** A fixed generator, so a failure is reproducible rather than occasional. */
function lcg(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const PRESETS = Object.values(QUAD_PRESETS).map((entry) => entry.quad);

describe('quadrilaterals tile the plane', () => {
  it('has a lattice cell holding exactly two tiles', () => {
    for (const quad of PRESETS) {
      expect(latticeDeterminant(quad)).toBeCloseTo(2 * quadArea(quad), 10);
    }
  });

  it('covers every sampled point exactly once', () => {
    // The sufficient half. A point covered twice means overlap, a point covered
    // never means a gap, and either would sink the construction.
    for (const quad of PRESETS) {
      const tiles = quadTiling(quad, 4);
      const random = lcg(20230320);
      const [u, v] = quadLattice(quad);
      let checked = 0;
      for (let trial = 0; trial < 600; trial++) {
        // Sample well inside the patch, in lattice coordinates, so the rim
        // cannot be mistaken for a gap.
        const s = (random() - 0.5) * 3;
        const t = (random() - 0.5) * 3;
        const point = { x: s * u.x + t * v.x, y: s * u.y + t * v.y };
        const hits = tiles.filter((tile) => containsPoint(tile, point)).length;
        expect(hits).toBe(1);
        checked++;
      }
      expect(checked).toBe(600);
    }
  });

  it('produces a genuinely periodic tiling', () => {
    // The whole point of the demo: one tile, and it repeats.
    for (const quad of PRESETS) {
      const [u, v] = quadLattice(quad);
      expect(Math.hypot(u.x, u.y)).toBeGreaterThan(1e-9);
      expect(Math.hypot(v.x, v.y)).toBeGreaterThan(1e-9);
      expect(Math.abs(u.x * v.y - v.x * u.y)).toBeGreaterThan(1e-9);
    }
  });

  it('accepts non-convex and very thin shapes', () => {
    for (const quad of PRESETS) expect(isSimpleQuadrilateral(quad)).toBe(true);
    // The dart really is non-convex, or the page's claim about it is wrong.
    const dart = QUAD_PRESETS.dart.quad;
    const points = [dart.a, dart.b, dart.c, dart.d];
    const signs = points.map((p, i) => {
      const q = points[(i + 1) % 4];
      const r = points[(i + 2) % 4];
      return Math.sign((q.x - p.x) * (r.y - q.y) - (q.y - p.y) * (r.x - q.x));
    });
    expect(new Set(signs).size).toBe(2);
  });

  it('rejects a self-crossing quadrilateral', () => {
    const bowtie: Quadrilateral = {
      a: { x: 0, y: 0 },
      b: { x: 2, y: 2 },
      c: { x: 2, y: 0 },
      d: { x: 0, y: 2 },
    };
    expect(isSimpleQuadrilateral(bowtie)).toBe(false);
  });
});
