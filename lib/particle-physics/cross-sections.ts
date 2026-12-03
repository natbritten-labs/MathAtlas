/**
 * Cross-Section Formulas
 * Breit-Wigner resonance and common cross-section calculations
 */

import { CrossSectionPoint, ResonancePeak } from './types';
import { MASSES } from './constants';

/**
 * Breit-Wigner resonance cross-section
 * sigma(E) = (12*pi / M^2) * (s * Gamma^2) / ((s - M^2)^2 + M^2 * Gamma^2)
 * s = E^2 (center of mass energy squared)
 */
export function breitWigner(
  E: number,
  M: number,
  Gamma: number,
  peakCrossSection: number = 1,
): number {
  const s = E * E;
  const M2 = M * M;
  const num = s * Gamma * Gamma;
  const denom = (s - M2) * (s - M2) + M2 * Gamma * Gamma;
  if (denom === 0) return peakCrossSection;
  return peakCrossSection * num / denom;
}

/**
 * Known resonance peaks in e+e- collisions
 */
export const RESONANCE_PEAKS: ResonancePeak[] = [
  { mass: 0.782, width: 0.00849, particle: '\u03C1/\u03C9', crossSection: 1500 },
  { mass: 1.02, width: 0.00426, particle: '\u03C6', crossSection: 2000 },
  { mass: 3.097, width: 0.0000929, particle: 'J/\u03C8', crossSection: 5000 },
  { mass: 3.686, width: 0.000294, particle: '\u03C8(2S)', crossSection: 2000 },
  { mass: 9.460, width: 0.0000540, particle: '\u03A5(1S)', crossSection: 800 },
  { mass: 10.023, width: 0.0000316, particle: '\u03A5(2S)', crossSection: 400 },
  { mass: MASSES.zBoson, width: 2.4952, particle: 'Z\u2070', crossSection: 40000 },
];

/**
 * Generate e+e- -> hadrons cross-section data
 * Includes QED continuum + resonance peaks
 */
export function generateEECrossSection(
  minE: number = 0.5,
  maxE: number = 200,
  points: number = 1000,
): CrossSectionPoint[] {
  const data: CrossSectionPoint[] = [];
  for (let i = 0; i < points; i++) {
    const t = i / (points - 1);
    const E = minE * Math.pow(maxE / minE, t); // log scale
    // QED continuum: sigma ~ 1/s
    let sigma = 100 / (E * E);
    // Add resonance peaks
    for (const peak of RESONANCE_PEAKS) {
      sigma += breitWigner(E, peak.mass, peak.width, peak.crossSection);
    }
    data.push({ energy: E, crossSection: sigma });
  }
  return data;
}

/**
 * Generate simulated Higgs -> gamma gamma invariant mass histogram data
 * Background: exponentially falling + signal Gaussian at 125 GeV
 */
export function generateHiggsHistogramData(
  nEvents: number = 10000,
  signalFraction: number = 0.02,
): number[] {
  const masses: number[] = [];
  const nSignal = Math.round(nEvents * signalFraction);
  const nBackground = nEvents - nSignal;

  // Background: exponential + polynomial
  for (let i = 0; i < nBackground; i++) {
    const u = Math.random();
    const m = 100 + 60 * Math.pow(u, 0.5);
    masses.push(m);
  }

  // Signal: Gaussian around 125 GeV with width ~2 GeV
  for (let i = 0; i < nSignal; i++) {
    const u1 = Math.random();
    const u2 = Math.random();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    masses.push(125.25 + 2 * z);
  }

  return masses;
}
