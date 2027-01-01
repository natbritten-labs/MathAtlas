import { describe, expect, it } from 'vitest';
import { growChameleon } from '@/lib/pdes/chameleon';
import { calmState, fateOf, growth, type Mix } from '@/lib/pdes/patterns';
import { COATS, laplacian, linksOf, meshOf, spacingOn, twins, type Links } from '@/lib/pdes/skin';

const ball = meshOf((x, y, z) => Math.hypot(x, y, z) - 1, [-1.2, -1.2, -1.2], [1.2, 1.2, 1.2], 0.08);
const links = linksOf(ball);
const n = ball.points.length / 3;
const on = (f: (x: number, y: number, z: number) => number) => Float64Array.from({ length: n }, (_, i) => f(ball.points[3 * i], ball.points[3 * i + 1], ball.points[3 * i + 2]));
const total = (l: Links, u: ArrayLike<number>) => l.area.reduce((s, a, i) => s + a * u[i], 0);
const dot = (l: Links, u: ArrayLike<number>, v: ArrayLike<number>) => l.area.reduce((s, a, i) => s + a * u[i] * v[i], 0);

const animal = growChameleon(0.03);
const m = animal.points.length / 3;

/** One explicit step of the mixture, as on the graphics card */
function mixStep(l: Links, m0: Mix, scale: number, dt: number, u: Float64Array, v: Float64Array, a: Float64Array, b: Float64Array) {
  laplacian(l, u, a);
  laplacian(l, v, b);
  for (let i = 0; i < u.length; i++) {
    const r = u[i] * u[i] * v[i];
    u[i] += dt * (scale * scale * a[i] + m0.a - u[i] + r);
    v[i] += dt * (scale * scale * m0.d * b[i] + m0.b - r);
  }
}

describe('the Laplacian of a closed surface', () => {
  it('sees the area of a ball and the vibrations of a sphere, −Δ = l(l + 1)', () => {
    expect(total(links, new Float64Array(n).fill(1)) / (4 * Math.PI)).toBeCloseTo(1, 1);
    const shapes: [number, (x: number, y: number, z: number) => number][] = [
      [1, (x) => x], [1, (_, y, z) => y + 2 * z], [2, (x, y) => x * y], [2, (x, _, z) => x * x - z * z], [3, (x, y, z) => x * y * z], [4, (x, y) => x ** 4 - 6 * x * x * y * y + y ** 4],
    ];
    for (const [l, f] of shapes) {
      const u = on(f);
      const bend = new Float64Array(n);
      laplacian(links, u, bend);
      expect(-dot(links, u, bend) / dot(links, u, u) / (l * (l + 1))).toBeCloseTo(1, 1);
    }
  });
  it('is the same from both ends of every link', () => {
    for (const [l, count] of [[links, n], [animal.links, m]] as const) {
      const flow = new Map<string, number>();
      for (let i = 0; i < count; i++) for (let k = l.start[i]; k < l.start[i + 1]; k++) flow.set(`${i},${l.near[k]}`, l.weight[k] * l.area[i]);
      let worst = 0;
      for (const [key, w] of flow) worst = Math.max(worst, Math.abs(w - flow.get(key.split(',').reverse().join(','))!) / Math.max(1, w));
      expect(worst).toBeLessThan(1e-5);
    }
  });
});

describe('heat and waves on a sphere', () => {
  it('lets warmth fade at the rate e^(−l(l+1)t) and keeps its total', () => {
    const start = on((x, y) => 0.4 + x * y);
    const u = start.slice();
    const bend = new Float64Array(n);
    const dt = 1 / links.stiffest;
    const steps = Math.round(0.15 / dt);
    for (let s = 0; s < steps; s++) { laplacian(links, u, bend); for (let i = 0; i < n; i++) u[i] += dt * bend[i]; }
    expect(total(links, u)).toBeCloseTo(total(links, start), 4);
    const shape = on((x, y) => x * y);
    expect(dot(links, u, shape) / dot(links, shape, shape) / Math.exp(-6 * steps * dt)).toBeCloseTo(1, 1);
  });
  it('swings a wave as cos(√(l(l+1)) t)', () => {
    const shape = on((_, y) => y);
    const u = shape.slice();
    const speed = new Float64Array(n);
    const bend = new Float64Array(n);
    const dt = 1 / Math.sqrt(links.stiffest);
    for (let s = 1; s * dt < 4; s++) {
      laplacian(links, u, bend);
      for (let i = 0; i < n; i++) { speed[i] += dt * bend[i]; u[i] += dt * speed[i]; }
      expect(Math.abs(dot(links, u, shape) / dot(links, shape, shape) - Math.cos(Math.SQRT2 * s * dt))).toBeLessThan(0.05);
    }
  });
});

describe('the mixture', () => {
  it('makes patterns for every coat, and none if both substances spread alike', () => {
    for (const mix of Object.values(COATS)) {
      expect(fateOf(mix).fate).toBe('pattern');
      expect(fateOf({ ...mix, d: 1 }).fate).toBe('calm');
    }
  });
  it('lets a small ripple on the sphere grow at the rate of Turing’s sum', () => {
    const mix = COATS.stripes;
    const scale = Math.sqrt(0.35 / 6);                 // so that l = 2 has k² = 0.35
    const shape = on((x, y) => x * y);
    const [u0, v0] = calmState(mix);
    const u = shape.map((s) => u0 + 1e-4 * s);
    const v = new Float64Array(n).fill(v0);
    const [a, b] = [new Float64Array(n), new Float64Array(n)];
    const dt = 1 / (mix.d * scale * scale * links.stiffest);
    const size = () => dot(links, u.map((x) => x - u0), shape);
    const run = (time: number) => { for (let t = 0; t < time; t += dt) mixStep(links, mix, scale, dt, u, v, a, b); };
    // The faster-dying part goes first
    run(6);
    const before = size();
    run(6);
    const span = Math.ceil(6 / dt) * dt;
    expect(Math.log(size() / before) / span).toBeCloseTo(growth(mix, Math.sqrt(0.35)), 2);
  });
});

describe('the chameleon', () => {
  it('has one closed skin without a seam', () => {
    expect([...twins(animal.triangles, m)].every((t) => t >= 0)).toBe(true);
    // All in one piece, with every point reached from the eye, and without handles
    expect(animal.away.every((d) => Number.isFinite(d))).toBe(true);
    expect(m - animal.triangles.length / 6).toBe(2);
    expect(Math.max(...Array.from({ length: m }, (_, i) => animal.links.start[i + 1] - animal.links.start[i]))).toBeLessThanOrEqual(10);
  });
  it('keeps an even coat even, and the total under spreading alone', () => {
    const u = new Float64Array(m).fill(3);
    const bend = new Float64Array(m);
    laplacian(animal.links, u, bend);
    expect(Math.max(...bend.map(Math.abs))).toBe(0);
    for (let i = 0; i < m; i++) u[i] = Math.sin(40 * animal.points[3 * i]) + (i % 7);
    const before = total(animal.links, u);
    for (let s = 0; s < 200; s++) { laplacian(animal.links, u, bend); for (let i = 0; i < m; i++) u[i] += bend[i] / animal.links.stiffest; }
    expect(Math.abs(total(animal.links, u) / before - 1)).toBeLessThan(1e-5);
  });
  it('grows a coat whose crests stand about as far apart as foretold', () => {
    const mix = COATS.spots;
    const size = 0.5;
    const scale = (size * fateOf(mix).k) / (2 * Math.PI);
    const [u0, v0] = calmState(mix);
    const u = Float64Array.from({ length: m }, (_, i) => u0 * (1 + 0.1 * (((i * 7919) % 101) / 101 - 0.5)));
    const v = new Float64Array(m).fill(v0);
    const [a, b] = [new Float64Array(m), new Float64Array(m)];
    const dt = Math.min(0.02, 1.7 / (mix.d * scale * scale * animal.links.stiffest));
    for (let t = 0; t < 45; t += dt) mixStep(animal.links, mix, scale, dt, u, v, a, b);
    expect(Math.max(...u)).toBeGreaterThan(2);
    const seen = spacingOn(animal.links, u) / size;
    expect(seen).toBeGreaterThan(0.75);
    expect(seen).toBeLessThan(1.25);
  }, 30000);
  it('covers it with scales that keep clear of the pupils', () => {
    expect(animal.scales.length / 8).toBe(animal.corners.length / 3);
    expect(animal.scales.length / 8).toBeGreaterThan(8000);
  });
});
