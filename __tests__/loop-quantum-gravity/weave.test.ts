import { describe, expect, it } from 'vitest';
import { BARBERO_IMMIRZI, PLANCK_LENGTH } from '@/lib/loop-quantum-gravity/constants';
import { add, cross, dot, norm, scale, sub, vec, type Vec3 } from '@/lib/loop-quantum-gravity/geometry';
import { areaGap, areaInSquareMetres, totalArea } from '@/lib/loop-quantum-gravity/spectra';
import {
  CELL_METRES, crossingDensity, crossingsIn, distanceToRing, foldHeight, linkingNumber, MEAN_DENSITY, nearestRings, restingPlace, RING_RADIUS, ringFrame, RINGS,
  sheetCrossings, shownPlace, type Ring, type Shape, type Sheet,
} from '@/lib/loop-quantum-gravity/weave';

const FLAT: Shape = { folds: [], sway: 0, pulls: [] };
const BENT: Shape = {
  folds: [{ wave: 0.48, height: 0.4, turn: 1.3, phase: 0.4 }, { wave: 0.24, height: 0.7, turn: 0.8, phase: 2 }], sway: 1,
  pulls: [{ at: vec(0.3, 0.2, 0.1), by: vec(0.6, 0.5, -0.3), hold: 1, ripple: 0, gone: 0 }, { at: vec(-1, 0.5, 0.4), by: vec(0.2, 0.3, 0.2), hold: 0.3, ripple: 0.17, gone: 1.1 }],
};

/** Numbers that look random but are the same every time */
function dice(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}
const direction = (roll: () => number) => {
  const z = 2 * roll() - 1;
  const a = 2 * Math.PI * roll();
  return vec(Math.sqrt(1 - z * z) * Math.cos(a), Math.sqrt(1 - z * z) * Math.sin(a), z);
};
const facing = (centre: Vec3, normal: Vec3, half: number): Sheet => {
  const [u, v] = ringFrame(normal);
  return { centre, normal, u, v, half };
};
const onRing = (ring: Ring, turn: number) => {
  const [u, v] = ringFrame(ring.normal);
  return add(ring.centre, add(scale(u, RING_RADIUS * Math.cos(turn)), scale(v, RING_RADIUS * Math.sin(turn))));
};
/** Gauss's double integral, which gives the linking number without looking for crossings */
function gauss(a: Ring, b: Ring, n = 120): number {
  let sum = 0;
  const step = (2 * Math.PI) / n;
  for (let i = 0; i < n; i++) {
    const p = onRing(a, i * step);
    const dp = scale(cross(a.normal, sub(p, a.centre)), step);
    for (let j = 0; j < n; j++) {
      const q = onRing(b, j * step);
      const dq = scale(cross(b.normal, sub(q, b.centre)), step);
      const r = sub(p, q);
      sum += dot(r, cross(dp, dq)) / norm(r) ** 3;
    }
  }
  return sum / (4 * Math.PI);
}
const moved = (ring: Ring, x: number, y: number, z: number): Ring => ({ centre: add(ring.centre, vec(x, y, z)), normal: ring.normal });
/** Every ring near a given one, with its number and cube */
const around = (ring: Ring, reach: number) => RINGS.flatMap((other, which) => {
  const found: { ring: Ring; which: number; cube: [number, number, number] }[] = [];
  for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) {
    const r = moved(other, x, y, z);
    const d = norm(sub(r.centre, ring.centre));
    if (d > 1e-9 && d < reach) found.push({ ring: r, which, cube: [x, y, z] });
  }
  return found;
});

describe('the rings', () => {
  it('are each linked once with six others, and with no more', () => {
    for (const ring of RINGS) {
      const links = around(ring, 2 * RING_RADIUS + 0.2).map((o) => linkingNumber(ring, o.ring));
      expect(links.filter((l) => l !== 0)).toHaveLength(6);
      expect(links.every((l) => Math.abs(l) <= 1)).toBe(true);
    }
  });

  it('have the linking numbers of the Gauss integral, up to one sign for all', () => {
    const pairs = around(RINGS[0], 1.2).map((o) => [linkingNumber(RINGS[0], o.ring), gauss(RINGS[0], o.ring)]);
    const linked = pairs.filter(([l]) => l !== 0);
    const sign = Math.sign(linked[0][0] * linked[0][1]);
    expect(linked).toHaveLength(6);
    for (const [l, g] of pairs) expect(sign * g).toBeCloseTo(l, 2);
  });

  it('hang together as one endless weave', () => {
    // Walk from ring to linked ring, staying inside a block of 7 × 7 × 7 cubes
    const seen = new Set(['0,0,0,0']);
    const queue: [number, number, number, number][] = [[0, 0, 0, 0]];
    const links = RINGS.map((ring) => around(ring, 1.2).filter((o) => linkingNumber(ring, o.ring) !== 0));
    while (queue.length) {
      const [which, x, y, z] = queue.pop()!;
      for (const o of links[which]) {
        const cube = [x + o.cube[0], y + o.cube[1], z + o.cube[2]];
        const key = [o.which, ...cube].join();
        if (seen.has(key) || cube.some((c) => Math.abs(c) > 3)) continue;
        seen.add(key);
        queue.push([o.which, cube[0], cube[1], cube[2]]);
      }
    }
    // Every ring of the first cube, and of the cube next to it each way: repeating those steps reaches them all
    for (let which = 0; which < 4; which++) for (const cube of ['0,0,0', '1,0,0', '0,1,0', '0,0,1', '-1,0,0', '0,-1,0', '0,0,-1']) expect(seen.has(`${which},${cube}`)).toBe(true);
  });

  it('never touch: the threads stay at least a third of a radius apart', () => {
    let least = Infinity;
    for (const { ring } of around(RINGS[0], 2 * RING_RADIUS + 0.4)) for (let i = 0; i < 400; i++) least = Math.min(least, distanceToRing(onRing(RINGS[0], (Math.PI * i) / 200), ring));
    expect(least).toBeGreaterThan(0.178); // the shader counts on this
    expect(least).toBeGreaterThan(RING_RADIUS / 3);
  });

  it('are all alike: the four screws carry one set of neighbours to the next', () => {
    const spacing = (ring: Ring) => around(ring, 1.3).map((o) => norm(sub(o.ring.centre, ring.centre)).toFixed(6)).sort();
    for (const ring of RINGS) expect(spacing(ring)).toEqual(spacing(RINGS[0]));
  });
});

describe('area by counting', () => {
  it('gives each crossing the value of the module’s area spectrum', () => {
    const { length } = sheetCrossings(FLAT, facing(vec(0, 0, 0), vec(0, 0, 1), 1.5));
    expect(length * areaGap()).toBeCloseTo(totalArea(new Array(length).fill(0.5)), 9);
    expect(areaGap()).toBeCloseTo(4 * Math.sqrt(3) * Math.PI * BARBERO_IMMIRZI, 12);
  });

  it('makes a cube 5.8 Planck lengths wide, so that a ring is about 10⁻³⁴ metres across', () => {
    expect(CELL_METRES / PLANCK_LENGTH).toBeCloseTo(5.78, 2);
    expect(areaInSquareMetres(MEAN_DENSITY * areaGap())).toBeCloseTo(CELL_METRES ** 2, 80);
    expect((2 * RING_RADIUS * CELL_METRES) / 1e-34).toBeCloseTo(0.96, 2);
  });

  it('needs about 7 × 10⁶⁴ crossings for a square centimetre', () => {
    expect(crossingsIn(1e-4) / 1e64).toBeCloseTo(7.4, 1);
  });

  it('meets between 90% and 104% of the average number of threads, whichever way a sheet faces', () => {
    const roll = dice(4);
    const all = Array.from({ length: 4000 }, () => crossingDensity(direction(roll)) / MEAN_DENSITY);
    expect(all.reduce((a, b) => a + b) / all.length).toBeCloseTo(1, 2);
    const corner = crossingDensity(vec(1, 1, 1)) / MEAN_DENSITY;
    const face = crossingDensity(vec(0, 0, 1)) / MEAN_DENSITY;
    expect(corner).toBeCloseTo(0.900, 3);
    expect(face).toBeCloseTo(1.040, 3);
    expect(Math.min(...all)).toBeGreaterThanOrEqual(corner - 1e-9);
    expect(Math.max(...all)).toBeLessThanOrEqual(face + 1e-9);
  });

  it('counts close to that on large sheets turned at random', () => {
    const roll = dice(11);
    for (let i = 0; i < 8; i++) {
      const half = 5;
      const n = direction(roll);
      const found = sheetCrossings(FLAT, facing(vec(roll(), roll(), roll()), n, half)).length;
      const ratio = found / (4 * half * half);
      expect(Math.abs(ratio / crossingDensity(n) - 1)).toBeLessThan(0.05);
      expect(Math.abs(ratio / MEAN_DENSITY - 1)).toBeLessThan(0.13);
    }
  });
});

describe('the sheet in the bent weave', () => {
  const sheets = [0, 1, 2, 3].map((i) => { const roll = dice(20 + i); return facing(vec(roll() - 0.5, roll() - 0.5, roll() - 0.5), direction(roll), 1.2); });

  it('undoes the folds and the pull', () => {
    const roll = dice(2);
    for (let i = 0; i < 200; i++) {
      const p = vec(6 * roll() - 3, 6 * roll() - 3, 6 * roll() - 3);
      expect(norm(sub(restingPlace(BENT, shownPlace(BENT, p)), p))).toBeLessThan(1e-4);
    }
    // The surface of the weave is the surface of the cloth
    const cloth = { ...BENT, pulls: [] };
    expect(restingPlace(cloth, vec(0.7, foldHeight(cloth.folds, 0.7, -0.4), -0.4)).y).toBeCloseTo(0, 12);
  });

  it('finds the crossings that a plain walk along every thread finds', () => {
    for (const shape of [FLAT, BENT]) {
      for (const sheet of sheets) {
        let count = 0;
        const steps = 720;
        for (const ring of RINGS) for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) for (let z = -4; z <= 4; z++) {
          const r = moved(ring, x, y, z);
          if (norm(sub(shownPlace(shape, r.centre), sheet.centre)) > 1.7 + 1.5) continue;
          let before: Vec3 | null = null;
          for (let i = 0; i <= steps; i++) {
            const d = sub(shownPlace(shape, onRing(r, (2 * Math.PI * i) / steps)), sheet.centre);
            if (before && dot(d, sheet.normal) > 0 !== dot(before, sheet.normal) > 0) {
              const m = scale(add(d, before), 0.5);
              if (Math.max(Math.abs(dot(m, sheet.u)), Math.abs(dot(m, sheet.v))) <= sheet.half) count++;
            }
            before = d;
          }
        }
        expect(sheetCrossings(shape, sheet)).toHaveLength(count);
      }
    }
  }, 60_000);

  it('puts every crossing in the sheet and on its own thread, and names each once', () => {
    for (const sheet of sheets) {
      const found = sheetCrossings(BENT, sheet);
      expect(found.length).toBeGreaterThan(10);
      expect(new Set(found.map((c) => c.key)).size).toBe(found.length);
      for (const { key, at } of found) {
        const [which, x, y, z] = key.split(',').map(Number);
        expect(Math.abs(dot(sub(at, sheet.centre), sheet.normal))).toBeLessThan(1e-4);
        expect(distanceToRing(restingPlace(BENT, at), moved(RINGS[which], x, y, z))).toBeLessThan(1e-4);
      }
    }
  });
});

it('gives the shader the nearest ring in every box', () => {
  const size = 12;
  const table = nearestRings(size);
  const roll = dice(9);
  for (let i = 0; i < 150; i++) {
    const [x, y, z] = [0, 0, 0].map(() => Math.floor(roll() * size));
    const p = scale(vec(x + 0.5, y + 0.5, z + 0.5), 1 / size);
    const at = 4 * (x + size * (y + size * z));
    const code = table[at + 1];
    const named = moved(RINGS[table[at]], (code % 3) - 1, (Math.floor(code / 3) % 3) - 1, Math.floor(code / 9) - 1);
    let least = Infinity;
    for (const ring of RINGS) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) least = Math.min(least, distanceToRing(p, moved(ring, a, b, c)));
    expect(distanceToRing(p, named)).toBeCloseTo(least, 9);
  }
});
