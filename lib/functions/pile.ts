import { mulberry32 } from '@/lib/rl/random';
import { heapRadius, REST_SLOPE } from './grains';

/** Half the length, width and thickness of a grain of rice, in metres: with a density near 1.45 it weighs 25 mg */
export const GRAIN = { long: 3.5e-3, wide: 1.125e-3, thick: 1.05e-3 };
/** Numbers kept for each grain: its middle, which way it points (an angle from above), its tilt and its roll */
export const PER_GRAIN = 6;

const CELL = 0.4e-3;

/**
 * Pour `count` grains on a flat square, one by one. Each falls near the middle, slides downhill while the heap under it is
 * steeper than the angle of rest, and then lies down on whatever it touches. Gives x, y (up), z, heading, tilt and roll.
 */
export function pour(count: number, seed = 1): Float32Array {
  const random = mulberry32(seed);
  const out = new Float32Array(count * PER_GRAIN);
  const foot = heapRadius(BigInt(count));
  const half = Math.ceil((foot * 1.9 + 12e-3) / CELL);
  const side = 2 * half + 1;
  const top = new Float32Array(side * side);
  const at = (x: number, z: number) => {
    const i = Math.min(side - 1, Math.max(0, Math.round(x / CELL) + half));
    const j = Math.min(side - 1, Math.max(0, Math.round(z / CELL) + half));
    return j * side + i;
  };
  const spots = [-0.86, -0.45, 0, 0.45, 0.86];
  const under = new Float64Array(spots.length);
  const feel = (x: number, z: number, c: number, s: number) => {
    let mean = 0;
    spots.forEach((t, k) => {
      const [px, pz, w] = [x + t * GRAIN.long * c, z + t * GRAIN.long * s, 0.6 * GRAIN.wide * Math.sqrt(1 - t * t)];
      under[k] = Math.max(top[at(px, pz)], top[at(px - w * s, pz + w * c)], top[at(px + w * s, pz - w * c)]);
      mean += under[k] / spots.length;
    });
    return mean;
  };
  for (let g = 0; g < count; g++) {
    const heading = count === 1 ? 0.45 : random() * Math.PI;
    const [c, s] = [Math.cos(heading), Math.sin(heading)];
    const grown = heapRadius(BigInt(g + 1));
    const [away, round] = [0.8 * grown * Math.sqrt(random()), random() * 2 * Math.PI];
    let [x, z] = count === 1 ? [0, 0] : [away * Math.cos(round), away * Math.sin(round)];
    let here = feel(x, z, c, s);
    for (let tries = 0, still = 0; tries < 200 && still < 12; tries++) {
      const a = random() * 2 * Math.PI;
      const step = (1 + 2 * random()) * 1e-3;
      const [nx, nz] = [x + step * Math.cos(a), z + step * Math.sin(a)];
      const there = feel(nx, nz, c, s);
      if (here - there > step * REST_SLOPE * 0.45) { [x, z, here] = [nx, nz, there]; still = 0; } else still++;
    }
    feel(x, z, c, s);
    // The lowest straight line that lies above all it touches
    let best = { y: Math.max(...under), slope: 0 };
    for (let a = 0; a < 3; a++) for (let b = 2; b < 5; b++) {
      if (a >= b) continue;
      const slope = (under[b] - under[a]) / ((spots[b] - spots[a]) * GRAIN.long);
      if (Math.abs(slope) > 1.1) continue;
      let y = under[a] - slope * spots[a] * GRAIN.long;
      for (let k = 0; k < 5; k++) y = Math.max(y, under[k] - slope * spots[k] * GRAIN.long);
      if (y < best.y) best = { y, slope };
    }
    const y = best.y + GRAIN.thick;
    out.set([x, y, z, heading, Math.atan(best.slope), count === 1 ? 0.5 : random() * 2 * Math.PI], g * PER_GRAIN);
    const reach = Math.ceil(GRAIN.long / CELL) + 1;
    const [ci, cj] = [Math.round(x / CELL), Math.round(z / CELL)];
    for (let j = cj - reach; j <= cj + reach; j++) for (let i = ci - reach; i <= ci + reach; i++) {
      const [dx, dz] = [i * CELL - x, j * CELL - z];
      const [l, w] = [(dx * c + dz * s) / GRAIN.long, (-dx * s + dz * c) / GRAIN.wide];
      const left = 1 - l * l - w * w;
      if (left <= 0 || Math.abs(i) > half || Math.abs(j) > half) continue;
      const k = (j + half) * side + i + half;
      top[k] = Math.max(top[k], y + best.slope * l * GRAIN.long + GRAIN.thick * Math.sqrt(left));
    }
  }
  return out;
}
