import { describe, expect, it, vi } from 'vitest';
import {
  chainProfile,
  chainState,
  cigarCurvature,
  cigarDiscArea,
  cigarFlow,
  cigarMarker,
  cigarRadius,
  cylinderRadius,
  cylinderRatio,
  deepestNeck,
  findNecks,
  MAX_NECK,
  pinchEstimate,
  ROUND_RATIO,
  runSummary,
  runTime,
  runWithSurgery,
  startSurgeryRun,
  stepSurgeryRun,
  surgery,
  validChain,
} from '@/lib/poincare/neck';
import { advance, flowStatus, poleSlopes, profile, range, roundSphere, type RicciState } from '@/lib/poincare/ricci';

vi.setConfig({ testTimeout: 30_000 });

function allFinite(state: RicciState): boolean {
  const p = profile(state);
  return [state.psi, state.len, p.kRad, p.kTan, p.scalar, p.psiS].every((a) => Array.from(a).every(Number.isFinite));
}

/** Slice radius at arclength s (true metric), by linear interpolation along the meridian. */
function radiusAt(state: RicciState, s: number): number {
  const p = profile(state);
  const S = Array.from(p.s, (v) => v / state.scale);
  for (let i = 0; i < S.length - 1; i++)
    if (s <= S[i + 1]) {
      const u = (s - S[i]) / (S[i + 1] - S[i]);
      return (state.psi[i] + u * (state.psi[i + 1] - state.psi[i])) / state.scale;
    }
  return 0;
}

describe('chains of bulbs', () => {
  it('rejects nonsense and accepts sensible chains', () => {
    expect(validChain({ bulbs: [1, 1], necks: [0.3] })).toBe(true);
    expect(validChain({ bulbs: [1], necks: [] })).toBe(true);
    expect(validChain({ bulbs: [1, 1], necks: [] })).toBe(false);
    expect(validChain({ bulbs: [1, 1], necks: [0] })).toBe(false);
    expect(validChain({ bulbs: [1, 1], necks: [MAX_NECK + 0.01] })).toBe(false);
    expect(validChain({ bulbs: [1, NaN], necks: [0.3] })).toBe(false);
    expect(validChain({ bulbs: [], necks: [] })).toBe(false);
    expect(chainState(2, { bulbs: [1, -1], necks: [0.3] })).toBeNull();
  });

  it('builds a single bulb as a round sphere of that radius', () => {
    const p = chainProfile({ bulbs: [1.3], necks: [] })!;
    const L = p.s[p.s.length - 1];
    expect(L).toBeCloseTo(Math.PI * 1.3, 3);
    expect(Math.max(...p.r)).toBeCloseTo(1.3, 3);
  });

  it('has the chosen neck radius, smooth poles and positive scalar curvature', () => {
    for (const [bulbs, necks] of [
      [[1, 1], [0.3]],
      [[1.3, 0.7], [0.3]],
      [[1, 1, 1], [0.3, 0.4]],
      [[1, 1], [MAX_NECK]],
    ] as [number[], number[]][]) {
      const s = chainState(2, { bulbs, necks }, 160)!;
      expect(allFinite(s)).toBe(true);
      const found = findNecks(s);
      expect(found).toHaveLength(necks.length);
      found.forEach((neck, j) => expect(neck.radius).toBeCloseTo(necks[j], 2));
      const [a, b] = poleSlopes(s);
      expect(a).toBeCloseTo(1, 2);
      expect(b).toBeCloseTo(-1, 2);
      expect(range(profile(s).scalar)!.min).toBeGreaterThan(0);
    }
  });

  it('puts bulb 0 at the top pole', () => {
    const s = chainState(2, { bulbs: [1.4, 0.7], necks: [0.3] }, 120)!;
    const neck = deepestNeck(s)!;
    expect(neck.bulbs[0]).toBeCloseTo(1.4, 2);
    expect(neck.bulbs[1]).toBeCloseTo(0.7, 2);
  });
});

describe('the neckpinch', () => {
  it('a symmetric dumbbell pinches at its centre, in finite time, at a time refinement agrees on', () => {
    const times = [80, 160].map((N) => {
      const s = chainState(2, { bulbs: [1, 1], necks: [0.3] }, N)!;
      expect(advance(s, { maxSteps: 1e6, neckRatio: 0.01 })).toBe('neckPinch');
      expect(allFinite(s)).toBe(true);
      const neck = deepestNeck(s)!;
      expect(neck.s / profile(s).length).toBeCloseTo(0.5, 3);
      return s.t;
    });
    expect(Math.abs(times[0] - times[1]) / times[1]).toBeLessThan(0.01);
  });

  it('an asymmetric dumbbell pinches closer to the smaller bulb', () => {
    for (const bulbs of [
      [1.3, 0.7],
      [0.7, 1.3],
    ]) {
      const s = chainState(2, { bulbs, necks: [0.3] }, 120)!;
      const smallAtBottom = bulbs[1] < bulbs[0];
      const fromSmall = (st: RicciState) => {
        const f = deepestNeck(st)!.s / profile(st).length;
        return smallAtBottom ? 1 - f : f;
      };
      const before = fromSmall(s);
      expect(advance(s, { maxSteps: 1e6, neckRatio: 0.01 })).toBe('neckPinch');
      expect(fromSmall(s)).toBeLessThan(before - 0.005);
    }
  });

  it('the same profile on a surface rounds out instead of pinching', () => {
    const s = chainState(1, { bulbs: [1, 1], necks: [0.3] }, 80)!;
    expect(advance(s, { maxSteps: 1e6, extinctRatio: 0.05 })).toBe('extinct');
    expect(findNecks(s)).toHaveLength(0);
  });

  it('knows the exact cylinder', () => {
    expect(cylinderRadius(2, 1, 0.375)).toBeCloseTo(0.5, 12);
    expect(cylinderRadius(3, 1, 0.125)).toBeCloseTo(Math.sqrt(0.5), 12);
    expect(cylinderRadius(2, 1, 0.5)).toBeNull();
    expect(cylinderRadius(1, 0.7, 10)).toBe(0.7);
    expect(cylinderRadius(2, -1, 0)).toBeNull();
    expect(cylinderRatio(2, 0.5, 0, 0.125)).toBeCloseTo(1, 12);
    expect(cylinderRatio(2, 0.5, 1, 1)).toBeNull();
    expect(cylinderRatio(1, 0.5, 0, 1)).toBeNull();
    expect(pinchEstimate([[0, 1]])).toBeNull();
    expect(pinchEstimate([[0, 1], [0, 0.5]])).toBeNull();
    expect(pinchEstimate([[0, 0.5], [1, 0.6]])).toBeNull();
    const est = pinchEstimate([
      [0, 1],
      [0.25, Math.sqrt(0.5)],
    ])!;
    expect(est.rate).toBeCloseTo(2, 12);
    expect(est.T).toBeCloseTo(0.5, 12);
  });

  it('the neck becomes a round cylinder as it pinches', () => {
    const s = chainState(2, { bulbs: [1, 1], necks: [0.3] }, 120)!;
    const history: [number, number][] = [];
    const shape: [number, number][] = [];
    let status = 'running';
    while (status === 'running') {
      status = advance(s, { maxSteps: 2, neckRatio: 2e-3 });
      const neck = deepestNeck(s)!;
      history.push([s.t, neck.radius]);
      shape.push([neck.depth, neck.kRad / neck.kTan]);
    }
    expect(status).toBe('neckPinch');
    const { T, rate } = pinchEstimate(history)!;
    // ψ² falls at the cylinder's rate 2(n − 1) = 2 at the end.
    expect(rate).toBeGreaterThan(1.8);
    expect(rate).toBeLessThan(2.2);
    const ratioAtDepth = (d: number) => {
      const k = shape.findIndex(([depth]) => depth < d);
      return cylinderRatio(2, history[k][1], history[k][0], T)!;
    };
    const r1 = ratioAtDepth(0.2);
    const r2 = ratioAtDepth(0.03);
    const r3 = ratioAtDepth(0.01);
    expect(Math.abs(r3 - 1)).toBeLessThan(0.06);
    expect(Math.abs(r3 - 1)).toBeLessThan(Math.abs(r1 - 1));
    expect(Math.abs(r2 - 1)).toBeLessThan(Math.abs(r1 - 1));
    // Locally: K_rad / K_tan → 0 at the neck.
    const local = shape.find(([depth]) => depth < 0.01)![1];
    expect(Math.abs(local)).toBeLessThan(0.1);
    expect(Math.abs(local)).toBeLessThan(Math.abs(shape[0][1]));
  });
});

describe('surgery', () => {
  const pinching = () => {
    const s = chainState(2, { bulbs: [1, 1], necks: [0.3] }, 80)!;
    advance(s, { maxSteps: 1e6, neckRatio: 0.1 });
    return s;
  };

  it('refuses to cut near a pole or where the profile is steep', () => {
    const s = pinching();
    expect(surgery(s, 0)).toBeNull();
    expect(surgery(s, 1)).toBeNull();
    expect(surgery(s, s.len.length - 1)).toBeNull();
    expect(surgery(s, 2.5)).toBeNull();
    // On a round sphere a quarter of the way down the slope is −sin(π/4)... steep: not a neck.
    const round = roundSphere(2, 1, 80)!;
    expect(surgery(round, 10)).toBeNull();
  });

  it('gives two valid pieces with smooth poles, round caps of the neck radius, and the time of surgery', () => {
    const s = pinching();
    const neck = deepestNeck(s)!;
    const cut = surgery(s, neck.index)!;
    expect(cut.cut.radius).toBeCloseTo(neck.radius, 12);
    for (const piece of cut.pieces) {
      expect(allFinite(piece)).toBe(true);
      expect(piece.t).toBe(s.t);
      expect(piece.len.length).toBe(s.len.length);
      const [a, b] = poleSlopes(piece);
      expect(a).toBeCloseTo(1, 1);
      expect(b).toBeCloseTo(-1, 1);
      expect(findNecks(piece)).toHaveLength(0);
      expect(flowStatus(piece)).toBe('running');
    }
    // Each piece is the old profile up to the cut plus a round cap of length π/2 × the neck radius.
    const top = profile(cut.pieces[0]).length;
    expect(top).toBeCloseTo(neck.s + (Math.PI / 2) * neck.radius, 2);
    expect(cut.capAt[0]).toBeCloseTo(neck.s, 12);
  });

  it('leaves the profile alone away from the cut', () => {
    const s = pinching();
    const neck = deepestNeck(s)!;
    const L = profile(s).length;
    const [top, bottom] = surgery(s, neck.index)!.pieces;
    const Lb = profile(bottom).length;
    const capB = Lb - (L - neck.s);
    for (let k = 1; k < 20; k++) {
      const sTop = (neck.s - 0.2) * (k / 20);
      expect(radiusAt(top, sTop)).toBeCloseTo(radiusAt(s, sTop), 2);
      const sBottom = neck.s + 0.2 + (L - neck.s - 0.2) * (k / 20);
      expect(radiusAt(bottom, capB + sBottom - neck.s)).toBeCloseTo(radiusAt(s, sBottom), 2);
    }
  });

  it('a symmetric dumbbell: one surgery, two pieces that vanish round at the same time', () => {
    const run = runWithSurgery(chainState(2, { bulbs: [1, 1], necks: [0.3] }, 80)!, 0.06)!;
    const sum = runSummary(run);
    expect(sum.finished).toBe(true);
    expect(sum.surgeries).toBe(1);
    expect(sum.leaves).toHaveLength(2);
    expect(sum.allRound).toBe(true);
    const cut = run.events.find((e) => e.kind === 'surgery')!;
    expect(cut.radius!).toBeLessThanOrEqual(0.06);
    expect(cut.radius!).toBeGreaterThan(0.04);
    const ends = run.events.filter((e) => e.kind === 'vanished').map((e) => e.time);
    expect(Math.abs(ends[0] - ends[1])).toBeLessThan(1e-3);
    expect(sum.extinction).toBeCloseTo(Math.max(...ends), 12);
    for (const id of sum.leaves) expect(run.pieces[id].roundness!).toBeLessThan(ROUND_RATIO);
  });

  it('a 3-bulb chain: two surgeries, three pieces, each vanishing round', () => {
    const run = runWithSurgery(chainState(2, { bulbs: [1, 1.1, 1], necks: [0.3, 0.3] }, 80)!, 0.06)!;
    const sum = runSummary(run);
    expect(sum.surgeries).toBe(2);
    expect(sum.leaves).toHaveLength(3);
    expect(run.events.filter((e) => e.kind === 'vanished')).toHaveLength(3);
    expect(sum.allRound).toBe(true);
    // The piece tree: the original was cut, and every piece but the root has a parent that was cut.
    expect(run.pieces[0].status).toBe('cut');
    for (const p of run.pieces.slice(1)) expect(run.pieces[p.parent!].children).toContain(p.id);
    // Caps: the original has none; every leaf has at least one.
    for (const id of sum.leaves) expect(run.pieces[id].caps.top || run.pieces[id].caps.bottom).toBe(true);
  });

  it('a 4-bulb chain: three surgeries and four round pieces, at either end of the threshold range', () => {
    for (const h of [0.02, 0.15]) {
      const run = runWithSurgery(chainState(2, { bulbs: [1, 1, 1, 1], necks: [0.3, 0.3, 0.3] }, 80)!, h)!;
      const sum = runSummary(run);
      expect(sum.surgeries).toBe(3);
      expect(sum.leaves).toHaveLength(4);
      expect(sum.allRound).toBe(true);
    }
  });

  it('steps a run in pieces, keeps the clocks together, and validates its threshold', () => {
    expect(startSurgeryRun(roundSphere(2, 1, 40)!, 0)).toBeNull();
    expect(startSurgeryRun(roundSphere(2, 1, 40)!, NaN)).toBeNull();
    const initial = chainState(2, { bulbs: [1, 1], necks: [0.3] }, 60)!;
    const run = startSurgeryRun(initial, 0.06)!;
    expect(runTime(run)).toBe(0);
    stepSurgeryRun(run, 50, 0.01);
    expect(runTime(run)).toBeGreaterThanOrEqual(0.01);
    expect(runTime(run)).toBeLessThan(0.02);
    // The starting state is not touched.
    expect(initial.t).toBe(0);
    let guard = 0;
    while (!run.done && guard++ < 1000) stepSurgeryRun(run, 2000);
    expect(run.done).toBe(true);
    expect(runTime(run)).toBeCloseTo(runSummary(run).extinction!, 12);
  });
});

describe('the cigar soliton', () => {
  it('has ψ = tanh s and curvature 2 sech² s = 2/(1 + r²)', () => {
    for (const r of [0, 0.5, 1, 3, 10]) {
      const s = Math.asinh(r);
      expect(cigarRadius(s)).toBeCloseTo(r / Math.sqrt(1 + r * r), 12);
      expect(cigarCurvature(s)).toBeCloseTo(2 / (1 + r * r), 12);
    }
    expect(cigarCurvature(1000)).toBe(0);
  });

  it('has disc areas 2π log cosh ρ: like the plane near the tip, like a cylinder far out', () => {
    expect(cigarDiscArea(0)).toBe(0);
    // Numerical ∫ 2π tanh s ds.
    let sum = 0;
    const M = 20000;
    for (let k = 0; k < M; k++) sum += 2 * Math.PI * Math.tanh((3 * (k + 0.5)) / M) * (3 / M);
    expect(cigarDiscArea(3)).toBeCloseTo(sum, 6);
    expect(cigarDiscArea(0.01) / (Math.PI * 0.01 ** 2)).toBeCloseTo(1, 3);
    expect(cigarDiscArea(1000) / (2 * Math.PI * (1000 - Math.LN2))).toBeCloseTo(1, 9);
    expect(Number.isFinite(cigarDiscArea(1e6))).toBe(true);
    expect(cigarDiscArea(-1)).toBeNaN();
  });

  it('is steady under Ricci flow: the shape stays put while marked points slide towards the tip', () => {
    const times = [0, 0.1, 0.25, 0.5];
    const snaps = cigarFlow(times)!;
    expect(snaps).toHaveLength(4);
    for (const snap of snaps) {
      for (let i = 1; i < snap.r.length; i++) {
        expect(Math.abs(snap.psi[i] - cigarRadius(snap.s[i]))).toBeLessThan(5e-3);
        expect(Math.abs(snap.s[i] - cigarMarker(snap.r[i], snap.t))).toBeLessThan(1e-2);
        expect(Math.abs(snap.k[i] - cigarCurvature(snap.s[i]))).toBeLessThan(0.05);
      }
      expect(Math.abs(snap.k[0] - 2)).toBeLessThan(0.1);
    }
    // The marked point at r = 5 has moved a long way in arclength, though the shape has not changed.
    const i5 = snaps[0].r.findIndex((r) => r >= 5);
    expect(snaps[0].s[i5] - snaps[3].s[i5]).toBeGreaterThan(0.8);
  });

  it('rejects bad times', () => {
    expect(cigarFlow([0.2, 0.1])).toBeNull();
    expect(cigarFlow([-1])).toBeNull();
    expect(cigarFlow([NaN])).toBeNull();
    expect(cigarFlow([0], 10, 3)).toBeNull();
    expect(cigarFlow([])).toEqual([]);
  });
});
