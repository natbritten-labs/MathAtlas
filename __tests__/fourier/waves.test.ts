import { describe, expect, it } from 'vitest';
import {
  beatEnvelope,
  beatFrequency,
  interferenceAmplitude,
  leftWave,
  nodesAndAntinodes,
  pluckedAmplitude,
  powerShares,
  rightWave,
  sineAt,
  standingEnvelope,
  standingWaveRatio,
  superpose,
  synthesizeTone,
  toneAt,
  toneRecipe,
  twoWaves,
  wrapPhase,
  type Sine,
  type ToneId,
  type Travelling,
} from '@/lib/fourier/waves';

describe('sine waves and superposition', () => {
  it('A sin(2πft + φ) has the right amplitude, period and phase', () => {
    const w: Sine = { amp: 2, freq: 5, phase: Math.PI / 2 };
    expect(sineAt(w, 0)).toBeCloseTo(2, 12);
    expect(sineAt(w, 0.2)).toBeCloseTo(sineAt(w, 0), 12);
    expect(sineAt(w, 0.1)).toBeCloseTo(-2, 12);
  });

  it('superposition is the sum', () => {
    const ws: Sine[] = [
      { amp: 1, freq: 3, phase: 0.2 },
      { amp: 0.5, freq: 7, phase: -1 },
    ];
    for (const t of [0, 0.13, 0.77]) expect(superpose(ws, t)).toBeCloseTo(sineAt(ws[0], t) + sineAt(ws[1], t), 12);
  });

  it('the beat envelope bounds the sum and touches it, and matches 2a|cos(πΔf t)| for equal amplitudes', () => {
    const w1: Sine = { amp: 1, freq: 220, phase: 0 };
    const w2: Sine = { amp: 1, freq: 224, phase: 0 };
    let touched = 0;
    for (let i = 0; i < 20000; i++) {
      const t = i / 20000;
      const env = beatEnvelope(w1, w2, t);
      const sum = superpose([w1, w2], t);
      expect(Math.abs(sum)).toBeLessThanOrEqual(env + 1e-9);
      if (Math.abs(Math.abs(sum) - env) < 0.01) touched++;
      expect(env).toBeCloseTo(2 * Math.abs(Math.cos(Math.PI * 4 * t)), 9);
    }
    expect(touched).toBeGreaterThan(100);
    expect(beatFrequency(220, 224)).toBe(4);
  });

  it('negative amplitudes are treated as a half-turn of phase', () => {
    const w1: Sine = { amp: -1, freq: 3, phase: 0 };
    const w2: Sine = { amp: 1, freq: 3, phase: 0 };
    expect(beatEnvelope(w1, w2, 0.3)).toBeCloseTo(0, 12);
  });

  it('interference: constructive in phase, destructive half a cycle apart', () => {
    expect(interferenceAmplitude(1, 0.6, 0)).toBeCloseTo(1.6, 12);
    expect(interferenceAmplitude(1, 0.6, Math.PI)).toBeCloseTo(0.4, 12);
    expect(interferenceAmplitude(1, 1, Math.PI / 2)).toBeCloseTo(Math.SQRT2, 12);
    // Agrees with the peak of the actual sum.
    const d = 1.1;
    let peak = 0;
    for (let i = 0; i < 4000; i++) peak = Math.max(peak, Math.abs(superpose([{ amp: 1, freq: 1, phase: 0 }, { amp: 0.7, freq: 1, phase: d }], i / 4000)));
    expect(peak).toBeCloseTo(interferenceAmplitude(1, 0.7, d), 4);
  });

  it('wraps phases into (−π, π]', () => {
    expect(wrapPhase(3 * Math.PI)).toBeCloseTo(Math.PI, 12);
    expect(wrapPhase(-Math.PI / 2 - 4 * Math.PI)).toBeCloseTo(-Math.PI / 2, 12);
  });
});

describe('standing waves from two travelling waves', () => {
  const base: Travelling = { right: 1, left: 1, k: 2 * Math.PI, omega: 2 * Math.PI, phase: 0 };

  it('each wave moves at speed ω/k in its own direction', () => {
    const w = { ...base, omega: 3 * Math.PI };
    const c = w.omega / w.k;
    expect(rightWave(w, 0.3 + c * 0.2, 0.2)).toBeCloseTo(rightWave(w, 0.3, 0), 12);
    expect(leftWave(w, 0.3 - c * 0.2, 0.2)).toBeCloseTo(leftWave(w, 0.3, 0), 12);
  });

  it('equal amplitudes give 2A sin(kx) cos(ωt): nodes that never move', () => {
    for (const x of [0, 0.5, 1]) for (const t of [0, 0.1, 0.37]) expect(twoWaves(base, x, t)).toBeCloseTo(0, 12);
    for (const x of [0.13, 0.4]) for (const t of [0, 0.21]) expect(twoWaves(base, x, t)).toBeCloseTo(2 * Math.sin(2 * Math.PI * x) * Math.cos(2 * Math.PI * t), 12);
  });

  it('the envelope is the largest swing at each point, found by sampling time', () => {
    const w: Travelling = { right: 1, left: 0.4, k: 3, omega: 5, phase: 0.7 };
    for (const x of [0, 0.3, 1.2, 2]) {
      let peak = 0;
      for (let i = 0; i < 5000; i++) peak = Math.max(peak, Math.abs(twoWaves(w, x, ((2 * Math.PI) / 5) * (i / 5000))));
      expect(peak).toBeCloseTo(standingEnvelope(w, x), 4);
    }
  });

  it('nodes and antinodes alternate every quarter wavelength and sit at the envelope extremes', () => {
    const w: Travelling = { right: 1, left: 0.5, k: 4, omega: 1, phase: 0.3 };
    const { nodes, antinodes } = nodesAndAntinodes(w, 0, 5);
    const lambda = (2 * Math.PI) / w.k;
    expect(nodes.length).toBeGreaterThan(3);
    for (let i = 1; i < nodes.length; i++) expect(nodes[i] - nodes[i - 1]).toBeCloseTo(lambda / 2, 12);
    for (const x of nodes) expect(standingEnvelope(w, x)).toBeCloseTo(0.5, 12);
    for (const x of antinodes) expect(standingEnvelope(w, x)).toBeCloseTo(1.5, 12);
    expect(standingWaveRatio(1, 0.5)).toBe(3);
    expect(standingWaveRatio(1, 1)).toBe(Infinity);
    expect(standingWaveRatio(1, 0)).toBe(1);
  });

  it('degenerate inputs give no nodes rather than looping', () => {
    expect(nodesAndAntinodes({ ...base, k: 0 }, 0, 1).nodes).toEqual([]);
    expect(nodesAndAntinodes(base, 1, 0).nodes).toEqual([]);
    expect(nodesAndAntinodes({ ...base, k: 1e9 }, 0, 10).nodes).toEqual([]);
  });
});

describe('tones from harmonics', () => {
  it('the plucked string formula matches the Fourier sine coefficients of the triangle', () => {
    const p = 0.3;
    const tri = (x: number) => (x < p ? x / p : (1 - x) / (1 - p));
    for (const n of [1, 2, 3, 7]) {
      // b_n = 2 ∫₀¹ tri(x) sin(nπx) dx, by Simpson.
      const m = 20000;
      let s = 0;
      for (let i = 0; i <= m; i++) {
        const x = i / m;
        const w = i === 0 || i === m ? 1 : i % 2 ? 4 : 2;
        s += w * tri(x) * Math.sin(n * Math.PI * x);
      }
      expect(pluckedAmplitude(n, p)).toBeCloseTo((2 * s) / (3 * m), 6);
    }
    // Plucked at a fifth, the fifth harmonic is missing.
    expect(pluckedAmplitude(5, 0.2)).toBeCloseTo(0, 12);
  });

  it('recipes: clarinet has only odd harmonics, bowed string 1/n with 6/π² of the power in the fundamental', () => {
    const cl = toneRecipe('clarinet').partials;
    expect(cl.filter((p) => p.ratio % 2 === 0).every((p) => p.amp === 0)).toBe(true);
    const bowed = toneRecipe('bowed').partials.map((p) => ({ ...p }));
    // With many harmonics the share tends to 6/π²; with 12 it is 1/Σ_{n≤12} 1/n².
    let s = 0;
    for (let n = 1; n <= 12; n++) s += 1 / (n * n);
    expect(powerShares(bowed)[0]).toBeCloseTo(1 / s, 12);
    expect(6 / Math.PI ** 2).toBeLessThan(powerShares(bowed)[0]);
    expect(toneRecipe('bell').partials.some((p) => !Number.isInteger(p.ratio))).toBe(true);
  });

  it('a sine recipe is a sine, and synthesis is normalised, finite and skips partials above Nyquist', () => {
    const sine = toneRecipe('sine').partials;
    expect(toneAt(sine, 100, 0.0025)).toBeCloseTo(1, 12);
    const ids: ToneId[] = ['sine', 'flute', 'clarinet', 'bowed', 'plucked', 'bell'];
    for (const id of ids) {
      const s = synthesizeTone(toneRecipe(id).partials, 220, 8000, 0.2);
      expect(s.length).toBe(1600);
      let peak = 0;
      for (const v of s) {
        expect(Number.isFinite(v)).toBe(true);
        peak = Math.max(peak, Math.abs(v));
      }
      expect(peak).toBeCloseTo(0.9, 5);
    }
    // Every partial above Nyquist: silence, not NaN.
    const silent = synthesizeTone([{ ratio: 1, amp: 1, decay: 0 }], 5000, 8000, 0.1);
    expect(Array.from(silent).every((v) => v === 0)).toBe(true);
    expect(synthesizeTone(sine, 220, 8000, 0).length).toBe(1);
  });
});
