/** One or two hydrogen states sampled on a cube, ready to be drawn as a cloud, and how a pair sways. */
import { realHarmonic, thetaPart } from './angular';
import { dipoleAllowed, drawRadius, energy, radial, radialDipole, type Orbital } from './hydrogen';
import { HBAR } from './units';

export interface Cloud {
  /** Points along each side, and half the side in Bohr radii. */
  n: number;
  half: number;
  /** Four numbers a point: the first state's re and im, then the second's (or zeros), x fastest. */
  data: Float32Array;
  /** Largest |ψ| of each state on the grid. */
  peak: [number, number];
}

const TABLE = 1200;

/** Fills one state into every fourth number of `data`, starting at `offset`. */
function fill(o: Orbital, n: number, half: number, data: Float32Array, offset: number): number {
  const reach = half * Math.sqrt(3);
  const table = Float64Array.from({ length: TABLE + 2 }, (_, i) => radial(o.n, o.l, (i / TABLE) * reach));
  const sign = !o.real && o.m > 0 && o.m % 2 !== 0 ? -1 : 1;
  const h = (2 * half) / n;
  let peak = 0;
  for (let k = 0, i = offset; k < n; k++) {
    const z = -half + (k + 0.5) * h;
    for (let j = 0; j < n; j++) {
      const y = -half + (j + 0.5) * h;
      for (let a = 0; a < n; a++, i += 4) {
        const x = -half + (a + 0.5) * h;
        const r = Math.sqrt(x * x + y * y + z * z);
        const t = (r / reach) * TABLE;
        const b = Math.floor(t);
        const R = table[b] + (t - b) * (table[b + 1] - table[b]);
        const phi = Math.atan2(y, x);
        if (o.real) data[i] = R * realHarmonic(o.l, o.m, z / r, phi);
        else {
          const p = sign * R * thetaPart(o.l, o.m, z / r);
          data[i] = p * Math.cos(o.m * phi);
          data[i + 1] = p * Math.sin(o.m * phi);
        }
        const s = data[i] * data[i] + data[i + 1] * data[i + 1];
        if (s > peak) peak = s;
      }
    }
  }
  return Math.sqrt(peak);
}

export function makeCloud(a: Orbital, b: Orbital | null, n: number): Cloud {
  const half = Math.max(drawRadius(a.n), b ? drawRadius(b.n) : 0) * 0.76;
  const data = new Float32Array(4 * n * n * n);
  return { n, half, data, peak: [fill(a, n, half, data, 0), b ? fill(b, n, half, data, 2) : 0] };
}

/** Rate at which the two phases of a pair part, radians per fs. */
export const beatRate = (a: Orbital, b: Orbital) => (energy(b.n) - energy(a.n)) / HBAR;

/**
 * Average position (Bohr radii) of √(1−share)·a + √share·b after its phases have parted by `angle`,
 * for two states of definite m whose waves start in step.
 */
export function averagePosition(a: Orbital, b: Orbital, share: number, angle: number): [number, number, number] {
  if (!dipoleAllowed(a, b)) return [0, 0, 0];
  const size = 2 * Math.sqrt(share * (1 - share)) * radialDipole(a.n, a.l, b.n, b.l);
  const dm = b.m - a.m;
  // The angular part, signs and all: z = r cos θ, or x and y through r sin θ e^(±iφ).
  const N = 400;
  let w = 0;
  for (let i = 0; i < N; i++) {
    const c = -1 + (2 * (i + 0.5)) / N;
    w += thetaPart(a.l, a.m, c) * (dm === 0 ? c : Math.sqrt(1 - c * c) / 2) * thetaPart(b.l, b.m, c) * (4 * Math.PI) / N;
  }
  const sign = (m: number) => (m > 0 && m % 2 !== 0 ? -1 : 1);
  const f = size * w * sign(a.m) * sign(b.m);
  return dm === 0 ? [0, 0, f * Math.cos(angle)] : [f * Math.cos(angle), f * dm * Math.sin(angle), 0];
}
