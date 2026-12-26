/**
 * Weather on a map: one layer of air on a turning planet, squeezed flat (the barotropic vorticity
 * equation on a beta plane that wraps round both ways). The whirl ζ of every parcel changes only as
 * the parcel moves north or south, by a push that keeps the storms going, and by friction:
 *   ∂ζ/∂t + J(ψ, ζ) + β ∂ψ/∂x = (forcing) − ζ/T − κ∇⁸ζ,   ∇²ψ = ζ.
 * Solved with Fourier transforms and third-order Adams–Bashforth steps; friction is exact.
 */
import { fft2dInPlace } from '@/lib/fourier/fft';
import { makeRng } from '@/lib/mechanics/numerics';

export const LONG = 128;
export const TALL = 64;
const CELLS = LONG * TALL;
const BETA = 1.6;
const DRAG = 0.02;
export const PLANET_STEP = 0.02;
/** Model time that stands for a day: large whirls turn round once in several days, as storms do. */
export const DAY = 1.6;

const wave = (i: number, n: number) => (i <= n / 2 ? i : i - n);
const KX = new Float64Array(CELLS);
const KY = new Float64Array(CELLS);
const INVERSE = new Float64Array(CELLS);
const KEEP = new Float64Array(CELLS);
const DECAY = new Float64Array(CELLS);
for (let y = 0; y < TALL; y++)
  for (let x = 0; x < LONG; x++) {
    const i = y * LONG + x;
    const kx = wave(x, LONG) / 2;
    const ky = wave(y, TALL);
    const k2 = kx * kx + ky * ky;
    KX[i] = Math.abs(wave(x, LONG)) === LONG / 2 ? 0 : kx;
    KY[i] = Math.abs(ky) === TALL / 2 ? 0 : ky;
    INVERSE[i] = k2 ? -1 / k2 : 0;
    // Two thirds of the waves are kept, so that products do not come back as false long waves.
    KEEP[i] = Math.abs(wave(x, LONG)) <= LONG / 3 && Math.abs(ky) <= TALL / 3 ? 1 : 0;
    DECAY[i] = Math.exp(-(DRAG + 14 * (k2 / (2 * (TALL / 3) ** 2)) ** 4) * PLANET_STEP);
  }

type Pair = [Float64Array, Float64Array];
const pair = (): Pair => [new Float64Array(CELLS), new Float64Array(CELLS)];
export interface Planet {
  /** Waves of the whirl ζ. */
  hat: Pair;
  /** Rates of change at the last two steps, for the time stepping. */
  old: Pair[];
  steps: number;
  /** ζ on the map, filled by `look`. */
  zeta: Float64Array;
}
const [a1, a2, prod] = [pair(), pair(), pair()];

/** Push with a steady pattern of wave number about six. Same for every planet, so twins have the same laws. */
const FORCE = pair();
{
  const { gaussian } = makeRng(77);
  const field = pair();
  for (let y = 0; y < TALL; y++)
    for (let x = 0; x < LONG; x++) {
      const i = y * LONG + x;
      const k = Math.hypot(KX[i], KY[i]);
      if (k > 4.5 && k < 7.5) {
        field[0][i] = gaussian();
        field[1][i] = gaussian();
      }
    }
  fft2dInPlace(field[0], field[1], LONG, TALL, true);
  // Keep the real part only, at unit strength.
  let s = 0;
  for (let i = 0; i < CELLS; i++) s += field[0][i] ** 2 / CELLS;
  for (let i = 0; i < CELLS; i++) FORCE[0][i] = (0.25 * field[0][i]) / Math.sqrt(s);
  fft2dInPlace(FORCE[0], FORCE[1], LONG, TALL);
}

function rate(p: Planet, out: Pair) {
  const [re, im] = p.hat;
  // Two real fields travel in one complex transform: u + i v, and ζx + i ζy.
  for (let i = 0; i < CELLS; i++) {
    const pr = re[i] * INVERSE[i];
    const pi = im[i] * INVERSE[i];
    // u = −ψy has waves −i ky ψ; v = ψx has waves i kx ψ. u + i v = −i ky ψ − kx ψ.
    a1[0][i] = KY[i] * pi - KX[i] * pr;
    a1[1][i] = -KY[i] * pr - KX[i] * pi;
    a2[0][i] = -KX[i] * im[i] - KY[i] * re[i];
    a2[1][i] = KX[i] * re[i] - KY[i] * im[i];
  }
  fft2dInPlace(a1[0], a1[1], LONG, TALL, true);
  fft2dInPlace(a2[0], a2[1], LONG, TALL, true);
  for (let i = 0; i < CELLS; i++) {
    prod[0][i] = -(a1[0][i] * a2[0][i] + a1[1][i] * a2[1][i]) - BETA * a1[1][i];
    prod[1][i] = 0;
  }
  fft2dInPlace(prod[0], prod[1], LONG, TALL);
  for (let i = 0; i < CELLS; i++) {
    out[0][i] = KEEP[i] * prod[0][i] + FORCE[0][i];
    out[1][i] = KEEP[i] * prod[1][i] + FORCE[1][i];
  }
}
/** One step in time, in place. */
export function stepPlanet(p: Planet): void {
  // The oldest of three rates makes room for the newest.
  const now = p.old[2];
  p.old[2] = p.old[1];
  p.old[1] = p.old[0];
  p.old[0] = now;
  rate(p, now);
  const [w0, w1, w2] = p.steps === 0 ? [1, 0, 0] : p.steps === 1 ? [1.5, -0.5, 0] : [23 / 12, -16 / 12, 5 / 12];
  for (let q = 0; q < 2; q++) {
    const h = p.hat[q];
    const [n, b, c] = [p.old[0][q], p.old[1][q], p.old[2][q]];
    for (let i = 0; i < CELLS; i++) h[i] = (h[i] + PLANET_STEP * (w0 * n[i] + w1 * b[i] + w2 * c[i])) * DECAY[i];
  }
  p.steps++;
}
/** Fill in ζ on the map. */
export function look(p: Planet): Float64Array {
  a1[0].set(p.hat[0]);
  a1[1].set(p.hat[1]);
  fft2dInPlace(a1[0], a1[1], LONG, TALL, true);
  p.zeta.set(a1[0]);
  return p.zeta;
}
export function newPlanet(seed: number): Planet {
  const { gaussian } = makeRng(seed);
  const hat = pair();
  for (let i = 0; i < CELLS; i++) {
    const k = Math.hypot(KX[i], KY[i]);
    if (k > 0.4 && k < 6) hat[0][i] = gaussian() / (1 + k);
  }
  fft2dInPlace(hat[0], hat[1], LONG, TALL, true);
  let s = 0;
  for (let i = 0; i < CELLS; i++) s += hat[0][i] ** 2 / CELLS;
  for (let i = 0; i < CELLS; i++) {
    hat[0][i] *= 1.2 / Math.sqrt(s);
    hat[1][i] = 0;
  }
  fft2dInPlace(hat[0], hat[1], LONG, TALL);
  return { hat, old: [pair(), pair(), pair()], steps: 0, zeta: new Float64Array(CELLS) };
}
/** The long waves of a day from the middle of a long run, on every fourth cell: whole numbers from −127 to 127, in base64. */
const SETTLED = '5dT+8gk2L97Y+xI/Tl4M9wXt3t3uvuzO8CpZ9v7x6n/DMCbn2+QPB+4XAP0BEBsKK1Ed+P316wY4AxbpDPEbMv03XiENNk0r9/3uAgsb7twOLAYLT/sUWxLk9hAOEPTV3xEnDx02A/UX1/USEzcJ4/brAgIf6Dw06OcjPgAX6wbM1vbgLiQG+Qb8AfPRtCoV6g4+Pe7t6NrW9P4O/hMAFxvw9dTo8PzzDgAZDyMqEfzjDQAOEvbwEgE/MPLdEzU2Nx7l7/bjzc3oCPrk9xoOBdoSDAEH8PD5478WAPP27AEiKtXz/+ru2L397vjr2jDr5MHI7RscwePsivAdCQrW9wwVytrLwTAZC/Dy+jcKIRe2zAb03xwT2uzf2hUFBsnjFvwqBtsCUBgSCxVFX+QO/5PaJhsX5AE12x86FfPazDkl1wod6NizAPApIBQ8uQLV+CMK9AnjNS/I/gIM1tjcMfzn3BQBzsQL7f7QqeHl3tkaHwUwHuo34b0qDtW23dCuEhL53fL84QUzONi46fnh6izv6lEr8xL4+z04As4cHdoeQhL5EBrhIU09DfM1H/fP8QEjSfW95qHlDBAf8PsBGgtcEwIW+szmAxYCB934HbXO6BAJ/QX2Cj4YJiCytRIEJdro6Con78fSMvjtxMsM/Pv6Ad/OEzMiHuvrGc7i7/k=';
const SETTLED_TOP = 3.772;
/** Weather that has nearly settled: the long waves come from a longer run, and three days or so bring back the short ones. */
export function settledPlanet(): Planet {
  const raw = atob(SETTLED);
  const hat = pair();
  const [w, h] = [LONG / 4, TALL / 4];
  const [re, im] = [new Float64Array(w * h), new Float64Array(w * h)];
  for (let i = 0; i < re.length; i++) re[i] = ((((raw.charCodeAt(i) + 128) % 256) - 128) * SETTLED_TOP) / 127;
  fft2dInPlace(re, im, w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [kx, ky] = [wave(x, w), wave(y, h)];
      if (Math.abs(kx) === w / 2 || Math.abs(ky) === h / 2) continue;
      const to = ((ky + TALL) % TALL) * LONG + ((kx + LONG) % LONG);
      hat[0][to] = 16 * re[y * w + x];
      hat[1][to] = 16 * im[y * w + x];
    }
  return { hat, old: [pair(), pair(), pair()], steps: 0, zeta: new Float64Array(CELLS) };
}
export function copyPlanet(p: Planet): Planet {
  const dup = (a: Pair): Pair => [a[0].slice(), a[1].slice()];
  return { hat: dup(p.hat), old: p.old.map(dup), steps: p.steps, zeta: p.zeta.slice() };
}
/** Stir the air round one cell: a small whirl with a ring turning the other way, so that nothing is added overall. */
export function flap(p: Planet, x: number, y: number, strength: number): void {
  const puff = pair();
  for (let j = 0; j < TALL; j++)
    for (let i = 0; i < LONG; i++) {
      const dx = Math.min(Math.abs(i - x), LONG - Math.abs(i - x)) / 2;
      const dy = Math.min(Math.abs(j - y), TALL - Math.abs(j - y)) / 2;
      const r2 = dx * dx + dy * dy;
      puff[0][j * LONG + i] = strength * (1 - r2) * Math.exp(-r2);
    }
  fft2dInPlace(puff[0], puff[1], LONG, TALL);
  for (let q = 0; q < 2; q++) for (let i = 1; i < CELLS; i++) p.hat[q][i] += KEEP[i] * puff[q][i];
}
/** Energy of the wind per unit of area. */
export function windEnergy(p: Planet): number {
  let e = 0;
  for (let i = 0; i < CELLS; i++) e -= (INVERSE[i] * (p.hat[0][i] ** 2 + p.hat[1][i] ** 2)) / 2;
  return e / (CELLS * CELLS);
}
/** How different two maps are: 0 for the same weather, about 1 for two days picked at random. */
export function mapGap(a: Planet, b: Planet): number {
  let [d, s] = [0, 0];
  for (let q = 0; q < 2; q++)
    for (let i = 0; i < CELLS; i++) {
      d += (a.hat[q][i] - b.hat[q][i]) ** 2;
      s += a.hat[q][i] ** 2 + b.hat[q][i] ** 2;
    }
  return s === 0 ? 0 : Math.sqrt(d / s);
}
