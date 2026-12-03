import { describe, expect, it } from 'vitest';
import {
  KNOT_TABLE,
  STANDARD_PD,
  alexanderGenusBound,
  alexanderPolynomial,
  formatAlexander,
  knotsWithAlexander,
  orientPD,
  seifertCircles,
  seifertInvariants,
} from '@/lib/topology/seifert';
import {
  DIAGRAM_PRESETS,
  analyzeCurve,
  bandGrid,
  boundaryCurve,
  buildSeifert,
  cleanStroke,
  diagramProblem,
  pdCode,
  roundUnknot,
  torusKnot2q,
} from '@/lib/topology/planarDiagram';

const table = (id: string) => KNOT_TABLE.find((k) => k.id === id)!;

describe('PD-code combinatorics', () => {
  it('finds the right Seifert circles for the trefoil and figure-eight', () => {
    const trefoil = seifertInvariants(orientPD(STANDARD_PD['3_1']));
    expect(trefoil).toMatchObject({ crossings: 3, circles: 2, euler: -1, genus: 1 });
    const eight = seifertInvariants(orientPD(STANDARD_PD['4_1']));
    expect(eight).toMatchObject({ crossings: 4, circles: 3, euler: -1, genus: 1, writhe: 0 });
  });

  it('gives the table Alexander polynomial and genus for every standard diagram', () => {
    for (const [id, pd] of Object.entries(STANDARD_PD)) {
      const crossings = orientPD(pd);
      const delta = alexanderPolynomial(crossings);
      expect(delta, id).toEqual(table(id).alexander);
      // These diagrams are reduced and alternating, so the canonical surface is minimal.
      expect(seifertInvariants(crossings).genus, id).toBe(table(id).genus);
      expect(alexanderGenusBound(delta), id).toBe(table(id).genus);
    }
  });

  it('every Seifert circle uses distinct edges and together they use all of them', () => {
    for (const pd of Object.values(STANDARD_PD)) {
      const edges = seifertCircles(orientPD(pd)).flat().sort((a, b) => a - b);
      expect(edges).toEqual(Array.from({ length: 2 * pd.length }, (_, i) => i + 1));
    }
  });

  it('has a symmetric, normalised Alexander table with distinct entries', () => {
    const seen = new Set<string>();
    for (const k of KNOT_TABLE) {
      expect(k.alexander.reduce((a, b) => a + b, 0), k.id).toBe(1);
      expect([...k.alexander].reverse(), k.id).toEqual(k.alexander);
      expect(alexanderGenusBound(k.alexander), k.id).toBe(k.genus);
      const key = k.alexander.join(',');
      expect(seen.has(key), k.id).toBe(false);
      seen.add(key);
    }
  });

  it('formats Δ(t) readably', () => {
    expect(formatAlexander([1, -1, 1])).toBe('t − 1 + t⁻¹');
    expect(formatAlexander([-1, 3, -1])).toBe('−t + 3 − t⁻¹');
    expect(formatAlexander([1])).toBe('1');
  });
});

describe('planar diagrams', () => {
  it('reads every preset as the knot it claims to be', () => {
    for (const preset of DIAGRAM_PRESETS) {
      const d = analyzeCurve(preset.make());
      const b = buildSeifert(d);
      expect(knotsWithAlexander(b.alexander).map((k) => k.id), preset.id).toContain(preset.knot);
      expect(diagramProblem(d), preset.id).toBeNull();
    }
  });

  it('builds minimal surfaces from the alternating presets but not from the 5₂ braid', () => {
    for (const preset of DIAGRAM_PRESETS) {
      const b = buildSeifert(analyzeCurve(preset.make()));
      const g = b.invariants.genus;
      if (preset.id === 'braid-5_2') {
        expect(b.invariants).toMatchObject({ crossings: 6, circles: 3, genus: 2 });
        expect(table('5_2').genus).toBe(1);
      } else {
        expect(g, preset.id).toBe(table(preset.knot).genus);
      }
      expect(b.invariants.euler).toBe(b.invariants.circles - b.invariants.crossings);
      expect(b.invariants.euler).toBe(1 - 2 * g);
    }
  });

  it('matches the expected crossing and circle counts', () => {
    const counts = (id: string) => {
      const b = buildSeifert(analyzeCurve(DIAGRAM_PRESETS.find((p) => p.id === id)!.make()));
      return [b.invariants.crossings, b.invariants.circles];
    };
    expect(counts('unknot')).toEqual([0, 1]);
    expect(counts('trefoil')).toEqual([3, 2]);
    expect(counts('figure-eight')).toEqual([4, 3]);
    expect(counts('cinquefoil')).toEqual([5, 2]);
    expect(counts('5_2')).toEqual([5, 4]);
    expect(counts('7_1')).toEqual([7, 2]);
  });

  it('round-trips through its PD code', () => {
    for (const preset of DIAGRAM_PRESETS.filter((p) => p.id !== 'unknot')) {
      const d = analyzeCurve(preset.make());
      expect(orientPD(pdCode(d)), preset.id).toEqual(d.oriented);
    }
  });

  it('switching one crossing of the trefoil gives the unknot, yet a genus-1 surface', () => {
    const d = analyzeCurve(torusKnot2q(3), new Set([0]));
    const b = buildSeifert(d);
    expect(b.alexander).toEqual([1]);
    expect(b.invariants.genus).toBe(1);
  });

  it('switching every crossing gives the mirror image: same Δ, opposite writhe', () => {
    const curve = DIAGRAM_PRESETS.find((p) => p.id === '6_2')!.make();
    const a = buildSeifert(analyzeCurve(curve));
    const n = a.invariants.crossings;
    const b = buildSeifert(analyzeCurve(curve, new Set(Array.from({ length: n }, (_, i) => i))));
    expect(b.alexander).toEqual(a.alexander);
    expect(b.invariants.writhe).toBe(-a.invariants.writhe);
  });

  it('a round circle bounds a single disk', () => {
    const b = buildSeifert(analyzeCurve(roundUnknot()));
    expect(b.circles).toHaveLength(1);
    expect(b.invariants.genus).toBe(0);
  });

  it('cleans up a freehand figure-eight-shaped loop into a one-crossing unknot', () => {
    const stroke = Array.from({ length: 200 }, (_, i) => {
      const t = (2 * Math.PI * i) / 200; // starts right on the crossing
      return { x: 1.6 * Math.sin(t) + 0.01 * Math.sin(37 * t), y: 1.1 * Math.sin(t) * Math.cos(t) };
    });
    const d = analyzeCurve({ points: cleanStroke(stroke) });
    const b = buildSeifert(d);
    expect(b.invariants).toMatchObject({ crossings: 1, circles: 2, genus: 0 });
    expect(b.alexander).toEqual([1]);
  });
});

describe('the Seifert surface in 3D', () => {
  it('has the knot as its boundary: the lifted boundary is a diagram of the same knot', () => {
    for (const preset of DIAGRAM_PRESETS.filter((p) => p.id !== 'unknot')) {
      const b = buildSeifert(analyzeCurve(preset.make()));
      const loop = boundaryCurve(b);
      const lifted = analyzeCurve({
        points: loop.map(([x, y]) => ({ x, y })),
        heights: loop.map(([, , z]) => z),
      });
      expect(lifted.crossings.length, preset.id).toBe(b.invariants.crossings);
      expect(buildSeifert(lifted).alexander, preset.id).toEqual(b.alexander);
      const signs = (cs: { sign: number }[]) => cs.map((c) => c.sign).sort();
      expect(signs(lifted.oriented), preset.id).toEqual(signs(b.diagram.oriented));
    }
  });

  it('stacks nested circles one level apart and keeps bands clear of the disks', () => {
    for (const preset of DIAGRAM_PRESETS) {
      const b = buildSeifert(analyzeCurve(preset.make()));
      expect(b.twist * Math.PI).toBeLessThan(b.layer);
      for (let c = 0; c < b.invariants.crossings; c++) {
        const m = b.diagram.passages.length;
        const [A, B] = b.diagram.crossings[c].passages;
        const ca = b.circles[b.circleOfEdge[(A - 1 + m) % m]];
        const cb = b.circles[b.circleOfEdge[(B - 1 + m) % m]];
        // Circles meeting at a crossing are siblings or parent and child.
        expect(Math.abs(ca.depth - cb.depth), preset.id).toBeLessThanOrEqual(1);
        if (ca.depth === cb.depth) continue;
        // The band rises strictly between the two disks it joins.
        const lo = Math.min(ca.height, cb.height);
        const hi = Math.max(ca.height, cb.height);
        const grid = bandGrid(b, c, 0, 1, 6, 12);
        grid.points.forEach(([, , z], i) => {
          const iu = Math.floor(i / (grid.sRes + 1));
          if (iu === 0 || iu === grid.uRes) return;
          expect(z, preset.id).toBeGreaterThan(lo);
          expect(z, preset.id).toBeLessThan(hi);
        });
      }
    }
  });

  it('orients each band to agree with the disks beside it', () => {
    // For circles side by side at the same height, the band leaves each disk
    // horizontally, so its normal there must match that disk's normal.
    const b = buildSeifert(analyzeCurve(DIAGRAM_PRESETS.find((p) => p.id === '5_2')!.make()));
    const m = b.diagram.passages.length;
    let checked = 0;
    for (let c = 0; c < b.invariants.crossings; c++) {
      const [A, B] = b.diagram.crossings[c].passages;
      const ca = b.circles[b.circleOfEdge[(A - 1 + m) % m]];
      const cb = b.circles[b.circleOfEdge[(B - 1 + m) % m]];
      if (ca.depth !== cb.depth) continue;
      const g = bandGrid(b, c, 0, 1, 2, 20);
      const P = (iu: number, is: number) => g.points[iu * (g.sRes + 1) + is];
      const normalZ = (iu: number) => {
        // Face normal of the triangle (P(s0,u0), P(s0,u1), P(s1,u0)) = ∂u × ∂s.
        const p0 = P(iu, 1);
        const pu = P(iu + 1, 1);
        const ps = P(iu, 2);
        const du = [pu[0] - p0[0], pu[1] - p0[1]];
        const ds = [ps[0] - p0[0], ps[1] - p0[1]];
        return du[0] * ds[1] - du[1] * ds[0];
      };
      expect(Math.sign(normalZ(0))).toBe(ca.orientation);
      expect(Math.sign(normalZ(g.uRes - 1))).toBe(cb.orientation);
      checked++;
    }
    expect(checked).toBeGreaterThan(0);
  });
});
