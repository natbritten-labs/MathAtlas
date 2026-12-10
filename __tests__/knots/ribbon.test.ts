import { describe, expect, it } from 'vitest';
import { componentCount, connectedSum, isPlanar, mirror } from '@/lib/knots/diagram';
import { jones } from '@/lib/knots/bracket';
import { equals } from '@/lib/knots/poly';
import { diagramOf, findKnot, knotsTo10, knotsTo12 } from '@/lib/knots/table';
import { bandMove, bandsOf, findRibbonMovie, reducesToUnlink, searchRibbonMovie, simplifyFrames } from '@/lib/knots/ribbon';

const knot = (name: string) => diagramOf(findKnot(name)!);

describe('ribbon movies', () => {
  it('band moves keep the diagram planar and every crossing sign', () => {
    const d = knot('6_1');
    for (const b of bandsOf(d)) {
      const r = bandMove(d, b);
      expect(isPlanar(r)).toBe(true);
      expect(r.sign).toEqual(d.sign);
      expect(componentCount(r)).toBe(2); // an oriented saddle on a knot always splits it in two
    }
  });

  it('never finds a ribbon movie for a knot KnotInfo says is not slice (to 10 crossings)', () => {
    for (const k of knotsTo10()) {
      if (k.crossings === 0 || k.fourGenus === 0) continue;
      expect(findRibbonMovie(diagramOf(k))).toBeNull();
    }
  });

  it('every movie found starts at the knot, has one saddle, and ends in two crossingless circles', () => {
    for (const name of ['8_20', '9_46', '10_140']) {
      const m = findRibbonMovie(knot(name))!;
      expect(m).not.toBeNull();
      expect(m.frames[0].event).toBe('start');
      expect(m.frames.filter((f) => f.event === 'saddle')).toHaveLength(1);
      const last = m.frames[m.frames.length - 1].diagram;
      expect(last.x).toHaveLength(0);
      expect(last.loops).toBe(2);
    }
  });

  it('finds movies for the square knot and 6_1 after R2 moves, and the diagrams are still those knots', () => {
    const t = knot('3_1');
    const square = connectedSum(t, mirror(t));
    for (const d of [square, knot('6_1')]) {
      const s = searchRibbonMovie(d);
      expect(s.movie).not.toBeNull();
      expect(s.moves).toBeGreaterThan(0);
      expect(equals(jones(s.diagram), jones(d))).toBe(true);
    }
  });

  it('finds the Kinoshita–Terasaka knot ribbon on its own diagram, but not the Conway knot', async () => {
    const all = await knotsTo12();
    const kt = diagramOf(all.find((k) => k.name === '11n_42')!);
    const conway = diagramOf(all.find((k) => k.name === '11n_34')!);
    expect(findRibbonMovie(kt)).not.toBeNull();
    expect(findRibbonMovie(conway)).toBeNull();
  });

  it('simplifies an unlink to circles and stops on a knot', () => {
    expect(reducesToUnlink(bandMove(knot('8_20'), findRibbonMovie(knot('8_20'))!.band))).toBe(true);
    expect(reducesToUnlink(knot('3_1'))).toBe(false);
    expect(simplifyFrames({ x: [], sign: [], loops: 2 })).toEqual([]);
    const capped = searchRibbonMovie(knot('3_1'), { maxMoves: 1, maxSeed: 3 });
    expect(capped.movie).toBeNull();
    expect(capped.tried).toBe(4);
  });
});
