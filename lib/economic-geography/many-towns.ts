/**
 * The core–periphery model with thousands of places instead of two: the "racetrack economy" of Fujita,
 * Krugman and Venables, The Spatial Economy (1999), chapter 6, laid out on a sheet of square cells.
 *
 * Farmers stay put. Workshop workers move towards places with a higher real wage. Sending goods a distance
 * d costs an iceberg factor e^{τd}: that many units must be sent for one to arrive. With
 *   K(d) = e^{−(σ−1)τd},   A = G^{1−σ},
 * the wage equations of `core-periphery.ts` become, for every place r,
 *   A_r = Σ_s λ_s w_s^{1−σ} K_rs,   Y_r = μλ_r w_r + (1 − μ)φ_r,   w_r^σ = Σ_s (Y_s / A_s) K_rs,   ω_r = w_r A_r^{μ/(σ−1)}.
 * Both sums are convolutions, which a Fourier transform does exactly and fast.
 */
import { FKV, type CPParams } from './core-periphery';

type Tastes = Omit<CPParams, 'T'>;

/** In-place Fourier transforms of a sheet of complex numbers whose sides are powers of two */
export function sheetTransform(cols: number, rows: number) {
  const line = (n: number) => {
    if (n & (n - 1)) throw new Error('sides must be powers of two');
    const cos = Float64Array.from({ length: n / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / n));
    const sin = Float64Array.from({ length: n / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / n));
    const bits = Math.log2(n);
    const swap = Uint32Array.from({ length: n }, (_, i) => {
      let r = 0;
      for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b);
      return r;
    });
    return (re: Float64Array, im: Float64Array, from: number, step: number) => {
      for (let i = 0; i < n; i++) {
        const j = swap[i];
        if (j <= i) continue;
        const [p, q] = [from + i * step, from + j * step];
        const [x, y] = [re[p], im[p]];
        re[p] = re[q]; im[p] = im[q]; re[q] = x; im[q] = y;
      }
      for (let half = 1; half < n; half *= 2) {
        const turn = n / (2 * half);
        for (let k = 0; k < half; k++) {
          const c = cos[k * turn];
          const s = -sin[k * turn];
          for (let i = k; i < n; i += 2 * half) {
            const p = from + i * step;
            const q = p + half * step;
            const x = re[q] * c - im[q] * s;
            const y = re[q] * s + im[q] * c;
            re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y;
          }
        }
      }
    };
  };
  const across = line(cols);
  const down = line(rows);
  return (re: Float64Array, im: Float64Array) => {
    for (let y = 0; y < rows; y++) across(re, im, y * cols, 1);
    for (let x = 0; x < cols; x++) down(re, im, x, cols);
  };
}

/** Steps between two lines of a sheet whose opposite edges are joined, the short way */
const around = (i: number, n: number) => Math.min(i, n - i);

export interface EconomySetup {
  /** The sheet of cells, joined at its edges. Leave empty cells round a country so that it does not meet itself. */
  cols: number;
  rows: number;
  /** Farmers in each cell; 0 where nobody can live. Any scale. */
  farmers: ArrayLike<number>;
  /** Transport cost per cell */
  tau: number;
  tastes?: Tastes;
}

/** A country whose workshops move, step by step, to where wages buy more */
export function createEconomy({ cols, rows, farmers, tau, tastes = FKV }: EconomySetup) {
  const { mu, sigma } = tastes;
  const size = cols * rows;
  const land = Uint32Array.from({ length: size }, (_, i) => i).filter((i) => farmers[i] > 0);
  const total = land.reduce((sum, i) => sum + farmers[i], 0);
  const phi = Float64Array.from(land, (i) => farmers[i] / total);
  /** Share of all workshop workers in each place on land */
  const share = Float64Array.from(phi);
  const wage = new Float64Array(land.length).fill(1);
  const access = new Float64Array(land.length).fill(1); // A = G^{1−σ}
  const real = new Float64Array(land.length).fill(1);
  const next = new Float64Array(land.length);
  const kernel = new Float64Array(size);
  const [re, im] = [new Float64Array(size), new Float64Array(size)];
  const transform = sheetTransform(cols, rows);
  let mean = 1;

  const setCost = (t: number) => {
    tau = t;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      re[y * cols + x] = Math.exp(-(sigma - 1) * tau * Math.hypot(around(x, cols), around(y, rows)));
    }
    im.fill(0);
    transform(re, im);
    for (let i = 0; i < size; i++) kernel[i] = re[i] / size;
  };

  /** One round of wages and prices adjusting to each other. Returns the largest relative change in a wage. */
  const adjust = () => {
    re.fill(0);
    im.fill(0);
    // Both sums at once: the kernel is even, so the real and imaginary parts never mix
    for (let i = 0; i < land.length; i++) {
      re[land[i]] = share[i] * wage[i] ** (1 - sigma);
      im[land[i]] = (mu * share[i] * wage[i] + (1 - mu) * phi[i]) / access[i];
    }
    transform(re, im);
    // Swapping the two parts turns the transform round
    for (let i = 0; i < size; i++) { const x = re[i] * kernel[i]; re[i] = im[i] * kernel[i]; im[i] = x; }
    transform(re, im);
    let bill = 0;
    for (let i = 0; i < land.length; i++) {
      access[i] = Math.max(im[land[i]], 1e-300);
      next[i] = Math.max(re[land[i]], 1e-300) ** (1 / sigma);
      bill += share[i] * next[i];
    }
    // Spending μ of all income on workshop goods pays the workshops exactly μ, so the average wage is 1.
    // Holding it there spares the slowest part of the search.
    let most = 0;
    for (let i = 0; i < land.length; i++) {
      const w = next[i] / bill;
      most = Math.max(most, Math.abs(w / wage[i] - 1));
      wage[i] += 0.7 * (w - wage[i]);
    }
    return most;
  };

  const weigh = () => {
    mean = 0;
    for (let i = 0; i < land.length; i++) {
      real[i] = wage[i] * access[i] ** (mu / (sigma - 1));
      mean += share[i] * real[i];
    }
  };

  const settle = (within = 1e-9, rounds = 2000) => {
    for (let i = 0; i < rounds && adjust() > within; i++);
    weigh();
  };

  setCost(tau);
  settle();
  return {
    land, share, real, farmers: phi,
    get cost() { return tau; },
    get meanWage() { return mean; },
    setCost,
    settle,
    /**
     * Workers move: places that pay better than average grow in proportion to how much better, FKV's rule.
     * With `speed` 0.8 and 4 `rounds`, wages keep up with the moves. Much faster, and towns overshoot and swing.
     * `stray` is the small share who settle anywhere at all, without which an empty place could never begin.
     */
    step(speed = 0.8, stray = 0, rounds = 4) {
      for (let i = 0; i < rounds; i++) adjust();
      weigh();
      let sum = 0;
      for (let i = 0; i < land.length; i++) {
        // Nobody moves faster than wages can follow, or the country would swing to and fro
        const pull = Math.max(-0.2, Math.min(0.2, speed * (real[i] / mean - 1)));
        share[i] = share[i] * Math.exp(pull) + stray * phi[i];
        sum += share[i];
      }
      for (let i = 0; i < land.length; i++) share[i] /= sum;
    },
    /** This part of the workers of one place moves to another all at once */
    move(from: number, to: number, part: number) {
      const movers = part * share[from];
      share[from] -= movers;
      share[to] += movers;
    },
  };
}
export type Economy = ReturnType<typeof createEconomy>;
