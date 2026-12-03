/**
 * Gravitational wave utilities.
 *
 * Computes inspiral waveforms, chirp mass, and binary evolution
 * for the gravitational wave visualizations.
 */

import type { WaveformPoint } from './types';

/**
 * Chirp mass from component masses.
 * M_c = (m1 * m2)^(3/5) / (m1 + m2)^(1/5)
 */
function chirpMass(m1: number, m2: number): number {
  const totalMass = m1 + m2;
  return Math.pow(m1 * m2, 3 / 5) / Math.pow(totalMass, 1 / 5);
}

/**
 * Peters formula: rate of orbital frequency increase due to GW radiation.
 * df/dt = (96/5) * pi^(8/3) * Mc^(5/3) * f^(11/3)
 * in geometrized units.
 */
function frequencyDerivative(
  fGW: number,
  Mc: number,
): number {
  return (96 / 5) * Math.pow(Math.PI, 8 / 3) * Math.pow(Mc, 5 / 3) * Math.pow(fGW, 11 / 3);
}

/**
 * Generate a Newtonian-order inspiral waveform.
 *
 * @param m1 - mass 1 (in solar masses, for scaling)
 * @param m2 - mass 2
 * @param fStart - starting GW frequency (Hz equivalent for display)
 * @param duration - duration in arbitrary time units
 * @param nPoints - number of data points
 * @returns array of waveform data points
 */
export function generateInspiralWaveform(
  m1: number,
  m2: number,
  fStart: number = 0.01,
  duration: number = 100,
  nPoints: number = 2000,
): WaveformPoint[] {
  const Mc = chirpMass(m1, m2);
  const dt = duration / nPoints;
  const points: WaveformPoint[] = [];

  let f = fStart;
  let phase = 0;
  let t = 0;

  for (let i = 0; i < nPoints; i++) {
    // Strain amplitude scales as f^(2/3) * Mc^(5/3)
    const amplitude = Math.pow(Mc, 5 / 3) * Math.pow(Math.PI * f, 2 / 3);

    points.push({
      t,
      hPlus: amplitude * Math.cos(phase),
      hCross: amplitude * Math.sin(phase),
      frequency: f,
    });

    // Advance phase
    phase += 2 * Math.PI * f * dt;

    // Advance frequency (Peters formula)
    const dfdt = frequencyDerivative(f, Mc);
    f += dfdt * dt;

    // Stop if frequency diverges (merger)
    if (f > 10 || !isFinite(f)) break;

    t += dt;
  }

  return points;
}

