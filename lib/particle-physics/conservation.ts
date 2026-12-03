/**
 * Conservation Law Checker
 * Pure-function utility for verifying particle reactions
 */

import { ConservationResult, Particle } from './types';
import { getParticle } from './particles';

/**
 * Check whether a reaction conserves all quantum numbers
 * @param reactantIds - particle IDs of reactants
 * @param productIds - particle IDs of products
 * @param isWeak - whether the interaction is weak (strangeness may change)
 */
export function checkConservation(
  reactantIds: string[],
  productIds: string[],
  isWeak: boolean = false,
): ConservationResult {
  const reactants = reactantIds.map(id => getParticle(id)).filter(Boolean) as Particle[];
  const products = productIds.map(id => getParticle(id)).filter(Boolean) as Particle[];

  const sum = (particles: Particle[], key: keyof Particle) =>
    particles.reduce((acc, p) => acc + (p[key] as number), 0);

  const chargeBefore = sum(reactants, 'charge');
  const chargeAfter = sum(products, 'charge');

  const baryonBefore = sum(reactants, 'baryonNumber');
  const baryonAfter = sum(products, 'baryonNumber');

  const leptonBefore = sum(reactants, 'leptonNumber');
  const leptonAfter = sum(products, 'leptonNumber');

  const strangenessBefore = sum(reactants, 'strangeness');
  const strangenessAfter = sum(products, 'strangeness');

  const charmBefore = sum(reactants, 'charm');
  const charmAfter = sum(products, 'charm');

  const bottomBefore = sum(reactants, 'bottomness');
  const bottomAfter = sum(products, 'bottomness');

  const topBefore = sum(reactants, 'topness');
  const topAfter = sum(products, 'topness');

  const chargeConserved = Math.abs(chargeBefore - chargeAfter) < 1e-9;
  const baryonConserved = Math.abs(baryonBefore - baryonAfter) < 1e-9;
  const leptonConserved = Math.abs(leptonBefore - leptonAfter) < 1e-9;
  const strangenessConserved = Math.abs(strangenessBefore - strangenessAfter) < 1e-9;
  const charmConserved = Math.abs(charmBefore - charmAfter) < 1e-9;
  const bottomConserved = Math.abs(bottomBefore - bottomAfter) < 1e-9;
  const topConserved = Math.abs(topBefore - topAfter) < 1e-9;

  // Strangeness can change in weak interactions (|ΔS| = 1)
  const strangenessOk = isWeak
    ? Math.abs(strangenessBefore - strangenessAfter) <= 1
    : strangenessConserved;

  const massBefore = sum(reactants, 'mass');
  const massAfter = sum(products, 'mass');
  const energyValid = massBefore >= massAfter;

  const conserved =
    chargeConserved &&
    baryonConserved &&
    leptonConserved &&
    strangenessOk &&
    (isWeak || charmConserved) &&
    (isWeak || bottomConserved) &&
    (isWeak || topConserved);

  return {
    conserved,
    charge: { before: chargeBefore, after: chargeAfter, conserved: chargeConserved },
    baryonNumber: { before: baryonBefore, after: baryonAfter, conserved: baryonConserved },
    leptonNumber: { before: leptonBefore, after: leptonAfter, conserved: leptonConserved },
    strangeness: { before: strangenessBefore, after: strangenessAfter, conserved: strangenessOk },
    charm: { before: charmBefore, after: charmAfter, conserved: isWeak || charmConserved },
    bottomness: { before: bottomBefore, after: bottomAfter, conserved: isWeak || bottomConserved },
    topness: { before: topBefore, after: topAfter, conserved: isWeak || topConserved },
    energy: {
      valid: energyValid,
      message: energyValid
        ? `Mass-energy available: ${(massBefore - massAfter).toFixed(4)} GeV`
        : `Energy deficit: ${(massAfter - massBefore).toFixed(4)} GeV needed`,
    },
  };
}

/**
 * Predefined reaction puzzles for the Conservation Laws page
 */
export const REACTION_PUZZLES = [
  {
    name: 'Neutron Beta Decay',
    reactants: ['down'],
    products: ['up', 'electron', 'electron-antineutrino'],
    isWeak: true,
    allowed: true,
    explanation: 'A down quark converts to an up quark via W\u207B emission. The antineutrino balances the electron\u2019s lepton number.',
  },
  {
    name: 'Electron-Positron Annihilation',
    reactants: ['electron', 'positron'],
    products: ['photon', 'photon'],
    isWeak: false,
    allowed: true,
    explanation: 'Matter-antimatter annihilation produces two photons.',
  },
  {
    name: 'Proton Decay (forbidden in SM)',
    reactants: ['up', 'up'],
    products: ['electron'],
    isWeak: false,
    allowed: false,
    explanation: 'Violates baryon number conservation. Protons are stable in the Standard Model.',
  },
  {
    name: 'Tau Decay',
    reactants: ['tau'],
    products: ['muon', 'muon-antineutrino', 'tau-neutrino'],
    isWeak: true,
    allowed: true,
    explanation: '\u03C4\u207B \u2192 \u03BC\u207B + \u03BD\u0304_\u03BC + \u03BD_\u03C4 via the weak interaction. Total lepton number is conserved.',
  },
  {
    name: 'Higgs to Two Photons',
    reactants: ['higgs'],
    products: ['photon', 'photon'],
    isWeak: false,
    allowed: true,
    explanation: 'H \u2192 \u03B3\u03B3 proceeds via top quark loop. Rare but important discovery channel.',
  },
];

