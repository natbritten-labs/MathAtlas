/**
 * Classical Yang–Mills fields simple enough to integrate exactly as the equations say.
 *
 * 1. Two plane waves. With A_y = u(x, t) along one colour direction and A_z = v(x, t) along another,
 *    the SU(2) equations D^μ F_μν = 0 close on u and v alone:
 *        u_tt = u_xx − g² u v²,   v_tt = v_xx − g² v u²,
 *    and Gauss's law holds because each field keeps its own colour. If the colours coincide, the
 *    cubic terms vanish and the waves are light.
 * 2. Fields uniform in space. The same reduction without x leaves a particle in the potential
 *    ½ g² x² y² (Matinyan, Savvidy and Ter-Arutyunyan-Savvidy, 1981), whose motion is chaotic.
 */

export interface WaveSim {
  n: number;
  dx: number;
  dt: number;
  g: number;
  sameColour: boolean;
  u: Float64Array;
  v: Float64Array;
  /** Velocities at half steps. */
  ut: Float64Array;
  vt: Float64Array;
  time: number;
}

const bump = (x: number, centre: number, width: number) => Math.exp(-(((x - centre) / width) ** 2)) * Math.cos((x - centre) * 1.6);

/** u moves right from the left, v moves left from the right, on a line of length `length`. */
export function makeWaves(g: number, amplitude: number, sameColour: boolean, n = 480, length = 60): WaveSim {
  const dx = length / n;
  const dt = 0.5 * dx;
  const sim: WaveSim = {
    n,
    dx,
    dt,
    g,
    sameColour,
    u: new Float64Array(n),
    v: new Float64Array(n),
    ut: new Float64Array(n),
    vt: new Float64Array(n),
    time: 0,
  };
  const h = 1e-4;
  for (let i = 0; i < n; i++) {
    const x = i * dx;
    const f = (y: number) => amplitude * bump(y, length * 0.27, 3.2);
    const k = (y: number) => amplitude * bump(y, length * 0.73, 3.2);
    sim.u[i] = f(x);
    sim.v[i] = k(x);
    // A right mover f(x − t) has velocity −f′; a left mover has +k′.
    sim.ut[i] = -(f(x + h) - f(x - h)) / (2 * h);
    sim.vt[i] = (k(x + h) - k(x - h)) / (2 * h);
  }
  kick(sim, dt / 2);
  return sim;
}

function kick(s: WaveSim, dt: number) {
  const { n, u, v, ut, vt, dx } = s;
  const k = dt / (dx * dx);
  const g2 = s.sameColour ? 0 : s.g * s.g * dt;
  for (let i = 0; i < n; i++) {
    const l = i === 0 ? n - 1 : i - 1;
    const r = i === n - 1 ? 0 : i + 1;
    ut[i] += k * (u[l] - 2 * u[i] + u[r]) - g2 * u[i] * v[i] * v[i];
    vt[i] += k * (v[l] - 2 * v[i] + v[r]) - g2 * v[i] * u[i] * u[i];
  }
}

export function stepWaves(s: WaveSim): void {
  for (let i = 0; i < s.n; i++) {
    s.u[i] += s.dt * s.ut[i];
    s.v[i] += s.dt * s.vt[i];
  }
  kick(s, s.dt);
  s.time += s.dt;
}

/** Electric, magnetic and self-interaction energy; the last is the part light does not have. */
export function waveEnergy(s: WaveSim): { free: number; interaction: number; total: number } {
  const { n, u, v, ut, vt, dx, dt } = s;
  let free = 0;
  let interaction = 0;
  const g2 = s.sameColour ? 0 : s.g * s.g;
  for (let i = 0; i < n; i++) {
    const r = i === n - 1 ? 0 : i + 1;
    const l = i === 0 ? n - 1 : i - 1;
    // Bring the half-step velocities back to the time of u and v.
    const au = (u[l] - 2 * u[i] + u[r]) / (dx * dx) - g2 * u[i] * v[i] * v[i];
    const av = (v[l] - 2 * v[i] + v[r]) / (dx * dx) - g2 * v[i] * u[i] * u[i];
    const pu = ut[i] - (dt / 2) * au;
    const pv = vt[i] - (dt / 2) * av;
    free += 0.5 * dx * (pu * pu + pv * pv + ((u[r] - u[i]) / dx) ** 2 + ((v[r] - v[i]) / dx) ** 2);
    interaction += 0.5 * dx * g2 * u[i] * u[i] * v[i] * v[i];
  }
  return { free, interaction, total: free + interaction };
}

/** The largest difference between the fields now and the same pulses passing straight through. */
export function scattering(s: WaveSim, free: WaveSim): number {
  let d = 0;
  let m = 1e-12;
  for (let i = 0; i < s.n; i++) {
    d = Math.max(d, Math.abs(s.u[i] - free.u[i]), Math.abs(s.v[i] - free.v[i]));
    m = Math.max(m, Math.abs(free.u[i]), Math.abs(free.v[i]));
  }
  return d / m;
}

// --- Uniform fields --------------------------------------------------------------------------------

/** [x, y, px, py] */
export type Uniform = [number, number, number, number];

export const uniformEnergy = ([x, y, p, q]: Uniform, g: number): number => 0.5 * (p * p + q * q) + 0.5 * (g * x * y) ** 2;

/** One velocity-Verlet step of H = ½(p² + q²) + ½ g² x² y². */
export function stepUniform(s: Uniform, g: number, dt: number): Uniform {
  const g2 = g * g;
  const p = s[2] - (dt / 2) * g2 * s[0] * s[1] * s[1];
  const q = s[3] - (dt / 2) * g2 * s[1] * s[0] * s[0];
  const x = s[0] + dt * p;
  const y = s[1] + dt * q;
  return [x, y, p - (dt / 2) * g2 * x * y * y, q - (dt / 2) * g2 * y * x * x];
}

/** Follow two starts 10⁻⁸ apart; returns the first path and the distance between them at each sample. */
export function divergence(start: Uniform, g: number, time: number, samples = 400): { path: [number, number][]; gap: number[] } {
  const dt = 0.004;
  const per = Math.max(1, Math.round(time / samples / dt));
  let a = start;
  let b: Uniform = [start[0] + 1e-8, start[1], start[2], start[3]];
  const path: [number, number][] = [[a[0], a[1]]];
  const gap = [1e-8];
  for (let k = 0; k < samples; k++) {
    for (let i = 0; i < per; i++) {
      a = stepUniform(a, g, dt);
      b = stepUniform(b, g, dt);
    }
    path.push([a[0], a[1]]);
    gap.push(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2], a[3] - b[3]));
  }
  return { path, gap };
}
