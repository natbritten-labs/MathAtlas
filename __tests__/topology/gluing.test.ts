import { describe, expect, it } from 'vitest';
import { boy, gluedSurface, seams, type GluedKind } from '@/lib/topology/gluedSurfaces';
import { polygonCorners, walkPolygon } from '@/lib/topology/polygonWalk';
import { parseFaces, type Word } from '@/lib/topology/surfaceWords';

const word = (s: string): Word => {
  const r = parseFaces(s);
  if (!r.ok) throw new Error(r.error);
  return r.faces[0];
};
const dist = (a: readonly number[], b: readonly number[]) => Math.hypot(...a.map((x, i) => x - b[i]));

describe('the glued surfaces close up exactly where their words say', () => {
  const kinds: GluedKind[] = ['torus', 'mobius', 'klein', 'projective'];

  it('stay finite for every gluing amount', () => {
    for (const k of kinds) {
      for (const t of [0, 0.001, 0.25, 0.5, 0.75, 0.999, 1]) {
        const f = gluedSurface(k, t);
        for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) for (const x of f(i / 10, j / 10)) expect(Number.isFinite(x)).toBe(true);
      }
    }
  });

  it('lie flat at the start', () => {
    for (const k of kinds) {
      const f = gluedSurface(k, 0);
      // All points in one plane: the normal of three points is orthogonal to every other point.
      const p0 = f(0.1, 0.2);
      const p1 = f(0.9, 0.3);
      const p2 = f(0.4, 0.9);
      const u = p1.map((x, i) => x - p0[i]);
      const v = p2.map((x, i) => x - p0[i]);
      const nrm = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      for (let i = 0; i <= 6; i++) {
        for (let j = 0; j <= 6; j++) {
          const p = f(i / 6, j / 6).map((x, m) => x - p0[m]);
          expect(Math.abs(p[0] * nrm[0] + p[1] * nrm[1] + p[2] * nrm[2])).toBeLessThan(1e-9);
        }
      }
    }
  });

  it('torus: (u, 0) meets (u, 1) and (0, v) meets (1, v)', () => {
    const f = gluedSurface('torus', 1);
    for (let i = 0; i <= 8; i++) {
      const s = i / 8;
      expect(dist(f(s, 0), f(s, 1))).toBeLessThan(1e-9);
      expect(dist(f(0, s), f(1, s))).toBeLessThan(1e-9);
    }
    // Halfway, only the first pair has met.
    const g = gluedSurface('torus', 0.5);
    expect(dist(g(0.3, 0), g(0.3, 1))).toBeLessThan(1e-9);
    expect(dist(g(0, 0.3), g(1, 0.3))).toBeGreaterThan(1);
  });

  it('Möbius band and Klein bottle: (0, v) meets (1, 1 − v)', () => {
    for (const k of ['mobius', 'klein'] as const) {
      const f = gluedSurface(k, 1);
      for (let i = 0; i <= 8; i++) {
        const s = i / 8;
        expect(dist(f(0, s), f(1, 1 - s))).toBeLessThan(1e-9);
      }
    }
    const k = gluedSurface('klein', 1);
    for (let i = 0; i <= 8; i++) expect(dist(k(i / 8, 0), k(i / 8, 1))).toBeLessThan(1e-9);
  });

  it("Boy's surface: opposite points of the rim meet", () => {
    for (let i = 0; i < 12; i++) {
      const phi = (2 * Math.PI * i) / 12;
      const a = boy([Math.cos(phi), Math.sin(phi)]);
      const b = boy([-Math.cos(phi), -Math.sin(phi)]);
      expect(dist(a, b)).toBeLessThan(1e-9);
    }
    const f = gluedSurface('projective', 1);
    expect(dist(f(1, 0.1), f(1, 0.6))).toBeLessThan(1e-9);
    // Points inside the disc do not meet their opposites.
    expect(dist(f(0.5, 0.1), f(0.5, 0.6))).toBeGreaterThan(0.01);
  });

  it('every seam has a partner', () => {
    for (const k of kinds) {
      const s = seams(k);
      const labels = new Map<string, number>();
      for (const c of s) labels.set(c.letter, (labels.get(c.letter) ?? 0) + 1);
      for (const n of labels.values()) expect(n).toBe(2);
    }
  });
});

describe('walking across glued edges', () => {
  it('draws a square with a flat bottom', () => {
    const c = polygonCorners(4);
    expect(c[0][1]).toBeCloseTo(c[1][1], 12);
    expect(c[0][0]).toBeLessThan(c[1][0]);
  });

  it('on the torus a walker never flips; on the Klein bottle crossing b⁻¹-paired edges does', () => {
    const torus = walkPolygon(word('aba⁻¹b⁻¹'), [0, 0], 0.3, 40);
    expect(torus.crossings.length).toBeGreaterThan(5);
    expect(torus.crossings.every((c) => !c.flips)).toBe(true);
    // Klein bottle abab⁻¹: a (bottom and top) flips, b (right and left) does not.
    const kb = walkPolygon(word('abab⁻¹'), [0, 0], Math.PI / 2 - 0.2, 20);
    for (const c of kb.crossings) expect(c.flips).toBe(c.label === 'a');
    expect(kb.crossings.some((c) => c.flips)).toBe(true);
  });

  it('straight up on the torus comes back to where it started after one lap', () => {
    const side = Math.SQRT2; // a square of circumradius 1 has side √2
    const w = walkPolygon(word('aba⁻¹b⁻¹'), [0.1, 0], Math.PI / 2, side);
    expect(w.end[0]).toBeCloseTo(0.1, 6);
    expect(w.end[1]).toBeCloseTo(0, 6);
    expect(w.crossings).toHaveLength(1);
  });

  it('straight up on the Klein bottle comes back mirrored to the other side', () => {
    const side = Math.SQRT2;
    const w = walkPolygon(word('abab⁻¹'), [0.1, 0], Math.PI / 2, side);
    expect(w.end[0]).toBeCloseTo(-0.1, 6);
    expect(w.mirrored).toBe(true);
  });

  it('stops at a free edge of the Möbius band', () => {
    const w = walkPolygon(word('abcb'), [0, 0], -Math.PI / 2, 10);
    expect(w.stoppedAt).toBe(0);
  });

  it('copes with zero and huge lengths', () => {
    expect(walkPolygon(word('aa'), [0, 0], 1, 0).pieces).toHaveLength(0);
    const long = walkPolygon(word('abcabc'), [0.01, 0.02], 0.77, 1e6);
    expect(long.crossings.length).toBeLessThanOrEqual(400);
    for (const [a, b] of long.pieces) for (const x of [...a, ...b]) expect(Number.isFinite(x)).toBe(true);
  });
});
