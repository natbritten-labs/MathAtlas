import { describe, expect, it } from 'vitest';
import { NecklaceCounter, tiles } from '@/components/GroupTheory/Actions/NecklaceCounter';
import { PaintedSolid } from '@/components/GroupTheory/Actions/PaintedSolid';
import { SolidFromAPoint } from '@/components/GroupTheory/Actions/SolidFromAPoint';
import { allowed, faceCounts, grow, landmarkNear, setting, type Family } from '@/lib/group-theory/orbit-solids';
import { seeded } from '@/lib/group-theory/perm';
import { length, sub, unit } from '@/lib/group-theory/solids';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Group theory demos: groups in action', { SolidFromAPoint, PaintedSolid, NecklaceCounter });

/** Corners and faces of each solid with equal sides, from the standard tables. */
const TABLE: Record<string, [corners: number, faces: Record<number, number>]> = {
  tetrahedron: [4, { 3: 4 }], octahedron: [6, { 3: 8 }], cube: [8, { 4: 6 }], icosahedron: [12, { 3: 20 }], dodecahedron: [20, { 5: 12 }],
  cuboctahedron: [12, { 3: 8, 4: 6 }], icosidodecahedron: [30, { 3: 20, 5: 12 }],
  'truncated tetrahedron': [12, { 3: 4, 6: 4 }], 'truncated octahedron': [24, { 4: 6, 6: 8 }], 'truncated cube': [24, { 3: 8, 8: 6 }], 'truncated icosahedron': [60, { 5: 12, 6: 20 }], 'truncated dodecahedron': [60, { 3: 20, 10: 12 }],
  rhombicuboctahedron: [24, { 3: 8, 4: 18 }], rhombicosidodecahedron: [60, { 3: 20, 4: 30, 5: 12 }],
  'truncated cuboctahedron': [48, { 4: 12, 6: 8, 8: 6 }], 'truncated icosidodecahedron': [120, { 4: 30, 6: 20, 10: 12 }],
  'snub cube': [24, { 3: 32, 4: 6 }], 'snub dodecahedron': [60, { 3: 80, 5: 12 }],
};

describe('solids from a point', () => {
  it('each landmark gives the solid it is named after, with equal sides', () => {
    for (const family of ['tetrahedral', 'octahedral', 'icosahedral'] as Family[]) {
      const s = setting(family);
      for (const l of s.landmarks) for (const mirrors of [false, true]) {
        if (!allowed(l, mirrors)) continue;
        const g = grow(s, l.at, mirrors);
        const [corners, faces] = TABLE[l.name];
        expect(g.corners.length, l.name).toBe(corners);
        expect(Object.fromEntries(faceCounts(g)), l.name).toEqual(faces);
        const sides = g.edges.map(([a, b]) => length(sub(g.corners[a], g.corners[b])));
        expect(Math.max(...sides) - Math.min(...sides), l.name).toBeLessThan(1e-6);
      }
    }
  });
  it('orbit times stabiliser is the order, for points anywhere, and the solid closes up', () => {
    const r = seeded(3);
    for (const family of ['tetrahedral', 'octahedral', 'icosahedral'] as Family[]) for (const mirrors of [false, true]) {
      const s = setting(family);
      const order = s.turns.length * (mirrors ? 2 : 1);
      for (let k = 0; k < 12; k++) {
        const g = grow(s, unit([r() - 0.5, r() - 0.5, r() - 0.5]), mirrors);
        expect(g.corners.length * g.staying).toBe(order);
        expect(g.corners.length - g.edges.length + g.faces.length).toBe(2);
      }
      for (const l of s.landmarks) if (allowed(l, mirrors)) {
        const g = grow(s, l.at, mirrors);
        expect(g.corners.length * g.staying).toBe(order);
        expect(s.landmarks[landmarkNear(s, l.at, mirrors)!.index].name).toBe(l.name);
      }
    }
  });
  it('tiles fit their box', () => {
    for (const n of [1, 5, 24, 60, 240]) {
      const { columns, size } = tiles(n, 600, 380);
      expect(columns * size).toBeLessThanOrEqual(600 + 1e-9);
      expect(Math.ceil(n / columns) * size).toBeLessThanOrEqual(380 + 1e-9);
    }
  });
});
