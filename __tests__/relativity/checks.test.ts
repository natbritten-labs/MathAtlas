import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { onStep } from '@/components/Relativity/shared/kit';
import { placeName } from '@/components/Relativity/Seeing/StarshipSkyDemo';
import { bestDarkEnergy, profileMatter, sigmasForTwo } from '@/lib/relativity/cosmology';
import { burst } from '@/lib/relativity/particles';
import { geodesic, makeMetric, smooth } from '@/lib/relativity/geometry';
import { corrected, HUBBLE_VALUES } from '@/lib/relativity/data/hubble';
import { GW_H1, GW_H1_ASD, GW_L1, GW_L1_ASD, GW_RATE, GW_SCALE, GW_START } from '@/lib/relativity/data/gw250114';
import { emissionTime, seenOnBody, unit, type Vec3 } from '@/lib/relativity/seeing';
import { BALL, brightening, streetRay, traceStreet } from '@/lib/relativity/street';
import { loadDetector, matchedFilter } from '@/lib/relativity/waves';

/** Formulas worked out here on their own, not taken from the code under test. */
describe('the street, checked from outside', () => {
  const both = { contraction: true, delay: true };
  /** When light left a point of the street that is at (x, y, z/γ) now and comes nearer at β; found by halving. */
  const left = (x: number, y: number, z: number, beta: number, received: number) => {
    const at = (t: number) => Math.hypot(x, y, z * Math.sqrt(1 - beta * beta) - beta * t);
    let [lo, hi] = [-1e5, received];
    for (let i = 0; i < 200; i++) {
      const m = (lo + hi) / 2;
      if (at(m) > received - m) hi = m;
      else lo = m;
    }
    return lo;
  };
  it('shows points off the axis where their light left them, with the Doppler factor of that direction', () => {
    for (const beta of [0.3, 0.65, 0.95]) for (const x of [-3, 0.4, 2.6]) for (const y of [-1.35, 2]) for (const z of [-40, -0.5, 0.7, 12]) {
      const g = 1 / Math.sqrt(1 - beta * beta);
      const seen: Vec3 = [x, y, z / g - beta * left(x, y, z, beta, 0)];
      const d = unit(seen);
      streetRay(d, beta, both).forEach((v, i) => expect(v).toBeCloseTo(unit([x, y, z])[i], 9));
      const h = 1e-3;
      const slowed = (left(x, y, z, beta, h) - left(x, y, z, beta, -h)) / (2 * h) / g;
      expect(slowed * g * (1 - beta * d[2])).toBeCloseTo(1, 3);
      expect(emissionTime([x, y, z / g], [0, 0, -beta], 0)).toBeCloseTo(left(x, y, z, beta, 0), 6);
    }
  });
  it('gives a ball a circle for an outline on the sky at any speed and distance', () => {
    // Rays that graze a ball, sent back into the camera's view, all lie on one circle: their tips lie in a plane.
    const c: Vec3 = [-BALL.across, 0, 3];
    const far = Math.hypot(...c);
    const axis = unit(c);
    const u = unit([axis[2], 0, -axis[0]]);
    const v: Vec3 = [axis[1] * u[2] - axis[2] * u[1], axis[2] * u[0] - axis[0] * u[2], axis[0] * u[1] - axis[1] * u[0]];
    const [s, k] = [BALL.radius / far, Math.sqrt(1 - (BALL.radius / far) ** 2)];
    for (const beta of [0, 0.65, 0.99]) {
      const rim = Array.from({ length: 24 }, (_, i) => {
        const a = (i * Math.PI) / 12;
        const r = [0, 1, 2].map((q) => k * axis[q] + s * (Math.cos(a) * u[q] + Math.sin(a) * v[q])) as Vec3;
        const n = 1 + beta * r[2];
        return [(r[0] * Math.sqrt(1 - beta * beta)) / n, (r[1] * Math.sqrt(1 - beta * beta)) / n, (r[2] + beta) / n] as Vec3;
      });
      rim.forEach((d, i) => {
        // The street's own rule sends each of them back to the grazing ray.
        const back = streetRay(d, beta, both);
        expect(back[0] * axis[0] + back[1] * axis[1] + back[2] * axis[2]).toBeCloseTo(k, 10);
        const [a, b, e] = [rim[0], rim[8], rim[16]].map((q) => [0, 1, 2].map((j) => d[j] - q[j]));
        const volume = a[0] * (b[1] * e[2] - b[2] * e[1]) - a[1] * (b[0] * e[2] - b[2] * e[0]) + a[2] * (b[0] * e[1] - b[1] * e[0]);
        expect(Math.abs(volume), `${beta} ${i}`).toBeLessThan(1e-12);
      });
    }
  });
  it('keeps the photographed ball round close by', () => {
    // The seen points of a sphere all lie inside one cone that many of them touch.
    const tips = Array.from({ length: 6000 }, (_, i) => {
      const z = 1 - (2 * i + 1) / 6000;
      const q = Math.sqrt(1 - z * z);
      return unit(seenOnBody([0.5 * q * Math.cos(i * 2.399963), 0.5 * q * Math.sin(i * 2.399963), 0.5 * z], 0.9, 0, 2).seen);
    });
    const span = (axis: number) => Math.max(...tips.map((t) => t[axis])) - Math.min(...tips.map((t) => t[axis]));
    expect(span(0) / span(2)).toBeCloseTo(1, 1);
  });
  it('brightens sunlit paint as a hotter black body', () => {
    const planck = (nm: number, kelvin: number) => 1 / (nm ** 5 * Math.expm1(14387770 / (nm * kelvin)));
    for (const D of [0.46, 1, 2.17]) expect(brightening(D)).toBeCloseTo(planck(560, 5800 * D) / planck(560, 5800), 8);
  });
  it('hangs the balls in the street, and never loses the box or ball behind a farther wall', () => {
    const eye: Vec3 = [0, 1.35, 0];
    // Straight at the centre of a ball, ahead and behind: red or cream, not wall.
    for (const cell of [0, 1, -1, -2]) {
      const side = ((cell % 2) + 2) % 2 ? 1 : -1;
      const c = traceStreet(eye, unit([-side * BALL.across, 0, cell * 4 + BALL.along]));
      expect(c[0]).toBeGreaterThan(0.6);
    }
  });
  it('has the same numbers in the shader', () => {
    const glsl = readFileSync('components/Relativity/Seeing/streetShader.ts', 'utf8');
    expect(glsl).toContain(`vec3(-s * ${BALL.across}, ${BALL.up}, z + ${BALL.along.toFixed(1)})`);
    expect(glsl).toContain((14387770 / 5800 / 560).toFixed(5));
  });
});

describe('the evidence, as stated on the page', () => {
  const all = { supernovae: true, rulers: true, cmb: true };
  it('prefers changing dark energy by less than DESI’s own 3.8σ with the same supernovae', () => {
    const s = sigmasForTwo(profileMatter(-1, 0, all).chi2 - bestDarkEnergy(all).chi2);
    expect(s).toBeGreaterThan(2.5);
    expect(s).toBeLessThan(3.2);
  });
  it('sets the distance network 7.1σ from SPT, ACT and Planck', () => {
    const [a, b] = ['SPT, ACT, Planck', 'Distance Network'].map((n) => HUBBLE_VALUES.find((v) => v.name === n)!);
    expect((b.value - a.value) / Math.hypot(a.error, b.error)).toBeCloseTo(7.05, 1);
    expect(corrected(b, 0.2, 0).value).toBeLessThan(b.value);
  });
  it('finds GW250114 at a signal-to-noise ratio close to the catalogue’s 78.6, and nothing before it', () => {
    const window = [Math.round((-0.2 - GW_START) * GW_RATE), Math.round((0.2 - GW_START) * GW_RATE)] as const;
    expect([GW_RATE, ...window]).toEqual([2048, 2662, 3482]);
    const sites = [loadDetector('H', GW_H1, GW_H1_ASD, GW_SCALE), loadDetector('L', GW_L1, GW_L1_ASD, GW_SCALE)];
    const m = sites.map((d) => matchedFilter(d, 73 / 1.8, 73 - 73 / 1.8, 400, GW_RATE, window));
    expect(Math.hypot(m[0].snr, m[1].snr)).toBeGreaterThan(77);
    expect(Math.hypot(m[0].snr, m[1].snr)).toBeLessThan(80);
    // Pure noise gives a root mean square of √2 when time and phase are free.
    const quiet = Array.from(m[1].series.slice(200, 1800));
    expect(Math.sqrt(quiet.reduce((a, b) => a + b * b, 0) / quiet.length)).toBeCloseTo(Math.SQRT2, 0);
    expect(Math.max(...quiet)).toBeLessThan(6);
  });
});

describe('small helpers', () => {
  it('draws the metric’s straightest lines from long steps as accurately as from short ones', () => {
    const hill = makeMetric(['x', 'y'], { 'x,x': '1 + 4*x^2*exp(-2*(x^2+y^2))', 'x,y': '4*x*y*exp(-2*(x^2+y^2))', 'y,y': '1 + 4*y^2*exp(-2*(x^2+y^2))' });
    for (let k = 0; k < 12; k++) {
      const start = [Math.cos(k / 2), Math.sin(k / 2)];
      const line = smooth(geodesic(hill, [-1.7, -0.45], start, 4.5, { tolerance: 1e-5, hMax: 4.5 / 11 }));
      const fine = geodesic(hill, [-1.7, -0.45], start, 4.5, { tolerance: 1e-9 }).points;
      for (const p of fine) {
        // Distance from each exact point to the drawn line, piece by piece.
        const off = Math.min(...line.slice(1).map((b, i) => {
          const a = line[i];
          const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
          const t = Math.max(0, Math.min(1, ((p.x[0] - a[0]) * dx + (p.x[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
          return Math.hypot(p.x[0] - a[0] - t * dx, p.x[1] - a[1] - t * dy);
        }));
        expect(off).toBeLessThan(0.006);
      }
    }
  });
  it('lets a collision keep its momentum and energy', () => {
    const masses = [0.938, 0.938, 91.19];
    for (const [M, drift] of [[93.1, 0], [200, 0.6], [5000, 0.99]]) {
      const v = burst(M, masses, drift);
      const g = v.map((q) => 1 / Math.sqrt(1 - q.x * q.x - q.y * q.y));
      const sum = (f: (i: number) => number) => masses.reduce((a, _, i) => a + f(i), 0);
      const G = 1 / Math.sqrt(1 - drift * drift);
      expect(sum((i) => masses[i] * g[i]) / (G * M)).toBeCloseTo(1, 6);
      expect(sum((i) => masses[i] * g[i] * v[i].x) / (G * M)).toBeCloseTo(drift, 6);
      expect(sum((i) => masses[i] * g[i] * v[i].y) / M).toBeCloseTo(0, 6);
    }
  });
  it('never prints one star’s name over another, and leaves out what does not fit', () => {
    const taken: [number, number, number, number][] = [];
    for (let i = 0; i < 12; i++) {
      const b = placeName([180 + 3 * i, 150 + 2 * i], 50, taken, 358, 300);
      if (!b) continue;
      for (const q of taken) expect(b[0] < q[2] && q[0] < b[2] && b[1] < q[3] && q[1] < b[3]).toBe(false);
      taken.push(b);
    }
    expect(taken.length).toBeGreaterThan(3);
    expect(taken.length).toBeLessThan(12);
  });
});

describe('settings in share links', () => {
  it('keeps every slider value on a step that the shared slider accepts when a link is opened', () => {
    for (const [value, min, max, step] of [[1.23576, 0, 3, 0.01], [0.593420002, -0.1, 0.95, 0.01], [1 / Math.sqrt(2), 0.25, 1.3, 0.05], [0, 0, Math.PI, 0.01], [99, 0, Math.PI, 0.01], [-7, -4, 8, 0.01]] as const) {
      const v = onStep(value, min, max, step);
      const ticks = (v - min) / step;
      expect(Math.abs(ticks - Math.round(ticks))).toBeLessThan(1e-7);
      expect(v).toBeGreaterThanOrEqual(min);
      expect(v).toBeLessThanOrEqual(max);
      expect(onStep(v, min, max, step)).toBe(v);
      if (value >= min && value <= max) expect(Math.abs(v - value)).toBeLessThanOrEqual(step / 2 + 1e-9);
    }
  });
});
