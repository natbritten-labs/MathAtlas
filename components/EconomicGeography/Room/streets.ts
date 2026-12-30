/**
 * Street lamps for one town, for when the camera is close enough to see them. Streets follow a field of directions
 * that turns smoothly from one district to the next, and are kept about a block apart. This is for the picture only:
 * the model knows how many people live in a town, not where its streets run.
 */
import { seededRandom } from '@/lib/economic-geography/zipf';

interface Site {
  x: number;
  z: number;
  seed: number;
  /** How far out streets may run, in cells */
  reach: number;
  /** No more lamps than this */
  most: number;
  /** Directions in which roads leave the town */
  ways: number[];
  isLand(x: number, z: number): boolean;
  /** River reaches near the town: x, z, x, z */
  river: number[];
}

const BIN = 0.08;

/** For each lamp: x, z, its strength (above 2 on an avenue), and how large the town must be to light it */
export function layStreets({ x: cx, z: cz, seed, reach, most, ways, isLand, river }: Site): number[] {
  const rand = seededRandom(seed * 31 + 7);
  const between = (a: number, b: number) => a + (b - a) * rand();
  const lamps: number[] = [];

  // Directions repeat every quarter turn, so they are blended as four times the angle
  const districts = Array.from({ length: 16 }, () => {
    const [a, r] = [between(0, 7), reach * Math.sqrt(rand())];
    return { x: r * Math.cos(a), z: r * Math.sin(a), turn: 4 * between(0, 1.6), wide: between(0.35, 0.9), sparse: rand() };
  });
  const heading = (x: number, z: number) => {
    const middle = 1.4 * Math.exp(-(x * x + z * z) / 0.16);
    const round = 4 * Math.atan2(z, x);
    let [c, s] = [middle * Math.cos(round) + 0.05, middle * Math.sin(round)];
    for (const d of districts) {
      const w = Math.exp(-((x - d.x) ** 2 + (z - d.z) ** 2) / (d.wide * d.wide));
      c += w * Math.cos(d.turn);
      s += w * Math.sin(d.turn);
    }
    return Math.atan2(s, c) / 4;
  };
  /** Some districts are close-built and bright, others open and dim: 0 to 1 */
  const sparse = (x: number, z: number) => {
    let [sum, all] = [0.1, 0.2];
    for (const d of districts) {
      const w = Math.exp(-((x - d.x) ** 2 + (z - d.z) ** 2) / (0.6 * d.wide * d.wide));
      sum += w * d.sparse;
      all += w;
    }
    return sum / all;
  };
  const parks = Array.from({ length: 9 }, () => {
    const [a, r] = [between(0, 7), reach * between(0.08, 0.6)];
    return { x: r * Math.cos(a), z: r * Math.sin(a), wide: between(0.07, 0.24), long: between(1, 2.2), turn: between(0, 3) };
  });
  const inPark = (x: number, z: number) => parks.some((p) => {
    const [dx, dz, c, s] = [x - p.x, z - p.z, Math.cos(p.turn), Math.sin(p.turn)];
    return Math.hypot((dx * c + dz * s) / p.long, dz * c - dx * s) < p.wide * (1 + 0.2 * Math.sin(5 * Math.atan2(dz, dx)));
  });
  const toRiver = (x: number, z: number) => {
    let best = Infinity;
    for (let i = 0; i < river.length; i += 4) {
      const [ax, az, bx, bz] = [river[i] - cx, river[i + 1] - cz, river[i + 2] - cx, river[i + 3] - cz];
      const [ux, uz] = [bx - ax, bz - az];
      const t = Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz + 1e-9)));
      best = Math.min(best, Math.hypot(x - ax - t * ux, z - az - t * uz));
    }
    return best;
  };
  const phase = [between(0, 7), between(0, 7), between(0, 7)];
  /** The town reaches farther in some directions, first of all along its roads */
  const rank = (x: number, z: number) => {
    const a = Math.atan2(z, x);
    let far = 1 + 0.16 * Math.sin(2 * a + phase[0]) + 0.13 * Math.sin(3 * a + phase[1]) + 0.1 * Math.sin(7 * a + phase[2]);
    for (const w of ways) far += 0.5 * Math.exp(8 * (Math.cos(a - w) - 1));
    return Math.hypot(x, z) / far;
  };

  // ---- streets already laid, kept in bins so that a new one can tell how near they are
  const bins = new Map<number, number[]>();
  const bin = (x: number, z: number, family: number) => (Math.floor(x / BIN) + 500) * 2000 + (Math.floor(z / BIN) + 500) * 2 + family;
  const apart = (x: number, z: number, family: number) => {
    let best = 0.05;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const near = bins.get(bin(x + i * BIN, z + j * BIN, family));
      if (near) for (let k = 0; k < near.length; k += 2) best = Math.min(best, (near[k] - x) ** 2 + (near[k + 1] - z) ** 2);
    }
    return Math.sqrt(best);
  };
  const lay = (points: number[], family: number) => {
    for (let k = 0; k < points.length; k += 2) {
      const key = bin(points[k], points[k + 1], family);
      const at = bins.get(key);
      if (at) at.push(points[k], points[k + 1]); else bins.set(key, [points[k], points[k + 1]]);
    }
  };
  const gap = (x: number, z: number) => (0.03 + 0.036 * Math.hypot(x, z) ** 0.9) * (0.7 + 1.1 * sparse(x, z));
  const hang = (x: number, z: number, strength: number) => {
    if (lamps.length < 4 * most) lamps.push(cx + x + between(-0.004, 0.004), cz + z + between(-0.004, 0.004), strength, rank(x, z) * between(0.7, 1.45));
  };

  // A few avenues carry the roads through to the middle, over the river if need be
  for (const way of ways) {
    let [x, z, a, due] = [0, 0, way + between(-0.2, 0.2), 0];
    const line: number[] = [];
    for (let d = 0; d < reach * 0.7; d += 0.012) {
      a += 0.05 * (way - a) + between(-0.05, 0.05);
      x += 0.012 * Math.cos(a);
      z += 0.012 * Math.sin(a);
      if (!isLand(cx + x, cz + z)) break;
      line.push(x, z);
      due -= 0.012;
      if (due > 0) continue;
      due = between(0.008, 0.03) * (1 + 0.5 * d);
      for (const side of [-0.006, 0.006]) if (rand() > 0.15) hang(x - side * Math.sin(a), z + side * Math.cos(a), 2 + between(0.3, 1) * Math.exp((-2.6 * d) / reach));
    }
    for (const family of [0, 1]) lay(line, family);
  }

  const seeds = Array.from({ length: 7000 }, () => {
    const [a, r] = [between(0, 6.2832), reach * rand() ** 0.8];
    return [r * Math.cos(a), r * Math.sin(a)];
  }).sort((p, q) => Math.hypot(p[0], p[1]) - Math.hypot(q[0], q[1]));
  seeds.forEach(([sx, sz], k) => {
    const family = k % 2;
    if (lamps.length >= 4 * most || apart(sx, sz, family) < gap(sx, sz)) return;
    const strength = between(0.35, 1.05) * (1.25 - 0.8 * sparse(sx, sz));
    for (const way of [0, Math.PI]) {
      let [x, z, a, due] = [sx, sz, heading(sx, sz) + family * (Math.PI / 2) + way, 0];
      const line: number[] = [];
      const longest = between(0.2, 1.3);
      for (let d = 0; d < longest; d += 0.012) {
        // Of the four directions the field offers here, the one that goes on most nearly straight
        const h = heading(x, z);
        a = h + Math.round((a - h) / (Math.PI / 2)) * (Math.PI / 2);
        x += 0.012 * Math.cos(a);
        z += 0.012 * Math.sin(a);
        if (apart(x, z, family) < 0.55 * gap(x, z) || rank(x, z) > reach || inPark(x, z) || toRiver(x, z) < 0.035 || !isLand(cx + x, cz + z)) break;
        line.push(x, z);
        due -= 0.012;
        if (due > 0) continue;
        due = between(0.014, 0.036) * (1 + 0.3 * Math.hypot(x, z));
        if (rand() > 0.2) hang(x, z, Math.min(1.9, strength * (0.35 + 1.3 * rand() ** 2)));
      }
      lay(line, family);
    }
  });
  return lamps;
}
