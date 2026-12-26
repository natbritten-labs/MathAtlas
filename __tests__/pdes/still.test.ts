import { describe, expect, it } from 'vitest';
import { drape, gaussian, hotFace, leapInCube, leaps, paste, solveBoard } from '@/lib/pdes/laplace';
import { harmonicSolver, meshOf } from '@/lib/pdes/mesh';
import { SHAPES } from '@/lib/pdes/drums';
import { allowed, images, newYard, plume, potential, pushed, suspects, type Room } from '@/lib/pdes/sources';
import { between, characteristics, kindOf, machAngle, march, pokeAnswer, windSpeed, worstDivision } from '@/lib/pdes/families';
import { ballProfile, boxHeat, legendre, pairsOf, rank, regions, sineAmounts } from '@/lib/pdes/separate';
import { makeRng } from '@/lib/mechanics/numerics';

describe('Laplace’s equation', () => {
  it('is met exactly by linear heights and closely by others on a mesh', () => {
    const m = meshOf(SHAPES[2].shape(0.09), 0.09);
    const solve = harmonicSolver(m);
    const straight = solve(m.x.map((x, i) => 1 + 2 * x - m.y[i]));
    straight.forEach((v, i) => expect(v).toBeCloseTo(1 + 2 * m.x[i] - m.y[i], 9));
    const cubic = solve(m.x.map((x, i) => x ** 3 - 3 * x * m.y[i] ** 2));
    cubic.forEach((v, i) => expect(Math.abs(v - (m.x[i] ** 3 - 3 * m.x[i] * m.y[i] ** 2))).toBeLessThan(0.02));
  });
  it('is solved on a board, with walls', () => {
    const [nx, ny] = [30, 12];
    const kind = new Uint8Array(nx * ny).fill(1);
    const value = new Float64Array(nx * ny);
    for (let y = 0; y < ny; y++) {
      kind[y * nx] = kind[y * nx + nx - 1] = 0;
      value[y * nx + nx - 1] = 1;
    }
    solveBoard({ nx, ny, kind, value });
    expect(value[5 * nx + 10]).toBeCloseTo(10 / 29, 6);
  });
  it('drapes a sheet over a pole: the contact is where the floor is, and off it the sheet is harmonic', () => {
    const n = 41;
    const floor = Float64Array.from({ length: n * n }, (_, i) => 0.5 - ((i % n) - 20) ** 2 / 50 - (Math.floor(i / n) - 20) ** 2 / 50);
    const u = new Float64Array(n * n);
    expect(drape(u, floor, n, 1500)).toBeLessThan(1e-9);
    let touching = 0;
    for (let y = 1; y < n - 1; y++)
      for (let x = 1; x < n - 1; x++) {
        const i = y * n + x;
        expect(u[i]).toBeGreaterThanOrEqual(floor[i]);
        const lap = u[i - 1] + u[i + 1] + u[i - n] + u[i + n] - 4 * u[i];
        expect(lap).toBeLessThan(1e-8);
        if (u[i] === floor[i]) touching++;
        else expect(lap).toBeGreaterThan(-1e-8);
      }
    expect(touching).toBeGreaterThan(4);
  });
  it('pastes without a seam', () => {
    const [nx, ny] = [30, 30];
    const base = Float64Array.from({ length: 900 }, (_, i) => 0.3 + 0.01 * (i % nx));
    const patch = Float64Array.from(base, (v) => v + 5);
    const mask = Uint8Array.from({ length: 900 }, (_, i) => (Math.hypot((i % nx) - 15, Math.floor(i / nx) - 15) < 8 ? 1 : 0));
    const p = base.slice();
    paste(p, nx, ny, mask, patch);
    p.forEach((v, i) => expect(v).toBeCloseTo(base[i], 3));
  });
});

describe('walkers', () => {
  const rng = makeRng(5);
  it('agree with a harmonic function in a disc', () => {
    let s = 0;
    for (let k = 0; k < 20000; k++) {
      const stops = leaps((x, y) => 1 - Math.hypot(x, y), 0.5, 0.2, rng.uniform);
      const [x, y] = stops[stops.length - 1];
      s += x * x - y * y;
    }
    expect(s / 20000).toBeCloseTo(0.21, 1);
  });
  it('know the exact chance of leaving a cube through one face', () => {
    for (const d of [2, 3, 7, 30]) expect(hotFace(d, 0) * 2 * d).toBeCloseTo(1, 4);
    // On a square the same number comes from sines and hyperbolic sines.
    let s = 0;
    for (let k = 1; k < 40; k += 2) s += (4 / (Math.PI * k)) * Math.sin((k * Math.PI) / 2) * (Math.sinh((k * Math.PI * 1.4) / 2) / Math.sinh(k * Math.PI));
    expect(hotFace(2, 0.4)).toBeCloseTo(s, 4);
    const g = gaussian(rng.uniform);
    let hits = 0;
    for (let k = 0; k < 4000; k++) if (leapInCube([0.5, 0, 0, 0, 0], g)[0] > 0.9999) hits++;
    expect(Math.abs(hits / 4000 - hotFace(5, 0.5))).toBeLessThan(0.03);
  });
  it('and in a cube of twenty dimensions', () => {
    const start = Float64Array.from({ length: 20 }, (_, i) => (i === 0 ? 0.6 : i === 1 ? 0.2 : 0));
    const g = gaussian(rng.uniform);
    let s = 0;
    for (let k = 0; k < 3000; k++) {
      const e = leapInCube(start, g);
      s += e[0] * e[0] - e[1] * e[1];
    }
    expect(Math.abs(s / 3000 - 0.32)).toBeLessThan(0.05);
  });
});

describe('point sources', () => {
  it('have images that hold every wall', () => {
    const cases: [Room, [number, number], [number, number][]][] = [
      ['wall', [0.3, 0.8], [[-2, 0], [0.4, 0]]],
      ['corner', [0.3, 0.8], [[0, 1.4], [2, 0]]],
      ['gap', [0.3, 0.4], [[0, 1], [0.8, -1]]],
      ['disc', [0.3, 0.4], [[1, 0], [-0.6, 0.8]]],
    ];
    for (const [room, [x, y], rim] of cases) {
      expect(allowed(room, x, y)).toBe(true);
      const u = potential(room, [{ x, y, q: 1 }], -1);
      for (const [a, b] of rim) expect(u(a, b)).toBeCloseTo(0, room === 'gap' ? 2 : 9);
      const v = potential(room, [{ x, y, q: 1 }], 1);
      if (room !== 'disc') {
        const [a, b] = rim[0];
        const e = 1e-4;
        const across = room === 'corner' ? v(a + e, b) - v(a - e, b) : v(a, b + e) - v(a, b - e);
        expect(across / (2 * e)).toBeCloseTo(0, room === 'gap' ? 2 : 6);
      }
      expect(images(room, { x, y, q: 1 }, -1).length).toBeGreaterThan(0);
    }
    expect(potential('disc', [{ x: 0, y: 0, q: 1 }], -1)(0.6, 0.8)).toBeCloseTo(0, 9);
  });
  it('can be swapped with the listener', () => {
    const [nx, ny] = [26, 20];
    const kind = Uint8Array.from({ length: nx * ny }, (_, i) => {
      const [x, y] = [i % nx, Math.floor(i / nx)];
      return x === 0 || y === 0 || x === nx - 1 || y === ny - 1 ? 0 : x === 12 && y < 14 ? 2 : 1;
    });
    const [a, b] = [5 * nx + 4, 9 * nx + 20];
    expect(pushed({ nx, ny, kind }, a)[b]).toBeCloseTo(pushed({ nx, ny, kind }, b)[a], 9);
  });
  it('a leak is found where it is, by asking each sensor once', () => {
    const [nx, ny] = [30, 20];
    const solid = new Uint8Array(nx * ny);
    for (let y = 6; y < 12; y++) solid[y * nx + 15] = 1;
    const yard = newYard(nx, ny, solid, [0.8, 0.2], 0.6, 0.01);
    const leak = 8 * nx + 6;
    const there = plume(yard, leak);
    const sensors = [4 * nx + 22, 10 * nx + 25, 15 * nx + 18];
    const answers = sensors.map((s) => plume(yard, s, true));
    sensors.forEach((s, k) => expect(answers[k][leak] / there[s]).toBeCloseTo(1, 6));
    const map = suspects(answers, sensors.map((s) => 3 * there[s]), 1e-4, solid);
    expect(map.indexOf(Math.max(...map))).toBe(leak);
  });
});

describe('three families', () => {
  it('are told apart by a circle', () => {
    expect(kindOf(0.2, 0.3)).toBe('elliptic');
    expect(kindOf(0.6, 0.8)).toBe('parabolic');
    expect(kindOf(-2, 0)).toBe('hyperbolic');
    for (const [d, b] of [[-2, 0.3], [1.4, 1], [-1, 0.5], [3, 0]])
      for (const a of characteristics(d, b)) {
        const [x, y] = [Math.cos(a), Math.sin(a)];
        expect((1 + d) * y * y - 2 * b * x * y + (1 - d) * x * x).toBeCloseTo(0, 9);
      }
    expect(characteristics(0.1, 0.1)).toEqual([]);
    expect(characteristics(0.6, 0.8)).toHaveLength(1);
  });
  it('answer a poke with solutions', () => {
    const lap = (d: number, b: number, x: number, y: number) => {
      const e = 1e-3;
      const u = (p: number, q: number) => pokeAnswer(d, b, x + p * e, y + q * e);
      return ((1 + d) * (u(1, 0) + u(-1, 0) - 2 * u(0, 0)) + (1 - d) * (u(0, 1) + u(0, -1) - 2 * u(0, 0)) + (b / 2) * (u(1, 1) + u(-1, -1) - u(1, -1) - u(-1, 1))) / (e * e);
    };
    expect(lap(0.4, 0.5, 0.7, -0.3)).toBeCloseTo(0, 4);
    // The wave equation u_xx = u_yy·… with time upwards: inside and outside the cone.
    expect(pokeAnswer(3, 0, 0.2, 1)).toBeGreaterThan(0);
    expect(pokeAnswer(3, 0, 0.2, -1)).toBe(0);
    expect(pokeAnswer(3, 0, 3, 0.1)).toBe(0);
  });
  it('react differently to a speck of dust on one edge', () => {
    const f = Float64Array.from({ length: 64 }, (_, i) => Math.cos((2 * Math.PI * i) / 64));
    const g = f.map((v, i) => v + 1e-6 * Math.cos((2 * Math.PI * 20 * i) / 64));
    const gap = (law: 'laplace' | 'wave' | 'heat') => Math.max(...march(f, law, 3, 1)[2].map((v, i) => Math.abs(v - march(g, law, 3, 1)[2][i])));
    expect(gap('laplace')).toBeCloseTo(1e-6 * Math.cosh(20), 0);
    expect(gap('wave')).toBeLessThan(1.1e-6);
    expect(gap('heat')).toBeLessThan(1e-9);
    const u = between(f, g, 'laplace', 5, 1);
    u[0].forEach((v, i) => expect(v).toBeCloseTo(f[i], 9));
    u[4].forEach((v, i) => expect(v).toBeCloseTo(g[i], 9));
    expect(worstDivision(3, 22)).toBeGreaterThan(20);
  });
  it('blow round a wing as linear theory says', () => {
    // A wedge at twice the speed of sound: Ackeret's rule.
    const wedge = new Float64Array(40).fill(0.1);
    expect(windSpeed(wedge, 2, 0.5, 0.0001)).toBeCloseTo(-0.1 / Math.sqrt(3), 9);
    expect(windSpeed(wedge, 2, -0.1, 0.4)).toBe(0);
    expect(machAngle(2)).toBeCloseTo(Math.PI / 6, 9);
    // A parabolic arc in slow air is fastest in the middle, by 4t/π·… = (4/π)·thickness.
    const arc = Float64Array.from({ length: 400 }, (_, i) => 0.05 * 4 * (1 - 2 * ((i + 0.5) / 400)));
    expect(windSpeed(arc, 0, 0.5, 0)).toBeCloseTo((4 / Math.PI) * 0.1, 2);
    expect(windSpeed(arc, 0.6, 0.5, 0) / windSpeed(arc, 0, 0.5, 0)).toBeCloseTo(1.25, 2);
  });
});

describe('separating variables', () => {
  it('rebuilds a heated side', () => {
    const f = Float64Array.from({ length: 129 }, (_, i) => Math.sin((Math.PI * i) / 128) - 0.4 * Math.sin((5 * Math.PI * i) / 128));
    const b = sineAmounts(f, 12);
    expect(b[0]).toBeCloseTo(1, 9);
    expect(b[4]).toBeCloseTo(-0.4, 9);
    expect(boxHeat(b, 0.8, 0.5, 0.8)).toBeCloseTo(f[64], 9);
    expect(boxHeat(b, 0.8, 0.5, 0)).toBeCloseTo(0, 12);
  });
  it('counts regions within Courant’s bound', () => {
    expect(pairsOf(50)).toEqual([[1, 7], [5, 5], [7, 1]]);
    const n = 180;
    const mode = (m: number, k: number) => Float64Array.from({ length: n * n }, (_, i) => Math.sin((Math.PI * m * ((i % n) + 0.5)) / n) * Math.sin((Math.PI * k * (Math.floor(i / n) + 0.5)) / n));
    expect(regions(mode(3, 4), n).count).toBe(12);
    expect(rank(2)).toBe(1);
    expect(rank(5)).toBe(2);
    expect(regions(mode(3, 4), n).count).toBeLessThanOrEqual(rank(25) + 1);
  });
  it('rings a ball so that the blow gathers on the far side', () => {
    expect(legendre(3, 0.5)[3]).toBeCloseTo(-0.4375, 12);
    const p = ballProfile(180);
    const at = (t: number) => p(t);
    expect(at(0)[0]).toBeGreaterThan(5 * Math.abs(at(0)[90]));
    expect(Math.max(...at(Math.PI).map(Math.abs))).toBe(Math.max(...at(Math.PI).slice(165).map(Math.abs)));
  });
});
