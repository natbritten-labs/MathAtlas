/**
 * QCD Color Charge Algebra & Flux Tube Model
 */

import { ColorCharge } from './types';

/**
 * Check if a set of colors forms a color singlet (white)
 * Mesons: color + anti-color
 * Baryons: red + green + blue
 */
export function isColorNeutral(colors: ColorCharge[]): boolean {
  if (colors.length === 2) {
    // Meson: qq̄
    const sorted = [...colors].sort();
    return (
      (sorted[0] === 'anti-blue' && sorted[1] === 'blue') ||
      (sorted[0] === 'anti-green' && sorted[1] === 'green') ||
      (sorted[0] === 'anti-red' && sorted[1] === 'red')
    );
  }
  if (colors.length === 3) {
    // Baryon: qqq or q̄q̄q̄
    const hasR = colors.includes('red');
    const hasG = colors.includes('green');
    const hasB = colors.includes('blue');
    if (hasR && hasG && hasB) return true;
    const hasAR = colors.includes('anti-red');
    const hasAG = colors.includes('anti-green');
    const hasAB = colors.includes('anti-blue');
    if (hasAR && hasAG && hasAB) return true;
  }
  return false;
}

/**
 * 8 gluon types (color-anticolor pairs, minus singlet)
 */
export const GLUON_TYPES = [
  { color: 'red' as ColorCharge, antiColor: 'anti-blue' as ColorCharge, label: 'rb\u0304' },
  { color: 'red' as ColorCharge, antiColor: 'anti-green' as ColorCharge, label: 'rg\u0304' },
  { color: 'blue' as ColorCharge, antiColor: 'anti-red' as ColorCharge, label: 'br\u0304' },
  { color: 'blue' as ColorCharge, antiColor: 'anti-green' as ColorCharge, label: 'bg\u0304' },
  { color: 'green' as ColorCharge, antiColor: 'anti-red' as ColorCharge, label: 'gr\u0304' },
  { color: 'green' as ColorCharge, antiColor: 'anti-blue' as ColorCharge, label: 'gb\u0304' },
  { color: 'red' as ColorCharge, antiColor: 'anti-red' as ColorCharge, label: '(rr\u0304-gg\u0304)/\u221A2' },
  { color: 'red' as ColorCharge, antiColor: 'anti-red' as ColorCharge, label: '(rr\u0304+gg\u0304-2bb\u0304)/\u221A6' },
];

/**
 * Energy in GeV of a quark and antiquark r femtometres apart (the Cornell potential):
 * V(r) = sigma * r - (4/3) * alpha_s * hbar c / r
 * sigma ~ 1 GeV/fm (string tension)
 */
export function fluxTubeEnergy(r: number, sigma: number = 1, alphaS: number = 0.3): number {
  const hbarC = 0.19733; // GeV fm
  return sigma * r - ((4 / 3) * alphaS * hbarC) / Math.max(r, 0.01);
}

/**
 * String breaking threshold: the stretch sigma * r pays for a new quark-antiquark pair, at
 * quarkMass GeV for each of the two mesons it leaves. Lattice QCD finds about 1.2 fm.
 */
export function stringBreakingDistance(quarkMass: number = 0.6, sigma: number = 1): number {
  return 2 * quarkMass / sigma;
}

/**
 * Common hadrons for building exercises
 */
export const HADRONS = [
  { name: 'Proton', symbol: 'p', quarks: ['up', 'up', 'down'], colors: ['red', 'green', 'blue'] as ColorCharge[] },
  { name: 'Neutron', symbol: 'n', quarks: ['up', 'down', 'down'], colors: ['red', 'green', 'blue'] as ColorCharge[] },
  { name: 'Pi+', symbol: '\u03C0\u207A', quarks: ['up', 'anti-down'], colors: ['red', 'anti-red'] as ColorCharge[] },
  { name: 'Pi-', symbol: '\u03C0\u207B', quarks: ['anti-up', 'down'], colors: ['anti-red', 'red'] as ColorCharge[] },
  { name: 'Pi0', symbol: '\u03C0\u2070', quarks: ['up-anti-up / down-anti-down'], colors: ['red', 'anti-red'] as ColorCharge[] },
  { name: 'Kaon+', symbol: 'K\u207A', quarks: ['up', 'anti-strange'], colors: ['red', 'anti-red'] as ColorCharge[] },
  { name: 'J/\u03C8', symbol: 'J/\u03C8', quarks: ['charm', 'anti-charm'], colors: ['red', 'anti-red'] as ColorCharge[] },
  { name: 'Upsilon', symbol: '\u03A5', quarks: ['bottom', 'anti-bottom'], colors: ['red', 'anti-red'] as ColorCharge[] },
];
