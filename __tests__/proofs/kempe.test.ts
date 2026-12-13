import { describe, expect, it } from 'vitest';
import { ERRERA_EDGES, ERRERA_N, KEMPE_COLOURING, KEMPE_RING, KEMPE_V, NEIGHBOURS, POSITIONS, conflicts, edgePath, freeColours, kempeChain, runKempe, shortestRepair, swapOn } from '@/lib/proofs/kempe';

describe('Errera’s graph', () => {
  it('has 17 vertices, 45 edges and degrees 5 and 6', () => {
    expect(ERRERA_N).toBe(17);
    expect(ERRERA_EDGES.length).toBe(45);
    expect(new Set(ERRERA_EDGES.map(([a, b]) => `${Math.min(a, b)}-${Math.max(a, b)}`)).size).toBe(45);
    const degrees = NEIGHBOURS.map((n) => n.length);
    expect(degrees.filter((d) => d === 5).length).toBe(12);
    expect(degrees.filter((d) => d === 6).length).toBe(5);
    expect(45).toBe(3 * ERRERA_N - 6); // a planar triangulation
  });

  it('v₁ … v₅ go round v in order', () => {
    expect([...KEMPE_RING].sort((a, b) => a - b)).toEqual([...NEIGHBOURS[KEMPE_V]].sort((a, b) => a - b));
    for (let i = 0; i < 5; i++) expect(NEIGHBOURS[KEMPE_RING[i]]).toContain(KEMPE_RING[(i + 1) % 5]);
  });

  it('the drawing has no crossing edges and no vertex on an edge', () => {
    const segs: { e: number; p: [number, number]; q: [number, number]; ends: number[] }[] = [];
    ERRERA_EDGES.forEach(([a, b], e) => {
      const pts = edgePath(a, b);
      for (let i = 0; i + 1 < pts.length; i++) segs.push({ e, p: pts[i], q: pts[i + 1], ends: [a, b] });
    });
    const o = (a: number[], b: number[], c: number[]) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
    for (let i = 0; i < segs.length; i++) {
      for (let j = i + 1; j < segs.length; j++) {
        const s = segs[i];
        const t = segs[j];
        if (s.e === t.e || s.ends.some((x) => t.ends.includes(x))) continue;
        const cross = o(s.p, s.q, t.p) * o(s.p, s.q, t.q) < 0 && o(t.p, t.q, s.p) * o(t.p, t.q, s.q) < 0;
        expect(cross, `edges ${s.ends} and ${t.ends}`).toBe(false);
      }
    }
    for (let u = 0; u < ERRERA_N; u++) {
      for (const [a, b] of ERRERA_EDGES) {
        if (a === u || b === u) continue;
        const pts = edgePath(a, b);
        for (let i = 0; i + 1 < pts.length; i++) {
          const [p, q] = [pts[i], pts[i + 1]];
          const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
          const t = Math.max(0, Math.min(1, ((POSITIONS[u][0] - p[0]) * dx + (POSITIONS[u][1] - p[1]) * dy) / (dx * dx + dy * dy)));
          expect(Math.hypot(p[0] + t * dx - POSITIONS[u][0], p[1] + t * dy - POSITIONS[u][1])).toBeGreaterThan(9);
        }
      }
    }
  });
});

describe('Kempe’s argument on the bundled colouring', () => {
  it('is a proper colouring of G − v with the ring coloured A, B, C, D, B', () => {
    expect(conflicts(KEMPE_COLOURING)).toEqual([]);
    expect(KEMPE_RING.map((u) => KEMPE_COLOURING[u])).toEqual([0, 1, 2, 3, 1]);
    expect(freeColours(KEMPE_COLOURING)).toEqual([]);
  });

  it('both chains reach across, and the two swaps together clash', () => {
    const run = runKempe(KEMPE_COLOURING);
    expect(run.acReaches).toBe(true);
    expect(run.adReaches).toBe(true);
    expect([...run.chainBD].some((u) => run.chainBC.has(u))).toBe(false);
    expect(run.togetherConflicts.length).toBeGreaterThan(0);
    // Each swap alone is fine.
    expect(conflicts(swapOn(KEMPE_COLOURING, run.chainBD, 1, 3))).toEqual([]);
    expect(conflicts(swapOn(KEMPE_COLOURING, run.chainBC, 1, 2))).toEqual([]);
  });

  it('one after the other, the second chain now reaches v₃ and no colour is freed', () => {
    const run = runKempe(KEMPE_COLOURING);
    expect(run.chainBCAfter.has(KEMPE_RING[2])).toBe(true);
    expect(conflicts(run.sequential)).toEqual([]);
    expect(run.sequentialFree).toEqual([]);
  });

  it('a different sequence of single swaps does free a colour', () => {
    const fix = shortestRepair(KEMPE_COLOURING);
    expect(fix).not.toBeNull();
    let c = [...KEMPE_COLOURING];
    for (const m of fix!) c = swapOn(c, kempeChain(c, m.vertex, m.pair[0], m.pair[1]), m.pair[0], m.pair[1]);
    expect(conflicts(c)).toEqual([]);
    expect(freeColours(c).length).toBeGreaterThan(0);
  });

  it('a chain through a vertex of neither colour is empty', () => {
    expect(kempeChain(KEMPE_COLOURING, 1, 1, 2).size).toBe(0);
  });
});
