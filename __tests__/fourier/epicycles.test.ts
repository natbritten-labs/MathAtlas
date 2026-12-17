import { describe, expect, it } from 'vitest';
import {
  PRESETS,
  byFrequency,
  chainAt,
  circlesFor,
  closedLength,
  dftPoints,
  drawingRadius,
  epicycles,
  errorByCount,
  penAt,
  presetCurve,
  resampleClosed,
  rmsDistance,
  selfCrossings,
  signedFreq,
  thinPoints,
  traceCurve,
  type Pt,
} from '@/lib/fourier/epicycles';
import { fftComplex } from '@/lib/fourier/fft';
import { seededRandom } from '@/lib/fourier/random';

const finite = (pts: Pt[]) => pts.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));

describe('resampling by arc length', () => {
  it('spaces points evenly round a square', () => {
    const sq = presetCurve('square');
    expect(closedLength(sq)).toBeCloseTo(6, 12);
    const r = resampleClosed(sq, 24);
    expect(r.length).toBe(24);
    for (let i = 0; i < 24; i++) {
      const a = r[i];
      const b = r[(i + 1) % 24];
      // Steps along a side are 0.25 exactly; corners cut the chord shorter.
      expect(Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1])).toBeCloseTo(0.25, 9);
    }
    expect(r[0]).toEqual(sq[0]);
  });

  it('copes with empty, single-point, coincident and non-finite input', () => {
    expect(resampleClosed([], 10)).toEqual([]);
    expect(resampleClosed([[0.3, -0.2]], 4)).toEqual([
      [0.3, -0.2],
      [0.3, -0.2],
      [0.3, -0.2],
      [0.3, -0.2],
    ]);
    expect(resampleClosed([[1, 1], [1, 1], [1, 1]], 3)).toEqual([
      [1, 1],
      [1, 1],
      [1, 1],
    ]);
    const r = resampleClosed([[0, 0], [NaN, 1], [1, 0], [Infinity, 2], [1, 1]], 8);
    expect(r.length).toBe(8);
    expect(finite(r)).toBe(true);
  });

  it('thins a huge drawing to the cap without losing its ends', () => {
    const rand = seededRandom(5);
    const huge: Pt[] = Array.from({ length: 50000 }, () => [rand() * 1e6, rand() * 1e6]);
    const t = thinPoints(huge, 1000);
    expect(t.length).toBe(1000);
    expect(t[0]).toEqual(huge[0]);
    expect(t[999]).toEqual(huge[49999]);
    const r = resampleClosed(huge, 256);
    expect(r.length).toBe(256);
    expect(finite(r)).toBe(true);
  });
});

describe('the DFT of a drawing', () => {
  it('matches the shared FFT (divided by N)', () => {
    const pts = resampleClosed(presetCurve('heart'), 64);
    const a = dftPoints(pts);
    const b = fftComplex(pts.map(([x, y]) => ({ re: x, im: y })));
    for (let k = 0; k < 64; k++) {
      expect(a[k].re).toBeCloseTo(b[k].re / 64, 10);
      expect(a[k].im).toBeCloseTo(b[k].im / 64, 10);
    }
  });

  it('a circle traced anticlockwise is one circle at frequency +1; clockwise at −1', () => {
    const circle = resampleClosed(presetCurve('circle'), 32);
    const cyc = epicycles(circle);
    expect(cyc[0].freq).toBe(0);
    expect(cyc[0].radius).toBeCloseTo(0, 12);
    expect(cyc[1].freq).toBe(1);
    expect(cyc[1].radius).toBeCloseTo(0.8, 2);
    const back = epicycles(circle.slice().reverse());
    expect(back[1].freq).toBe(-1);
  });

  it('all the circles together pass through every sample', () => {
    const pts = resampleClosed(presetCurve('star'), 50);
    const cyc = epicycles(pts);
    for (let j = 0; j < 50; j += 7) {
      const [x, y] = penAt(cyc, cyc.length, j / 50);
      expect(x).toBeCloseTo(pts[j][0], 10);
      expect(y).toBeCloseTo(pts[j][1], 10);
    }
    expect(rmsDistance(pts, cyc, cyc.length)).toBeCloseTo(0, 10);
  });

  it('circles come centre first, then by size; byFrequency orders by |k|', () => {
    const cyc = epicycles(resampleClosed(presetCurve('heart'), 64));
    expect(cyc[0].freq).toBe(0);
    for (let i = 2; i < cyc.length; i++) expect(cyc[i].radius).toBeLessThanOrEqual(cyc[i - 1].radius + 1e-15);
    const f = byFrequency(cyc);
    for (let i = 1; i < f.length; i++) expect(Math.abs(f[i].freq)).toBeGreaterThanOrEqual(Math.abs(f[i - 1].freq));
    expect(signedFreq(5, 8)).toBe(-3);
    expect(signedFreq(3, 8)).toBe(3);
    expect(signedFreq(4, 8)).toBe(-4);
  });

  it('the chain ends at the pen', () => {
    const cyc = epicycles(resampleClosed(presetCurve('trefoil'), 40));
    const joints = chainAt(cyc, 12, 0.37);
    expect(joints.length).toBe(13);
    expect(joints[12][0]).toBeCloseTo(penAt(cyc, 12, 0.37)[0], 12);
    expect(traceCurve(cyc, 5, 100).length).toBe(101);
  });
});

describe('error against the number of circles', () => {
  it("Parseval's identity gives the same error as measuring it", () => {
    for (const id of ['heart', 'square', 'figure-eight'] as const) {
      const pts = resampleClosed(presetCurve(id), 64);
      const cyc = epicycles(pts);
      const errs = errorByCount(cyc);
      for (const m of [0, 1, 3, 10, 30, 64]) expect(errs[m]).toBeCloseTo(rmsDistance(pts, cyc, m), 9);
      for (let m = 1; m < errs.length; m++) expect(errs[m]).toBeLessThanOrEqual(errs[m - 1] + 1e-15);
      expect(errs[64]).toBe(0);
    }
  });

  it('a smooth curve’s error falls much faster than a cornered one’s', () => {
    const errors = (id: 'figure-eight' | 'star') => errorByCount(epicycles(resampleClosed(presetCurve(id), 256)));
    const smooth = errors('figure-eight');
    const cornered = errors('star');
    // Doubling the circles from 40 to 80: geometric decay for the smooth curve, a power law with corners.
    expect(smooth[40] / smooth[80]).toBeGreaterThan(8);
    expect(cornered[40] / cornered[80]).toBeLessThan(4);
    const pts = resampleClosed(presetCurve('circle'), 256);
    expect(circlesFor(errorByCount(epicycles(pts)), drawingRadius(pts), 1e-3)).toBe(2);
  });
});

describe('preset and self-intersecting curves', () => {
  it('every preset is finite', () => {
    for (const p of PRESETS) expect(finite(presetCurve(p.id))).toBe(true);
  });
  it('counts self-crossings', () => {
    expect(selfCrossings(presetCurve('figure-eight'))).toBe(1);
    expect(selfCrossings(presetCurve('square'))).toBe(0);
    expect(selfCrossings(presetCurve('heart'))).toBe(0);
    expect(selfCrossings(presetCurve('trefoil'))).toBeGreaterThan(0);
    expect(selfCrossings([])).toBe(0);
  });
});
