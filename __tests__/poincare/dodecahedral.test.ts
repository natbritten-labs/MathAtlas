import { describe, expect, it } from 'vitest';
import {
  arcPoints,
  createCosetStepper,
  crossFace,
  dodecahedron,
  FLAT_DIHEDRAL_DEGREES,
  glueDodecahedron,
  glueMap,
  oneTwentyCell,
  parseRelators,
  rotateAbout,
  summariseGroup,
} from '@/lib/poincare/dodecahedral';
import { abelianise, enumerateCosets, formatAbelian, PRESENTATIONS, type Presentation } from '@/lib/poincare/groups';
import { qdistance, qnorm, sphereAngle, Q_ONE } from '@/lib/poincare/s3';

const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

describe('the regular dodecahedron', () => {
  const d = dodecahedron();
  it('has 20 corners, 30 edges and 12 pentagonal faces in opposite pairs', () => {
    expect(d.vertices).toHaveLength(20);
    expect(d.edges).toHaveLength(30);
    expect(d.faces).toHaveLength(12);
    for (const f of d.faces) expect(f).toHaveLength(5);
    for (const [, g] of d.edgeFaces) expect(g).toBeGreaterThanOrEqual(0);
    d.opposite.forEach((o, f) => {
      expect(d.opposite[o]).toBe(f);
      expect(dot(d.normals[f], d.normals[o])).toBeCloseTo(-1, 12);
    });
  });
  it('has edge length 2/φ, circumradius √3 and the flat dihedral angle arccos(−1/√5)', () => {
    const phi = (1 + Math.sqrt(5)) / 2;
    for (const [a, b] of d.edges) expect(Math.hypot(...d.vertices[a].map((x, i) => x - d.vertices[b][i]))).toBeCloseTo(2 / phi, 12);
    for (const v of d.vertices) expect(Math.hypot(...v)).toBeCloseTo(Math.sqrt(3), 12);
    // Angle between the outward normals of two faces sharing an edge is 180° minus the dihedral angle.
    const [f, g] = d.edgeFaces[0];
    const between = (Math.acos(dot(d.normals[f], d.normals[g])) * 180) / Math.PI;
    expect(180 - between).toBeCloseTo(FLAT_DIHEDRAL_DEGREES, 10);
    expect(FLAT_DIHEDRAL_DEGREES).toBeCloseTo(116.565, 3);
  });
  it('lists each face anticlockwise seen from outside', () => {
    d.faces.forEach((f, i) => {
      const [a, b, c] = f.map((v) => d.vertices[v]);
      const u = a.map((x, k) => b[k] - x);
      const w = b.map((x, k) => c[k] - x);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      expect(dot(n, d.normals[i])).toBeGreaterThan(0);
    });
  });
});

describe('gluing opposite faces', () => {
  const d = dodecahedron();
  it('a one-tenth turn gives 10 edge classes of 3 and 5 corner classes of 4: Poincaré’s homology sphere', () => {
    for (const twist of [1, -1]) {
      const g = glueDodecahedron(twist)!;
      expect(g.cycles).toHaveLength(10);
      for (const c of g.cycles) expect(c.edges).toHaveLength(3);
      expect(g.vertexClasses).toBe(5);
      for (let k = 0; k < 5; k++) expect(g.vertexClass.filter((x) => x === k)).toHaveLength(4);
      // Three dodecahedra round each edge need 120° angles, more than the flat 116.57°: a spherical dodecahedron.
      expect(g.requiredDihedral).toBe(120);
      expect(g.requiredDihedral).toBeGreaterThan(FLAT_DIHEDRAL_DEGREES);
    }
  });
  it('has Euler characteristic V − E + F − C = 5 − 10 + 6 − 1 = 0, as every closed 3-manifold does', () => {
    expect(glueDodecahedron(1)!.counts).toEqual({ V: 5, E: 10, F: 6, C: 1, euler: 0 });
    for (const t of [3, 5]) expect(glueDodecahedron(t)!.counts.euler).toBe(0);
  });
  it('reads off a presentation of order 120 with trivial H₁', () => {
    const g = glueDodecahedron(1)!;
    expect(g.presentation.generators).toHaveLength(6);
    expect(g.presentation.relators).toHaveLength(10);
    const s = summariseGroup(g.presentation, 20000);
    expect(s.order).toBe(120);
    expect(formatAbelian(s.homology)).toBe('0');
  });
  it('a three-tenths turn gives the Seifert–Weber space: 6 classes of 5 edges, one corner, infinite group, H₁ = (ℤ/5)³', () => {
    const g = glueDodecahedron(3)!;
    expect(g.cycles.map((c) => c.edges.length)).toEqual([5, 5, 5, 5, 5, 5]);
    expect(g.vertexClasses).toBe(1);
    expect(g.requiredDihedral).toBe(72);
    const s = summariseGroup(g.presentation, 20000);
    expect(s.order).toBeNull();
    expect(s.defined).toBe(20000);
    expect(abelianise(g.presentation)).toEqual({ rank: 0, torsion: [5, 5, 5] });
  });
  it('a half turn is x ↦ −x and gives ℝP³, with group ℤ/2', () => {
    const g = glueDodecahedron(5)!;
    expect(g.counts).toEqual({ V: 10, E: 15, F: 6, C: 1, euler: 0 });
    expect(summariseGroup(g.presentation, 1000).order).toBe(2);
    const p = d.vertices[d.faces[0][0]];
    glueMap(d, 0, 5, p).forEach((x, i) => expect(x).toBeCloseTo(-p[i], 12));
  });
  it('edge cycles agree with the classes the corner gluings generate', () => {
    for (const t of [1, 3, 5]) {
      const g = glueDodecahedron(t)!;
      // Both corners of edges in one class lie in classes of corners compatible with the gluing.
      g.cycles.forEach((c, k) => c.edges.forEach((e) => expect(g.edgeClass[e]).toBe(k)));
      expect(g.edgeClass.every((x) => x >= 0)).toBe(true);
      expect(g.cycles.reduce((n, c) => n + c.edges.length, 0)).toBe(30);
    }
  });
  it('rejects twists that do not carry a face onto its opposite', () => {
    expect(glueDodecahedron(0)).toBeNull();
    expect(glueDodecahedron(2)).toBeNull();
    expect(glueDodecahedron(1.5)).toBeNull();
    expect(glueDodecahedron(Number.NaN)).toBeNull();
  });
  it('gluing a face and then its opposite brings a point back', () => {
    const p = [0.3, -0.2, 0.5];
    for (let f = 0; f < 12; f++) {
      const q = glueMap(d, d.opposite[f], 1, glueMap(d, f, 1, p));
      q.forEach((x, i) => expect(x).toBeCloseTo(p[i], 12));
    }
  });
});

describe('flying through the glued dodecahedron', () => {
  const d = dodecahedron();
  it('a point just outside a face comes back just inside the opposite face', () => {
    const n = d.normals[4];
    const p = n.map((x) => x * (d.inradius + 0.01));
    const c = crossFace(d, 1, p)!;
    expect(c.face).toBe(4);
    expect(c.entered).toBe(d.opposite[4]);
    expect(dot(c.point, d.normals[c.entered])).toBeCloseTo(d.inradius - 0.01, 12);
    expect(crossFace(d, 1, c.point)).toBeNull();
  });
  it('leaves an inside point alone', () => {
    expect(crossFace(d, 1, [0, 0, 0])).toBeNull();
    expect(crossFace(d, 1, [0.5, 0.5, 0.5])).toBeNull();
  });
  it('rotateAbout turns anticlockwise about the axis', () => {
    rotateAbout([1, 0, 0], [0, 0, 1], Math.PI / 2).forEach((x, i) => expect(x).toBeCloseTo([0, 1, 0][i], 12));
  });
});

describe('the 120-cell', () => {
  const c = oneTwentyCell();
  it('has 120 cells, 600 corners and 1200 edges', () => {
    expect(c.cells).toHaveLength(120);
    expect(c.vertices).toHaveLength(600);
    expect(c.edges).toHaveLength(1200);
    for (const v of c.vertices) expect(qnorm(v)).toBeCloseTo(1, 12);
    for (const e of c.cellEdges) expect(new Set(e).size).toBe(30);
    for (const f of c.cellFaces) {
      expect(f).toHaveLength(12);
      for (const p of f) expect(p).toHaveLength(5);
    }
  });
  it('puts the cells in shells of 1, 12, 20, 12, 30, 12, 20, 12, 1 at 0°, 36°, 60°, 72°, 90°, 108°, 120°, 144°, 180° from 1', () => {
    expect(c.shellSizes).toEqual([1, 12, 20, 12, 30, 12, 20, 12, 1]);
    c.shellAngles.forEach((a, i) => expect((a * 180) / Math.PI).toBeCloseTo([0, 36, 60, 72, 90, 108, 120, 144, 180][i], 9));
  });
  it('has nearest cell centres 36° apart', () => {
    for (const a of c.cells) {
      let best = Infinity;
      for (const b of c.cells) if (a !== b) best = Math.min(best, sphereAngle(a.centre, b.centre));
      expect(best).toBeCloseTo(Math.PI / 5, 10);
    }
  });
  it('has corners equidistant from the cell centre, and each corner shared by 4 cells', () => {
    c.cells.forEach((cell, i) => {
      const ids = new Set(c.cellFaces[i].flat());
      expect(ids.size).toBe(20);
      for (const v of ids) expect(sphereAngle(cell.centre, c.vertices[v])).toBeCloseTo(c.circumradius, 9);
    });
    const count = new Array(600).fill(0);
    c.cellFaces.forEach((f) => new Set(f.flat()).forEach((v) => count[v]++));
    expect(count.every((n) => n === 4)).toBe(true);
  });
  it('knows each element’s order: 1 of order 1, 1 of 2, 20 of 3, 30 of 4, 24 of 5, 20 of 6, 24 of 10', () => {
    const tally: Record<string, number> = {};
    for (const cell of c.cells) tally[String(cell.order)] = (tally[String(cell.order)] ?? 0) + 1;
    expect(tally).toEqual({ '1': 1, '2': 1, '3': 20, '4': 30, '5': 24, '6': 20, '10': 24 });
    expect(c.cells.find((x) => x.shell === 0)!.centre).toEqual(Q_ONE);
  });
  it('draws arcs on S³ between their ends', () => {
    const [i, j] = c.edges[0];
    const arc = arcPoints(c.vertices[i], c.vertices[j], 8);
    expect(arc).toHaveLength(9);
    for (const q of arc) expect(qnorm(q)).toBeCloseTo(1, 12);
    expect(qdistance(arc[8], c.vertices[j])).toBeLessThan(1e-12);
    expect(qdistance(arc[0], c.vertices[i])).toBeLessThan(1e-12);
    expect(arcPoints(Q_ONE, Q_ONE, 4).every((q) => q === Q_ONE)).toBe(true);
  });
});

describe('typed presentations', () => {
  const names = ['a', 'b'];
  it('turns chains of equations into relators', () => {
    const r = parseRelators('(ab)^2 = a^3 = b^5', names);
    if ('error' in r) throw new Error(r.error);
    expect(r.relators).toHaveLength(2);
    expect(summariseGroup({ generators: names, relators: r.relators }, 5000).order).toBe(120);
  });
  it('accepts the empty text (the free group) and reports errors', () => {
    expect(parseRelators('', names)).toEqual({ relators: [] });
    expect(parseRelators(' , ', names)).toEqual({ relators: [] });
    expect('error' in parseRelators('x', names)).toBe(true);
    expect('error' in parseRelators('a =', names)).toBe(true);
    expect(parseRelators('a = a', names)).toEqual({ relators: [] });
    expect(parseRelators('a = 1', names)).toEqual({ relators: [[1]] });
  });
  it('the binary tetrahedral and octahedral groups have orders 24 and 48; (ab)² = a³ = b⁷ is perfect but enumeration gives up', () => {
    const order = (t: string) => {
      const r = parseRelators(t, names);
      if ('error' in r) throw new Error(r.error);
      return summariseGroup({ generators: names, relators: r.relators }, 5000);
    };
    expect(order('(ab)^2 = a^3 = b^3').order).toBe(24);
    expect(order('(ab)^2 = a^3 = b^4').order).toBe(48);
    const s = order('(ab)^2 = a^3 = b^7');
    expect(s.order).toBeNull();
    expect(s.defined).toBe(5000);
    expect(formatAbelian(s.homology)).toBe('0');
  });
});

describe('the step-by-step coset enumerator', () => {
  const cases: Presentation[] = [
    PRESENTATIONS.binaryIcosahedral,
    PRESENTATIONS.cyclic(5),
    PRESENTATIONS.integers,
    PRESENTATIONS.torus,
    { generators: ['a', 'b'], relators: [[1, 1], [2, 2], [1, 2, 1, 2, 1, 2]] },
    glueDodecahedron(1)!.presentation,
  ];
  it('agrees with enumerateCosets, coset for coset', () => {
    for (const p of cases) {
      const ref = enumerateCosets(p, [], 3000);
      const s = createCosetStepper(p, 3000);
      s.finish();
      expect(s.index()).toBe(ref.index);
      expect(s.stats().defined).toBe(ref.defined);
      expect(s.gaveUp).toBe(ref.index === null);
    }
  });
  it('fills the binary icosahedral table: 120 rows, 480 entries, each row a permutation', () => {
    const s = createCosetStepper(PRESENTATIONS.binaryIcosahedral, 10000);
    let steps = 0;
    while (!s.finished && !s.gaveUp && steps < 10000) {
      s.step();
      steps++;
    }
    expect(s.index()).toBe(120);
    expect(s.stats()).toEqual({ defined: 388, live: 120, filled: 480, columns: 4 });
    const rows = s.rows(1000);
    expect(rows).toHaveLength(120);
    for (let k = 0; k < 4; k++) expect(new Set(rows.map((r) => r.row[k])).size).toBe(120);
  });
  it('handles the trivial group and reports what each step changed', () => {
    const t = createCosetStepper(PRESENTATIONS.trivial, 100);
    expect(t.finished).toBe(true);
    expect(t.index()).toBe(1);
    expect(t.step().kind).toBe('done');
    const s = createCosetStepper(PRESENTATIONS.cyclic(3), 100);
    const first = s.step();
    expect(first.kind).toBe('scan');
    expect(first.changed.length).toBeGreaterThan(0);
    s.finish();
    expect(s.finished).toBe(true);
    expect(s.index()).toBe(3);
  });
});
