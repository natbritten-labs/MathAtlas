import { describe, expect, it } from 'vitest';
import { diagramOf, findKnot, knotsTo10 } from '@/lib/knots/table';
import { jones, jonesHalf } from '@/lib/knots/bracket';
import { alexanderPolynomial } from '@/lib/knots/alexander';
import { componentCount, connectedSum, linkingNumber, mirror } from '@/lib/knots/diagram';
import { equals, format } from '@/lib/knots/poly';
import { drawDiagram, strandPieces } from '@/lib/knots/layout';
import { gaussLinking, projectCurves, viewRotation } from '@/lib/knots/project';
import { borromeanRings, braidCurve, cableCurve, circleCurve, fitCurves, hopfLink, liftDrawing, torusCurve, trefoilCurve, whiteheadDouble, whiteheadLink } from '@/lib/knots/curves';
import { braidClosure } from '@/lib/knots/braids';
import { scramble, tangledUnknot } from '@/lib/knots/examples';
import { diagramCurves } from '@/lib/knots/curves';
import { isPlanar } from '@/lib/knots/diagram';
import { DEFAULT_RELAX, chainCurves, makeChain, minSegmentGap, relaxStep, roundness } from '@/lib/knots/relax';

const knot = (name: string) => diagramOf(findKnot(name)!);

describe('drawing PD codes by circle packing', () => {
  it('draws every knot up to 10 crossings so that its shadow gives back the same knot', () => {
    for (const k of knotsTo10().slice(1)) {
      const d = diagramOf(k);
      const dr = drawDiagram(d);
      expect(dr.crossings.length).toBe(d.x.length);
      for (const s of dr.strands) for (const p of s) expect(Number.isFinite(p[0]) && Number.isFinite(p[1]), k.name).toBe(true);
      const back = projectCurves(liftDrawing(dr));
      expect(back.diagram.x.length, k.name).toBe(d.x.length);
      expect(equals(jones(back.diagram), k.jones), k.name).toBe(true);
      expect(strandPieces(dr, 0.04).length, k.name).toBe(d.x.length);
    }
  });

  it('draws composites and links', () => {
    const s = connectedSum(knot('3_1'), knot('3_1'));
    const dr = drawDiagram(s);
    expect(equals(jones(projectCurves(liftDrawing(dr)).diagram), jones(s))).toBe(true);
    const unknot = drawDiagram({ x: [], sign: [], loops: 1 });
    expect(unknot.strands.length).toBe(1);
  });
});

describe('curves in space', () => {
  it('projects torus knots to the right knots from any direction', () => {
    const views = [viewRotation(0, 0), viewRotation(0.7, 0.4), viewRotation(2.1, -1.2)];
    for (const R of views) {
      expect(equals(jones(projectCurves(torusCurve(2, 3), R).diagram), findKnot('3_1')!.jones)).toBe(true);
      expect(equals(jones(projectCurves(torusCurve(3, 4), R).diagram), findKnot('8_19')!.jones)).toBe(true);
      expect(componentCount(projectCurves(torusCurve(3, 6), R).diagram)).toBe(3);
      expect(componentCount(projectCurves(torusCurve(2, 4), R).diagram)).toBe(2);
    }
    expect(projectCurves(torusCurve(2, 4)).diagram.x.length).toBe(4);
  });

  it('builds braid closures that match the PD closure', () => {
    for (const w of [[1, 1, 1], [1, -2, 1, -2], [1, 1, 2, -1, -3, 2, -3], [-1, -1, 2, -1, 2, -1, 3, -2, -2, 3, 3]]) {
      const curve = braidCurve(w);
      expect(equals(jonesHalf(projectCurves(curve).diagram), jonesHalf(braidClosure(w)))).toBe(true);
    }
  });

  it('measures linking by the Gauss integral and by counting crossings, and they agree', () => {
    const h = hopfLink();
    const p = projectCurves(h, viewRotation(0.3, 0.5));
    expect(Math.abs(gaussLinking(h[0], h[1]))).toBeCloseTo(1, 6);
    expect(gaussLinking(h[0], h[1])).toBeCloseTo(linkingNumber(p.diagram, 0, 1), 6);
    const b = borromeanRings();
    for (const [i, j] of [[0, 1], [1, 2], [0, 2]]) expect(Math.abs(gaussLinking(b[i], b[j]))).toBeLessThan(1e-6);
    const bd = projectCurves(b, viewRotation(0.4, 0.3)).diagram;
    expect(equals(jonesHalf(bd), jonesHalf(braidClosure([1, -2, 1, -2, 1, -2])))).toBe(true);
    const w = whiteheadLink();
    expect(Math.abs(gaussLinking(w[0], w[1]))).toBeLessThan(1e-6);
    const wd = projectCurves(w, viewRotation(0.2, 0.9)).diagram;
    expect(componentCount(wd)).toBe(2);
    // Not the unlink: the unlink of two components has V = −s − s⁻¹.
    expect(format(jonesHalf(wd), 's')).not.toBe('−s − s⁻¹');
  });

  it('makes cables with the right Alexander polynomial: Δ(C₂,₁(K)) = Δ_K(t²)·Δ_T(2,1)', () => {
    const tref = fitCurves(torusCurve(2, 3, 300))[0];
    const cab = cableCurve(tref, 2, 1);
    const d = projectCurves(cab, viewRotation(0.3, 0.2)).diagram;
    expect(componentCount(d)).toBe(1);
    expect(alexanderPolynomial(d)).toEqual([1, 0, -1, 0, 1]);
    const c23 = projectCurves(cableCurve(tref, 2, 13), viewRotation(0.1, 0.3)).diagram;
    // Δ_K(t²)·Δ_{T(2,13)}(t)
    expect(alexanderPolynomial(c23).length).toBe(5 + 12);
  });

  it('makes untwisted Whitehead doubles with Alexander polynomial 1 but nontrivial Jones polynomial', () => {
    const tref = fitCurves(torusCurve(2, 3, 300))[0];
    for (const clasp of [1, -1] as const) {
      const wd = whiteheadDouble(tref, 0, clasp);
      const d = projectCurves([wd], viewRotation(0.25, 0.35)).diagram;
      expect(alexanderPolynomial(d)).toEqual([1]);
      expect(format(jones(d))).not.toBe('1');
    }
    const unknotDouble = projectCurves([whiteheadDouble(circleCurve(2, 200), 0, 1)], viewRotation(0.2, 0.3)).diagram;
    expect(format(jones(unknotDouble))).toBe('1');
    const twisted = projectCurves([whiteheadDouble(circleCurve(2, 200), 1, 1)], viewRotation(0.2, 0.3)).diagram;
    expect(alexanderPolynomial(twisted).length).toBe(3);
  });
});

describe('relaxation', () => {
  it('keeps a trefoil a trefoil, even when dragged hard', () => {
    const chain = makeChain([trefoilCurve(120)], 120);
    const startGap = minSegmentGap(chain);
    expect(startGap).toBeGreaterThan(0);
    for (let i = 0; i < 400; i++) {
      const pin = i < 200 ? { bead: 5, target: [8, -8, 8] as [number, number, number] } : undefined;
      const info = relaxStep(chain, DEFAULT_RELAX, pin);
      expect(Number.isFinite(info.energy)).toBe(true);
      expect(info.moved).toBeLessThanOrEqual(0.5 * info.gap + 1e-12);
    }
    const d = projectCurves(chainCurves(chain), viewRotation(0.37, 0.61)).diagram;
    // The classic parametrisation is the left-handed trefoil.
    expect(equals(jones(d), jones(mirror(knot('3_1'))))).toBe(true);
  });

  it('opens an unknot into a round circle', () => {
    const chain = makeChain([circleCurve(2, 120).map(([x, y], i) => [x + 0.8 * Math.sin(3 * i * 0.05), y * 0.4, 0.5 * Math.sin(i * 0.15)] as [number, number, number])], 100);
    const before = roundness(chainCurves(chain)[0]);
    for (let i = 0; i < 2000; i++) relaxStep(chain);
    const after = roundness(chainCurves(chain)[0]);
    expect(after).toBeLessThan(before);
    expect(after).toBeLessThan(0.05);
  });

  it('untangles a scrambled unknot without ever letting strands touch', () => {
    for (const seed of [4, 10]) {
      const chain = makeChain(diagramCurves(tangledUnknot(4, seed)), 140);
      let gap = Infinity;
      for (let i = 0; i < 8000; i++) gap = Math.min(gap, relaxStep(chain).gap);
      expect(gap).toBeGreaterThan(1e-3);
      const d = projectCurves(chainCurves(chain), viewRotation(0.3, 0.4)).diagram;
      expect(d.x.length).toBe(0);
    }
  });
});

describe('the relaxation comes to rest', () => {
  it('an opened unknot stops moving, so the viewer can stop stepping it', () => {
    const chain = makeChain(diagramCurves(tangledUnknot(4, 10)), 140);
    let moved = 1;
    for (let i = 0; i < 9000; i++) moved = relaxStep(chain).moved / chain.spacing;
    expect(moved).toBeLessThan(0.002);
  });
});

describe('relaxing scrambled knots', () => {
  it('never changes the knot, however tangled the start', () => {
    for (const name of ['3_1', '4_1', '5_2', '6_1']) {
      for (const seed of [3, 5]) {
        const d = scramble(knot(name), 2, seed);
        const chain = makeChain(diagramCurves(d), 140);
        for (let i = 0; i < 2500; i++) relaxStep(chain);
        const seen = projectCurves(chainCurves(chain), viewRotation(0.2, 0.9)).diagram;
        expect(equals(jones(seen), jones(d))).toBe(true);
      }
    }
  });
});

describe('examples built by moves', () => {
  it('scrambles diagrams without changing the knot', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const u = tangledUnknot(4, seed);
      expect(isPlanar(u)).toBe(true);
      expect(format(jones(u))).toBe('1');
      for (const name of ['3_1', '4_1', '5_2']) {
        const s = scramble(knot(name), 3, seed, true);
        expect(isPlanar(s)).toBe(true);
        expect(equals(jones(s), jones(knot(name)))).toBe(true);
      }
    }
  });
});
