/**
 * Fourier Transform algorithms
 */

import { fftComplex } from './fft';
import {
  Complex,
  complex,
  Point2D,
  FourierCoefficient,
  FrequencyBin,
} from './types';

/**
 * Pad signal to next power of 2
 */
function padToPowerOf2(signal: number[]): number[] {
  const N = signal.length;
  const nextPow2 = Math.pow(2, Math.ceil(Math.log2(N)));
  const padded = new Array(nextPow2).fill(0);
  for (let i = 0; i < N; i++) {
    padded[i] = signal[i];
  }
  return padded;
}

/**
 * Convert real signal to complex
 */
function realToComplex(signal: number[]): Complex[] {
  return signal.map((v) => complex.create(v, 0));
}

/**
 * FFT for real-valued signal (convenience function)
 */
export function fftReal(signal: number[]): Complex[] {
  const padded = padToPowerOf2(signal);
  const complexSignal = realToComplex(padded);
  return fftComplex(complexSignal);
}

/**
 * Compute frequency bins from FFT result
 */
export function getFrequencyBins(
  fftResult: Complex[],
  sampleRate: number
): FrequencyBin[] {
  const N = fftResult.length;
  const bins: FrequencyBin[] = [];

  for (let k = 0; k < N / 2; k++) {
    const c = fftResult[k];
    bins.push({
      frequency: (k * sampleRate) / N,
      // Single-sided amplitude: 2|X[k]|/N for k >= 1, but |X[0]|/N for the
      // DC bin, which has no mirrored negative-frequency partner.
      magnitude: k === 0 ? complex.magnitude(c) / N : complex.magnitude(c) / (N / 2),
      phase: complex.phase(c),
      complex: c,
    });
  }

  return bins;
}

/**
 * Compute Fourier series coefficients for a path (2D drawing)
 * Uses complex Fourier series: c_n = (1/T) ∫ f(t) e^(-i n ω t) dt
 */
export function computePathFourierCoefficients(
  path: Point2D[],
  numCoefficients: number
): FourierCoefficient[] {
  const N = path.length;
  const coefficients: FourierCoefficient[] = [];

  // Compute coefficients for frequencies from -numCoefficients/2 to numCoefficients/2
  const halfCoeffs = Math.floor(numCoefficients / 2);

  for (let n = -halfCoeffs; n <= halfCoeffs; n++) {
    let sumRe = 0;
    let sumIm = 0;

    for (let k = 0; k < N; k++) {
      const t = k / N;
      const angle = -2 * Math.PI * n * t;

      // Treat path as complex function: f(t) = x(t) + i*y(t)
      const x = path[k].x;
      const y = path[k].y;

      // Multiply by e^(-i n ω t)
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      sumRe += x * cosA - y * sinA;
      sumIm += x * sinA + y * cosA;
    }

    sumRe /= N;
    sumIm /= N;

    const coeff: Complex = { re: sumRe, im: sumIm };
    const amplitude = complex.magnitude(coeff);
    const phase = complex.phase(coeff);

    coefficients.push({
      freq: n,
      amplitude,
      phase,
      complex: coeff,
    });
  }

  // Sort by amplitude (largest first) for better visualization
  coefficients.sort((a, b) => b.amplitude - a.amplitude);

  return coefficients;
}

/**
 * Get epicycle chain positions at time t
 * Returns array of circle centers for visualization
 */
export function getEpicycleChain(
  coefficients: FourierCoefficient[],
  t: number
): Point2D[] {
  const positions: Point2D[] = [{ x: 0, y: 0 }];
  let x = 0;
  let y = 0;

  for (const coeff of coefficients) {
    const angle = 2 * Math.PI * coeff.freq * t + coeff.phase;
    x += coeff.amplitude * Math.cos(angle);
    y += coeff.amplitude * Math.sin(angle);
    positions.push({ x, y });
  }

  return positions;
}

