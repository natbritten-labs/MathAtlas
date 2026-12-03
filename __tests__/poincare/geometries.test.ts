import { describe, expect, it, vi } from 'vitest';
vi.setConfig({ testTimeout: 30_000 });
import {
  HYPERBOLIC_INRADIUS,
  analyseBundle,
  cellFaces,
  cellTriangle,
  circumference,
  discArea,
  distance,
  distance4,
  dodecahedralNeighbours,
  dot4,
  frameError,
  fromDisc,
  geodesicPoint,
  insideness,
  matrixOrder,
  moveForward,
  placeTriangle,
  polarPoint,
  renormalise,
  startFrame,
  toDisc,
  torusGridMap,
  triangleFromSAS,
  triangleFromSides,
  triangleFromVertices,
  turn,
  wrapIntoCell,
  type Frame,
  type Mat2,
  type Model,
  type Vec3,
} from '@/lib/poincare/geometries';
import { seededRng } from '@/lib/crypto/random';

const DEG = Math.PI / 180;
const MODELS: Model[] = ['spherical', 'flat', 'hyperbolic'];

describe('triangles', () => {
  it('the octant triangle on the unit sphere has three right angles and area π/2', () => {
    const t = triangleFromVertices('spherical', [1, 0, 0], [0, 1, 0], [0, 0, 1])!;
    for (const a of t.angles) expect(a).toBeCloseTo(Math.PI / 2, 12);
    expect(t.angleSum / DEG).toBeCloseTo(270, 9);
    expect(t.area).toBeCloseTo(Math.PI / 2, 12);
  });

  it('flat triangles have angle sum π, and a 3-4-5 triangle has a right angle and area 6', () => {
    const t = triangleFromSides('flat', 3, 4, 5)!;
    expect(t.angleSum).toBeCloseTo(Math.PI, 12);
    expect(t.angles[2]).toBeCloseTo(Math.PI / 2, 12);
    expect(t.area).toBeCloseTo(6, 12);
  });

  it('Gauss–Bonnet: the area (from l’Huilier, without angles) equals |angle sum − π| for curvature ±1', () => {
    const rng = seededRng(7);
    for (const model of ['spherical', 'hyperbolic'] as const) {
      let checked = 0;
      for (let i = 0; i < 400; i++) {
        const [a, b, c] = [rng() * 2.5 + 0.01, rng() * 2.5 + 0.01, rng() * 2.5 + 0.01];
        const t = triangleFromSides(model, a, b, c);
        if (!t) continue;
        checked++;
        expect(t.area).toBeCloseTo(Math.abs(t.excess), 9);
        expect(Math.sign(t.excess)).toBe(model === 'spherical' ? 1 : -1);
      }
      expect(checked).toBeGreaterThan(100);
    }
  });

  it('an equilateral triangle: spherical angle arccos(cos a/(1 + cos a)), hyperbolic arccos(cosh a/(1 + cosh a))', () => {
    const a = 1.3;
    expect(triangleFromSides('spherical', a, a, a)!.angles[0]).toBeCloseTo(Math.acos(Math.cos(a) / (1 + Math.cos(a))), 12);
    expect(triangleFromSides('hyperbolic', a, a, a)!.angles[0]).toBeCloseTo(Math.acos(Math.cosh(a) / (1 + Math.cosh(a))), 12);
  });

  it('tiny triangles look flat in every geometry', () => {
    for (const model of MODELS) expect(triangleFromSides(model, 1e-3, 1e-3, 1e-3)!.angleSum).toBeCloseTo(Math.PI, 5);
  });

  it('huge hyperbolic triangles have angle sum near 0 and area near π', () => {
    const t = triangleFromSides('hyperbolic', 20, 20, 20)!;
    expect(t.angleSum).toBeLessThan(1e-3);
    expect(t.area).toBeCloseTo(Math.PI, 3);
  });

  it('degenerate and impossible triangles give null, never NaN', () => {
    for (const model of MODELS) {
      expect(triangleFromSides(model, 0, 1, 1)).toBeNull();
      expect(triangleFromSides(model, 1, 1, 2)).toBeNull();
      expect(triangleFromSides(model, 1, 1, 3)).toBeNull();
      expect(triangleFromSides(model, NaN, 1, 1)).toBeNull();
      expect(triangleFromVertices(model, polarPoint(model, 0.5, 0), polarPoint(model, 0.5, 0), polarPoint(model, 0.2, 1))).toBeNull();
    }
    expect(triangleFromSides('spherical', 2.2, 2.2, 2.2)).toBeNull(); // perimeter over 2π
    expect(triangleFromSides('hyperbolic', 2.2, 2.2, 2.2)).not.toBeNull();
    expect(triangleFromSAS('flat', 1, 0, 1)).toBeNull();
  });

  it('SAS agrees with the side lengths it implies', () => {
    for (const model of MODELS) {
      const t = triangleFromSAS(model, 0.9, 1.1, 0.7)!;
      expect(t.angles[0]).toBeCloseTo(1.1, 10);
    }
  });

  it('placeTriangle puts the vertices at the requested distances, on the model', () => {
    for (const model of MODELS) {
      const pts = placeTriangle(model, 1.1, 0.9, 1.3)!;
      expect(distance(model, pts[1], pts[2])).toBeCloseTo(1.1, 10);
      expect(distance(model, pts[0], pts[2])).toBeCloseTo(0.9, 10);
      expect(distance(model, pts[0], pts[1])).toBeCloseTo(1.3, 10);
      // The third vertex is at the top.
      expect(Math.abs(pts[2][0])).toBeLessThan(1e-9);
      expect(pts[2][1]).toBeGreaterThan(0);
    }
    expect(placeTriangle('spherical', 3, 3, 3)).toBeNull();
  });

  it('geodesics: the midpoint is halfway, and the disc and hyperboloid agree', () => {
    for (const model of MODELS) {
      const p = polarPoint(model, 0.8, 0.3);
      const q = polarPoint(model, 1.2, 2.5);
      const m = geodesicPoint(model, p, q, 0.5);
      expect(distance(model, p, m)).toBeCloseTo(distance(model, p, q) / 2, 10);
    }
    const h: Vec3 = fromDisc(0.3, -0.4);
    const [x, y] = toDisc(h);
    expect(x).toBeCloseTo(0.3, 12);
    expect(y).toBeCloseTo(-0.4, 12);
    // Distance from the centre of the disc to radius ρ is 2 artanh ρ.
    expect(distance('hyperbolic', [0, 0, 1], h)).toBeCloseTo(2 * Math.atanh(0.5), 12);
  });
});

describe('circles', () => {
  it('circumference 2π sin r, 2πr, 2π sinh r, and areas whose derivatives they are', () => {
    expect(circumference('spherical', Math.PI / 2)).toBeCloseTo(2 * Math.PI, 12);
    expect(circumference('spherical', Math.PI)).toBeCloseTo(0, 12);
    expect(circumference('flat', 1)).toBeCloseTo(2 * Math.PI, 12);
    expect(circumference('hyperbolic', 3)).toBeCloseTo(2 * Math.PI * Math.sinh(3), 12);
    expect(discArea('spherical', Math.PI)).toBeCloseTo(4 * Math.PI, 12);
    const h = 1e-6;
    for (const model of MODELS) {
      const r = 1.7;
      expect((discArea(model, r + h) - discArea(model, r - h)) / (2 * h)).toBeCloseTo(circumference(model, r), 5);
      expect(circumference(model, 0)).toBe(0);
    }
  });
});

describe('torus bundles', () => {
  const B = (a: number, b: number, c: number, d: number): Mat2 => [
    [a, b],
    [c, d],
  ];

  it('the cat map [[2, 1], [1, 1]] gives Sol, stretch (3 + √5)/2, H₁ = ℤ', () => {
    const r = analyseBundle(B(2, 1, 1, 1));
    if (!r.valid) throw new Error(r.reason);
    expect(r.geometry).toBe('Sol');
    expect(r.kind).toBe('anosov');
    expect(r.stretch!).toBeCloseTo((3 + Math.sqrt(5)) / 2, 12);
    expect(r.h1Text).toBe('ℤ');
    expect(r.order).toBeNull();
  });

  it('the shear [[1, 1], [0, 1]] gives Nil (the Heisenberg nilmanifold), H₁ = ℤ²', () => {
    const r = analyseBundle(B(1, 1, 0, 1));
    if (!r.valid) throw new Error(r.reason);
    expect(r.geometry).toBe('Nil');
    expect(r.kind).toBe('parabolic');
    expect(r.h1Text).toBe('ℤ²');
    // A shear by n: H₁ = ℤ² ⊕ ℤ/n.
    const r3 = analyseBundle(B(1, 3, 0, 1));
    expect(r3.valid && r3.h1Text).toBe('ℤ² ⊕ ℤ/3');
    const minus = analyseBundle(B(-1, 1, 0, -1));
    expect(minus.valid && minus.geometry).toBe('Nil');
  });

  it('a quarter turn [[0, −1], [1, 0]] gives E³, order 4, H₁ = ℤ ⊕ ℤ/2', () => {
    const r = analyseBundle(B(0, -1, 1, 0));
    if (!r.valid) throw new Error(r.reason);
    expect(r.geometry).toBe('E3');
    expect(r.order).toBe(4);
    expect(r.h1Text).toBe('ℤ ⊕ ℤ/2');
    expect(r.eigenvalues[0].im).toBeCloseTo(1, 12);
  });

  it('the identity gives the 3-torus, H₁ = ℤ³; −I gives order 2 and H₁ = ℤ ⊕ ℤ/2 ⊕ ℤ/2', () => {
    const r = analyseBundle(B(1, 0, 0, 1));
    expect(r.valid && r.geometry).toBe('E3');
    expect(r.valid && r.h1Text).toBe('ℤ³');
    expect(r.valid && r.order).toBe(1);
    const m = analyseBundle(B(-1, 0, 0, -1));
    expect(m.valid && m.order).toBe(2);
    expect(m.valid && m.h1Text).toBe('ℤ ⊕ ℤ/2 ⊕ ℤ/2');
  });

  it('orders 3 and 6 for traces −1 and 1', () => {
    expect(matrixOrder(B(0, -1, 1, -1))).toBe(3);
    expect(matrixOrder(B(1, -1, 1, 0))).toBe(6);
    expect(matrixOrder(B(2, 1, 1, 1))).toBeNull();
    const r = analyseBundle(B(1, -1, 1, 0));
    expect(r.valid && r.h1Text).toBe('ℤ'); // A − I is invertible
  });

  it('determinant −1 is flagged non-orientable: a swap is flat, an Anosov map is Sol', () => {
    const swap = analyseBundle(B(0, 1, 1, 0));
    expect(swap.valid && swap.orientable).toBe(false);
    expect(swap.valid && swap.geometry).toBe('E3');
    expect(swap.valid && swap.order).toBe(2);
    const fib = analyseBundle(B(1, 1, 1, 0));
    expect(fib.valid && fib.geometry).toBe('Sol');
    expect(fib.valid && fib.stretch).toBeCloseTo((1 + Math.sqrt(5)) / 2, 12);
  });

  it('a big trace: [[3, 2], [1, 1]] is Sol with H₁ = ℤ ⊕ ℤ/2', () => {
    // A − I = [[2, 2], [1, 0]] has determinant −2.
    const r = analyseBundle(B(3, 2, 1, 1));
    expect(r.valid && r.geometry).toBe('Sol');
    expect(r.valid && r.h1Text).toBe('ℤ ⊕ ℤ/2');
  });

  it('rejects matrices that are not homeomorphisms of the torus, with a reason', () => {
    for (const A of [B(2, 0, 0, 1), B(1, 2, 2, 4), B(0.5, 0, 0, 2), B(2000, 1, 1999, 1)]) {
      const r = analyseBundle(A);
      expect(r.valid).toBe(false);
      if (!r.valid) expect(r.reason.length).toBeGreaterThan(10);
    }
  });

  it('every valid matrix with entries in −6..6 gets a geometry and finite numbers', () => {
    let count = 0;
    for (let a = -6; a <= 6; a++)
      for (let b = -6; b <= 6; b++)
        for (let c = -6; c <= 6; c++)
          for (let d = -6; d <= 6; d++) {
            const r = analyseBundle(B(a, b, c, d));
            if (!r.valid) continue;
            count++;
            expect(['E3', 'Nil', 'Sol']).toContain(r.geometry);
            if (r.stretch !== null) expect(r.stretch).toBeGreaterThan(1);
            if (r.kind === 'periodic') expect([1, 2, 3, 4, 6]).toContain(r.order);
          }
    expect(count).toBeGreaterThan(100);
  });

  it('the grid map is a bijection, and a finite-order map comes back after its order', () => {
    const n = 37;
    const seen = new Set<number>();
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const [x, y] = torusGridMap(B(2, 1, 1, 1), i, j, n);
        seen.add(x * n + y);
      }
    expect(seen.size).toBe(n * n);
    let p: [number, number] = [5, 11];
    for (let k = 0; k < 6; k++) p = torusGridMap(B(1, -1, 1, 0), p[0], p[1], n);
    expect(p).toEqual([5, 11]);
  });
});

describe('cameras and cells', () => {
  it('the 12 face pairings of the dodecahedral space are 36° from 1, and adjacent faces meet at 120°', () => {
    const g = dodecahedralNeighbours();
    expect(g).toHaveLength(12);
    for (const q of g) expect(distance4('spherical', [0, 0, 0, 1], q)).toBeCloseTo(Math.PI / 5, 12);
    const n = cellFaces('spherical');
    const dots = n.slice(1).map((m) => dot4('spherical', n[0], m));
    // ⟨n, n′⟩ = −cos(dihedral angle): five adjacent faces at 120°.
    expect(dots.filter((d) => Math.abs(d - 0.5) < 1e-12)).toHaveLength(5);
  });

  it('the hyperbolic cell is a right-angled dodecahedron: five faces meet the first at 90°', () => {
    const n = cellFaces('hyperbolic');
    for (const m of n) expect(dot4('hyperbolic', m, m)).toBeCloseTo(1, 12);
    const dots = n.slice(1).map((m) => dot4('hyperbolic', n[0], m));
    expect(dots.filter((d) => Math.abs(d) < 1e-12)).toHaveLength(5);
    // The centre is at distance a from every face: ⟨o, n⟩ = sinh a.
    for (const m of n) expect(dot4('hyperbolic', [0, 0, 0, 1], m)).toBeCloseTo(Math.sinh(HYPERBOLIC_INRADIUS), 12);
  });

  it('moving forward by d covers distance d', () => {
    for (const model of MODELS) {
      const F = turn(startFrame(), 0.4, -0.2);
      const G = moveForward(model, F, 0.37);
      expect(distance4(model, F.p, G.p)).toBeCloseTo(0.37, 12);
      expect(frameError(model, G)).toBeLessThan(1e-12);
    }
  });

  it('frames stay orthonormal (Lorentz form preserved to 1e−12) over 20 000 random moves, turns and wraps', () => {
    for (const model of MODELS) {
      const rng = seededRng(11);
      let F: Frame = startFrame();
      let crossed = 0;
      for (let i = 0; i < 20000; i++) {
        F = turn(F, (rng() - 0.5) * 0.3, (rng() - 0.5) * 0.3);
        F = moveForward(model, F, rng() * 0.2);
        const w = wrapIntoCell(model, F);
        crossed += w.crossed;
        F = renormalise(model, w.frame);
        expect(insideness(model, F.p)).toBeGreaterThan(-1e-9);
      }
      expect(frameError(model, F)).toBeLessThan(1e-12);
      expect(crossed).toBeGreaterThan(100);
    }
  });

  it('a spherical wrap is a deck transformation: the old position is g times the new one', () => {
    const F = moveForward('spherical', startFrame(), 0.5); // past the face at π/10
    const w = wrapIntoCell('spherical', F);
    expect(w.crossed).toBeGreaterThan(0);
    // Distance to the 120 images of the new position: one of them is the old position.
    const p = w.frame.p;
    const g = dodecahedralNeighbours();
    const images = g.map((q) => {
      const a = [q[3], q[0], q[1], q[2]];
      const b = [p[3], p[0], p[1], p[2]];
      // q · p as quaternions (w, x, y, z).
      const prod = [
        a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
        a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
        a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
        a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
      ];
      return [prod[1], prod[2], prod[3], prod[0]] as [number, number, number, number];
    });
    expect(Math.min(...images.map((q) => distance4('spherical', q, F.p)))).toBeLessThan(1e-9);
  });

  it('flying straight through the 3-torus comes back to the start after one room width', () => {
    let F = startFrame();
    for (let i = 0; i < 20; i++) F = wrapIntoCell('flat', moveForward('flat', F, 0.1)).frame;
    expect(distance4('flat', F.p, [0, 0, 0, 1])).toBeLessThan(1e-9);
  });

  it('the cell triangle: 180° in the cube grid, more in the 120-cell, less in the {5,3,4} honeycomb', () => {
    const flat = cellTriangle('flat')!;
    const sph = cellTriangle('spherical')!;
    const hyp = cellTriangle('hyperbolic')!;
    expect(flat.angleSum / DEG).toBeCloseTo(180, 9);
    expect(sph.angleSum / DEG).toBeGreaterThan(180);
    expect(hyp.angleSum / DEG).toBeLessThan(180);
    expect(sph.area).toBeCloseTo(sph.excess, 10);
    expect(hyp.area).toBeCloseTo(-hyp.excess, 10);
  });
});
