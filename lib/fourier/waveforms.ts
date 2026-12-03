/**
 * Common waveform generators and sample paths
 */

import { Point2D, point2d } from './types';

/**
 * Generate a sine wave
 */
export function sineWave(
  frequency: number,
  amplitude: number,
  phase: number,
  sampleCount: number,
  duration: number = 1
): number[] {
  const samples: number[] = [];
  for (let i = 0; i < sampleCount; i++) {
    const t = (i / sampleCount) * duration;
    samples.push(amplitude * Math.sin(2 * Math.PI * frequency * t + phase));
  }
  return samples;
}

/**
 * Generate a square wave
 */
export function squareWave(
  frequency: number,
  amplitude: number,
  sampleCount: number,
  duration: number = 1
): number[] {
  const samples: number[] = [];
  const period = 1 / frequency;
  for (let i = 0; i < sampleCount; i++) {
    const t = (i / sampleCount) * duration;
    const phase = (t % period) / period;
    samples.push(phase < 0.5 ? amplitude : -amplitude);
  }
  return samples;
}

/**
 * Generate a sawtooth wave
 */
export function sawtoothWave(
  frequency: number,
  amplitude: number,
  sampleCount: number,
  duration: number = 1
): number[] {
  const samples: number[] = [];
  const period = 1 / frequency;
  for (let i = 0; i < sampleCount; i++) {
    const t = (i / sampleCount) * duration;
    const phase = (t % period) / period;
    samples.push(amplitude * (2 * phase - 1));
  }
  return samples;
}

/**
 * Generate a triangle wave
 */
export function triangleWave(
  frequency: number,
  amplitude: number,
  sampleCount: number,
  duration: number = 1
): number[] {
  const samples: number[] = [];
  const period = 1 / frequency;
  for (let i = 0; i < sampleCount; i++) {
    const t = (i / sampleCount) * duration;
    const phase = (t % period) / period;
    const value = phase < 0.5 ? 4 * phase - 1 : 3 - 4 * phase;
    samples.push(amplitude * value);
  }
  return samples;
}

/**
 * Famous paths for epicycle demos
 */
export const SAMPLE_PATHS = {
  /** Simple circle */
  circle: (numPoints: number = 100): Point2D[] => {
    const path: Point2D[] = [];
    for (let i = 0; i < numPoints; i++) {
      const t = (i / numPoints) * 2 * Math.PI;
      path.push({ x: Math.cos(t), y: Math.sin(t) });
    }
    return path;
  },

  /** Square */
  square: (numPoints: number = 100): Point2D[] => {
    const path: Point2D[] = [];
    const perSide = Math.floor(numPoints / 4);

    // Bottom
    for (let i = 0; i < perSide; i++) {
      path.push({ x: -1 + (2 * i) / perSide, y: -1 });
    }
    // Right
    for (let i = 0; i < perSide; i++) {
      path.push({ x: 1, y: -1 + (2 * i) / perSide });
    }
    // Top
    for (let i = 0; i < perSide; i++) {
      path.push({ x: 1 - (2 * i) / perSide, y: 1 });
    }
    // Left
    for (let i = 0; i < perSide; i++) {
      path.push({ x: -1, y: 1 - (2 * i) / perSide });
    }

    return path;
  },

  /** Heart shape */
  heart: (numPoints: number = 100): Point2D[] => {
    const path: Point2D[] = [];
    for (let i = 0; i < numPoints; i++) {
      const t = (i / numPoints) * 2 * Math.PI;
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y =
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t);
      path.push({ x: x / 17, y: y / 17 });
    }
    return path;
  },

  /** Figure-8 / Lemniscate */
  lemniscate: (numPoints: number = 100): Point2D[] => {
    const path: Point2D[] = [];
    for (let i = 0; i < numPoints; i++) {
      const t = (i / numPoints) * 2 * Math.PI;
      const denom = 1 + Math.sin(t) * Math.sin(t);
      path.push({
        x: Math.cos(t) / denom,
        y: (Math.sin(t) * Math.cos(t)) / denom,
      });
    }
    return path;
  },

  /** Star (5-pointed) */
  star: (numPoints: number = 100): Point2D[] => {
    const path: Point2D[] = [];
    const points = 5;
    const outerRadius = 1;
    const innerRadius = 0.4;
    const perPoint = Math.floor(numPoints / (points * 2));

    for (let i = 0; i < points * 2; i++) {
      const angle1 = (i / (points * 2)) * 2 * Math.PI - Math.PI / 2;
      const angle2 = ((i + 1) / (points * 2)) * 2 * Math.PI - Math.PI / 2;
      const r1 = i % 2 === 0 ? outerRadius : innerRadius;
      const r2 = (i + 1) % 2 === 0 ? outerRadius : innerRadius;

      for (let j = 0; j < perPoint; j++) {
        const t = j / perPoint;
        path.push({
          x: r1 * Math.cos(angle1) * (1 - t) + r2 * Math.cos(angle2) * t,
          y: r1 * Math.sin(angle1) * (1 - t) + r2 * Math.sin(angle2) * t,
        });
      }
    }

    return path;
  },

  /** Trefoil knot projection */
  trefoil: (numPoints: number = 100): Point2D[] => {
    const path: Point2D[] = [];
    for (let i = 0; i < numPoints; i++) {
      const t = (i / numPoints) * 2 * Math.PI;
      path.push({
        x: Math.sin(t) + 2 * Math.sin(2 * t),
        y: Math.cos(t) - 2 * Math.cos(2 * t),
      });
    }
    // Normalize
    const maxR = path.reduce((max, p) => Math.max(max, point2d.length(p)), 0);
    return path.map((p) => ({ x: p.x / maxR, y: p.y / maxR }));
  },

  /** Pi symbol (approximate) */
  pi: (numPoints: number = 200): Point2D[] => {
    const path: Point2D[] = [];
    const segments = [
      // Top bar
      ...Array.from({ length: 30 }, (_, i) => ({
        x: -0.8 + (1.6 * i) / 29,
        y: 0.8,
      })),
      // Right leg down
      ...Array.from({ length: 40 }, (_, i) => ({
        x: 0.5,
        y: 0.8 - (1.6 * i) / 39,
      })),
      // Right leg back up
      ...Array.from({ length: 40 }, (_, i) => ({
        x: 0.5,
        y: -0.8 + (1.6 * i) / 39,
      })),
      // Back along top
      ...Array.from({ length: 30 }, (_, i) => ({
        x: 0.5 - (0.7 * i) / 29,
        y: 0.8,
      })),
      // Left leg down with curve
      ...Array.from({ length: 50 }, (_, i) => {
        const t = i / 49;
        return {
          x: -0.2 - 0.3 * Math.sin(t * Math.PI * 0.5),
          y: 0.8 - 1.6 * t,
        };
      }),
      // Back up
      ...Array.from({ length: 50 }, (_, i) => {
        const t = 1 - i / 49;
        return {
          x: -0.2 - 0.3 * Math.sin(t * Math.PI * 0.5),
          y: 0.8 - 1.6 * t,
        };
      }),
    ];

    // Resample to numPoints
    const totalLen = segments.length;
    for (let i = 0; i < numPoints; i++) {
      const idx = Math.floor((i / numPoints) * totalLen);
      path.push(segments[idx] || segments[totalLen - 1]);
    }

    return path;
  },

  /** Signature-like scribble */
  signature: (numPoints: number = 150): Point2D[] => {
    const path: Point2D[] = [];
    for (let i = 0; i < numPoints; i++) {
      const t = (i / numPoints) * 4 * Math.PI;
      const decay = Math.exp(-t / 8);
      path.push({
        x: (t / (4 * Math.PI) - 0.5) * 2 + 0.1 * Math.sin(5 * t) * decay,
        y: 0.5 * Math.sin(t) * decay + 0.2 * Math.sin(3 * t) * decay,
      });
    }
    return path;
  },
};

/**
 * Generate square wave Fourier approximation samples
 */
export function squareWaveFourierTerms(
  numTerms: number,
  sampleCount: number
): { terms: number[][]; sum: number[] } {
  const terms: number[][] = [];
  const sum: number[] = new Array(sampleCount).fill(0);

  for (let n = 0; n < numTerms; n++) {
    const harmonic = 2 * n + 1; // 1, 3, 5, 7, ...
    const amplitude = 4 / (Math.PI * harmonic);
    const term: number[] = [];

    for (let i = 0; i < sampleCount; i++) {
      const t = (i / sampleCount) * 2 * Math.PI;
      const value = amplitude * Math.sin(harmonic * t);
      term.push(value);
      sum[i] += value;
    }

    terms.push(term);
  }

  return { terms, sum };
}

