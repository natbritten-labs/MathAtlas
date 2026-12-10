import { describe, expect, it } from 'vitest';
import { diagramOf, findKnot, knotsTo10, knotsTo12 } from '@/lib/knots/table';
import { jones, jonesHalf } from '@/lib/knots/bracket';
import { DiagramError, componentCount, crossingComponents, dtCode, formatPD, isPlanar, linkingNumber, mirror, writhe } from '@/lib/knots/diagram';
import { equals, substitutePower } from '@/lib/knots/poly';
import { MAX_DT_CROSSINGS, diagramFromDTText, dtVisits, edgeLabelPositions, fromDT, parseDT, parsePD } from '@/lib/knots/codes';
import { crossingDirections, mirrorDrawing, reverseComponent, reverseDrawnStrand, signCounts } from '@/lib/knots/orientation';
import { drawDiagram } from '@/lib/knots/layout';
import { braidClosure } from '@/lib/knots/braids';
import { projectCurves } from '@/lib/knots/project';
import { whiteheadLink } from '@/lib/knots/curves';

const knot = (name: string) => diagramOf(findKnot(name)!);
const sameUpToMirror = (a: ReturnType<typeof jones>, b: ReturnType<typeof jones>) => equals(a, b) || equals(a, substitutePower(b, -1));

describe('reading codes', () => {
  it('reads back a printed PD code', () => {
    for (const name of ['3_1', '4_1', '8_17', '10_161']) {
      const d = knot(name);
      expect(equals(jones(parsePD(formatPD(d))), jones(d)), name).toBe(true);
    }
    expect(equals(jones(parsePD('[[1,5,2,4],[3,1,4,6],[5,3,6,2]]')), findKnot('3_1')!.jones)).toBe(true);
  });

  it('rejects broken PD codes with a reason', () => {
    expect(() => parsePD('')).toThrow(DiagramError);
    expect(() => parsePD('X[1,2,3]')).toThrow(DiagramError);
    expect(() => parsePD('X[1,5,2,4] X[3,1,4,6] X[5,3,6,7]')).toThrow(DiagramError);
    expect(() => parsePD('X[0,1,1,0]')).toThrow(DiagramError);
    expect(() => parsePD(Array.from({ length: 31 }, () => 'X[1,1,2,2]').join(' '))).toThrow(DiagramError);
  });

  it('rejects DT lists that are not codes', () => {
    expect(() => parseDT('4 6 3')).toThrow(DiagramError);
    expect(() => parseDT('4 4 2')).toThrow(DiagramError);
    expect(() => parseDT('4 6 10')).toThrow(DiagramError);
    expect(() => parseDT('')).toThrow(DiagramError);
    expect(() => parseDT(Array.from({ length: MAX_DT_CROSSINGS + 1 }, (_, i) => 2 * i + 2).join(' '))).toThrow(DiagramError);
    expect(parseDT('[4, -8, 6, 2]')).toEqual([4, -8, 6, 2]);
  });
});

describe('rebuilding a diagram from a DT code', () => {
  it('gives back every knot up to 10 crossings, up to mirror image, from KnotInfo’s DT code', () => {
    for (const k of knotsTo10().filter((k) => k.crossings > 0)) {
      const res = fromDT(k.dt);
      expect(res, k.name).not.toBeNull();
      expect(isPlanar(res!.diagram)).toBe(true);
      expect(componentCount(res!.diagram)).toBe(1);
      expect(sameUpToMirror(jones(res!.diagram), k.jones), k.name).toBe(true);
    }
  });

  it('does the same for a sample of the 11- and 12-crossing knots', async () => {
    const all = await knotsTo12();
    const sample = all.filter((k) => k.crossings >= 11).filter((_, i) => i % 40 === 0);
    for (const k of sample) {
      const res = fromDT(k.dt);
      expect(res, k.name).not.toBeNull();
      expect(sameUpToMirror(jones(res!.diagram), k.jones), k.name).toBe(true);
    }
  });

  it('reads a typed code back unchanged when the walk starts on top', () => {
    for (const k of knotsTo10().filter((k) => k.crossings > 0 && k.dt[0] > 0)) expect(dtCode(fromDT(k.dt)!.diagram), k.name).toEqual(k.dt);
  });

  it('round-trips through dtCode, and dtVisits agrees with dtCode', () => {
    for (const name of ['3_1', '5_2', '8_19', '9_42', '10_132']) {
      const d = knot(name);
      const code = dtCode(d);
      const back = fromDT(code)!.diagram;
      expect(sameUpToMirror(jones(back), jones(d)), name).toBe(true);
      const visits = dtVisits(d);
      const fromVisits = [...visits].sort((a, b) => a.odd - b.odd).map((v) => v.even);
      expect(fromVisits).toEqual(code);
    }
  });

  it('says when a list of evens is not the code of any planar diagram', () => {
    // The smallest such codes have five crossings; 4 6 8 10 2 is one of seven.
    expect(fromDT([4, 6, 8, 10, 2])).toBeNull();
    expect(() => diagramFromDTText('4 6 8 10 2')).toThrow(DiagramError);
    expect(fromDT([4, 6, 8, 2])).not.toBeNull();
  });

  it('stays quick at the largest size it accepts', () => {
    // T(2,15) has DT code 16 18 … 30 2 4 … 14 and alternates, so all 15 crossings are rebuilt.
    const n = 15;
    const code = Array.from({ length: n }, (_, k) => (k < 8 ? 16 + 2 * k : 2 * (k - 7)));
    const t0 = Date.now();
    const res = fromDT(parseDT(code.join(' ')));
    expect(Date.now() - t0).toBeLessThan(5000);
    expect(res).not.toBeNull();
    expect(Math.abs(writhe(res!.diagram))).toBe(15);
    // A non-realisable code of the largest size searches every choice and still finishes.
    const t1 = Date.now();
    const bad = [4, 6, 8, 10, 2, ...Array.from({ length: MAX_DT_CROSSINGS - 5 }, (_, k) => 12 + 2 * k)];
    fromDT(parseDT(bad.join(' ')));
    expect(Date.now() - t1).toBeLessThan(20000);
  });
});

describe('labels on drawings', () => {
  it('puts every PD edge label once on the drawing', () => {
    for (const name of ['3_1', '4_1', '7_4', '10_161']) {
      const d = knot(name);
      const labels = edgeLabelPositions(d, drawDiagram(d)).map((l) => l.label).sort((a, b) => a - b);
      expect(labels).toEqual(Array.from({ length: 2 * d.x.length }, (_, i) => i + 1));
    }
  });

  it('labels the edges of a projected link too', () => {
    const p = projectCurves(whiteheadLink());
    const labels = edgeLabelPositions(p.diagram, p.drawing).map((l) => l.label);
    expect(new Set(labels).size).toBe(2 * p.diagram.x.length);
  });
});

describe('orientation', () => {
  it('reversing a knot keeps every sign; reversing one link component flips the linking number', () => {
    for (const name of ['3_1', '4_1', '8_17']) {
      const d = knot(name);
      const r = reverseComponent(d, 0);
      expect(r.sign.slice().sort()).toEqual(d.sign.slice().sort());
      expect(writhe(r)).toBe(writhe(d));
      expect(equals(jones(r), jones(d))).toBe(true);
    }
    const hopf = braidClosure([1, 1]);
    const r = reverseComponent(hopf, 1);
    expect(isPlanar(r)).toBe(true);
    expect(linkingNumber(r, 0, 1)).toBe(-linkingNumber(hopf, 0, 1));
    expect(equals(jonesHalf(reverseComponent(r, 1)), jonesHalf(hopf))).toBe(true);
  });

  it('counts signs, and mirroring swaps them', () => {
    const d = knot('5_2');
    const c = signCounts(d);
    expect(c.positive + c.negative).toBe(5);
    expect(signCounts(mirror(d))).toEqual({ positive: c.negative, negative: c.positive });
  });
});

describe('drawings follow orientation changes', () => {
  const cross = (u: [number, number], o: [number, number]) => u[0] * o[1] - u[1] * o[0];
  const check = (d: ReturnType<typeof braidClosure>, dr: ReturnType<typeof drawDiagram>) => {
    const cc = crossingComponents(d);
    dr.crossings.forEach((c, i) => {
      expect(c.sign).toBe(d.sign[i]);
      expect(c.under[0]).toBe(cc[i][0]);
      expect(c.over[0]).toBe(cc[i][1]);
      // The geometry agrees with the sign: over × under points out of the page for +1.
      const { over, under } = crossingDirections(dr, i);
      expect(Math.sign(cross(over, under))).toBe(d.sign[i]);
    });
  };
  it('keeps signs, components and geometry in step', () => {
    const whitehead = braidClosure([1, 1, -2, 1, -2]);
    for (const d of [knot('3_1'), knot('8_17'), braidClosure([1, 1]), whitehead]) {
      const dr = drawDiagram(d);
      check(d, dr);
      check(mirror(d), mirrorDrawing(dr));
      check(reverseComponent(d, 0), reverseDrawnStrand(dr, 0));
      if (componentCount(d) > 1) check(reverseComponent(d, 1), reverseDrawnStrand(dr, 1));
    }
  });
});
