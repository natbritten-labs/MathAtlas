'use client';

/**
 * The Wigner surmise at arbitrary beta, plus the sampling machinery the demos on
 * this lesson and the next one share.
 *
 * `lib/random-matrix/statistics.ts` hard-codes the surmise at beta = 1, 2 and 4,
 * which is all the classical theory needs. `BetaDial` needs the curve in
 * between, so it is derived here from the same 2x2 argument the lesson gives in
 * prose:
 *
 *   For a 2x2 matrix in a class with beta real off-diagonal parameters, the gap
 *   between the two eigenvalues is
 *
 *       s = sqrt( (a - d)^2 + 4 |v|^2 ),   v in R^beta,
 *
 *   which is the Euclidean length of a vector with beta + 1 independent Gaussian
 *   components. That length is a chi variable with beta + 1 degrees of freedom.
 *   Rescaling it to mean 1 gives
 *
 *       p_beta(s) = C_beta s^beta exp(-c_beta s^2).
 *
 * At beta = 1, 2 and 4 this reproduces `wignerSurmise` to about 4e-15 — checked
 * in `__tests__/random-matrix/threefold-way.test.ts`, not asserted here.
 */

import { useEffect, useState } from 'react';
import { betaEnsembleSpectrum, makeSeededRandom } from '@/lib/random-matrix/ensembles';
import { unfoldSemicircle } from '@/lib/random-matrix/statistics';

/** Log of the gamma function, by the Lanczos approximation. */
export function lnGamma(z: number): number {
  const g = [
    676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012,
    9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lnGamma(1 - z);
  const x = z - 1;
  let a = 0.99999999999980993;
  const t = x + 7.5;
  for (let i = 0; i < g.length; i++) a += g[i] / (x + i + 1);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}

/** Mean of a chi variable with k degrees of freedom. */
function chiMean(k: number): number {
  return Math.SQRT2 * Math.exp(lnGamma((k + 1) / 2) - lnGamma(k / 2));
}

/**
 * The Wigner surmise for any beta > 0, normalised to mean spacing 1.
 *
 * Agrees with `wignerSurmise` from the shared library at beta = 1, 2 and 4.
 */
export function generalWignerSurmise(s: number, beta: number): number {
  if (s <= 0) return 0;
  const k = beta + 1;
  const mean = chiMean(k);
  const x = s * mean;
  return (
    Math.exp(
      (k - 1) * Math.log(x) - (x * x) / 2 - (k / 2 - 1) * Math.LN2 - lnGamma(k / 2),
    ) * mean
  );
}

/**
 * Variance of `generalWignerSurmise`, in closed form.
 *
 * A chi with k degrees of freedom has second moment k, so after dividing by its
 * mean the variance is k / mean^2 - 1. Gives 4/pi - 1 = 0.2732 at beta = 1,
 * 3pi/8 - 1 = 0.1781 at beta = 2 and 45pi/128 - 1 = 0.1045 at beta = 4.
 */
export function surmiseVariance(beta: number): number {
  const k = beta + 1;
  const mean = chiMean(k);
  return k / (mean * mean) - 1;
}

/**
 * Least-squares slope of log(y) against log(x) over a set of points.
 *
 * Applied to the surmise on a window shrinking to zero this returns beta; on a
 * window of realistic width it returns slightly less, because the Gaussian
 * factor has begun to bend the curve. `RepulsionExponent` shows the number it
 * actually measures rather than the number it wants.
 */
export function logLogSlope(points: readonly { x: number; y: number }[]): number {
  const usable = points.filter((p) => p.x > 0 && p.y > 0);
  if (usable.length < 2) return NaN;
  const xs = usable.map((p) => Math.log(p.x));
  const ys = usable.map((p) => Math.log(p.y));
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  let num = 0;
  let den = 0;
  for (let i = 0; i < xs.length; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  return den === 0 ? NaN : num / den;
}

/** The three classical symmetry classes, as Dyson organised them. */
interface SymmetryClass {
  beta: 1 | 2 | 4;
  name: string;
  short: string;
  entries: string;
  /** How the ensemble is invariant. */
  group: string;
  /** The physical condition that selects it. */
  physics: string;
  /** Real parameters in a 2x2 member. */
  parameters: number;
  colour: string;
}

export const SYMMETRY_CLASSES: readonly SymmetryClass[] = [
  {
    beta: 1,
    name: 'Gaussian Orthogonal Ensemble',
    short: 'GOE',
    entries: 'real symmetric',
    group: 'orthogonal',
    physics: 'time-reversal symmetric, integer spin',
    parameters: 3,
    colour: '#22d3ee',
  },
  {
    beta: 2,
    name: 'Gaussian Unitary Ensemble',
    short: 'GUE',
    entries: 'complex Hermitian',
    group: 'unitary',
    physics: 'time-reversal symmetry broken',
    parameters: 4,
    colour: '#a78bfa',
  },
  {
    beta: 4,
    name: 'Gaussian Symplectic Ensemble',
    short: 'GSE',
    entries: 'quaternion self-dual',
    group: 'symplectic',
    physics: 'time-reversal symmetric, half-integer spin',
    parameters: 6,
    colour: '#fbbf24',
  },
];

/** Shared canvas palette. The plots stay dark in both themes. */
export const PLOT = {
  background: '#061016',
  grid: '#173039',
  axis: '#2b4c58',
  label: '#7d9aa6',
  bar: '#0e7490',
  barEdge: '#22d3ee',
  poisson: '#f87171',
} as const;

interface SpacingSample {
  spacings: number[];
  matrices: number;
  running: boolean;
}

/**
 * Accumulate unfolded spacings from beta-ensemble spectra, a few matrices per
 * tick so the main thread keeps painting, and cancel cleanly on unmount or on
 * any change of parameters.
 *
 * `targetSpacings` rather than a matrix count, so that changing n changes how
 * long the demo runs but not how much data it ends up with — which is the
 * comparison `WhyRandomWorks` needs to be fair.
 */
export function useSpacingSamples(options: {
  beta: number;
  size: number;
  seed: number;
  targetSpacings: number;
  bulkFraction?: number;
  /** Matrices per animation tick. */
  chunk?: number;
  enabled?: boolean;
}): SpacingSample {
  const {
    beta,
    size,
    seed,
    targetSpacings,
    bulkFraction = 0.6,
    chunk = 3,
    enabled = true,
  } = options;

  const [sample, setSample] = useState<SpacingSample>({
    spacings: [],
    matrices: 0,
    running: enabled,
  });

  useEffect(() => {
    if (!enabled) {
      setSample({ spacings: [], matrices: 0, running: false });
      return;
    }
    let cancelled = false;
    let timer = 0;
    const random = makeSeededRandom(seed);
    const accumulated: number[] = [];
    let matrices = 0;

    setSample({ spacings: [], matrices: 0, running: true });

    const step = () => {
      if (cancelled) return;
      for (let i = 0; i < chunk && accumulated.length < targetSpacings; i++) {
        accumulated.push(
          ...unfoldSemicircle(betaEnsembleSpectrum(size, beta, random), bulkFraction),
        );
        matrices++;
      }
      const done = accumulated.length >= targetSpacings;
      setSample({ spacings: accumulated.slice(), matrices, running: !done });
      if (!done) timer = window.setTimeout(step, 0);
    };

    timer = window.setTimeout(step, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [beta, size, seed, targetSpacings, bulkFraction, chunk, enabled]);

  return sample;
}

/** Set up a canvas for the device pixel ratio and return its 2D context. */
export function prepareCanvas(
  canvas: HTMLCanvasElement,
): { ctx: CanvasRenderingContext2D; width: number; height: number } | null {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (width === 0 || height === 0) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
    canvas.width = width * dpr;
    canvas.height = height * dpr;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = PLOT.background;
  ctx.fillRect(0, 0, width, height);
  return { ctx, width, height };
}
