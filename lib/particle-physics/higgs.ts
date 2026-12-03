/**
 * Higgs Mechanism & Mexican Hat Potential
 * Math for the symmetry breaking visualizations
 */

/**
 * Mexican hat potential: V(phi) = -mu^2 |phi|^2 + lambda |phi|^4
 * In 2D radial form: V(r) = -mu^2 * r^2 + lambda * r^4
 */
export function mexicanHatPotential(r: number, mu: number = 1, lambda: number = 0.5): number {
  return -mu * mu * r * r + lambda * r * r * r * r;
}

/**
 * Mexican hat potential in 3D: V(x, y) with r = sqrt(x^2 + y^2)
 */
export function mexicanHatPotential3D(x: number, y: number, mu: number = 1, lambda: number = 0.5): number {
  const r2 = x * x + y * y;
  return -mu * mu * r2 + lambda * r2 * r2;
}

/**
 * Vacuum expectation value (VEV): v = mu / sqrt(2*lambda)
 */
export function vacuumExpectationValue(mu: number = 1, lambda: number = 0.5): number {
  return mu / Math.sqrt(2 * lambda);
}

/**
 * Cosmological symmetry breaking timeline epochs
 */
export const SYMMETRY_BREAKING_EPOCHS = [
  {
    time: '10\u207B\u00B3\u2076 s',
    temperature: '10\u00B9\u2076 GeV',
    event: 'GUT Symmetry Breaking',
    description: 'Grand Unified Theory symmetry breaks. Strong force separates from electroweak.',
    energyGeV: 1e16,
  },
  {
    time: '10\u207B\u00B9\u00B2 s',
    temperature: '~100 GeV',
    event: 'Electroweak Symmetry Breaking',
    description: 'Higgs field acquires VEV. W/Z bosons gain mass. Weak force separates from EM.',
    energyGeV: 246,
  },
  {
    time: '10\u207B\u2075 s',
    temperature: '150 MeV',
    event: 'QCD Phase Transition',
    description: 'Quarks become confined into hadrons (protons, neutrons).',
    energyGeV: 0.15,
  },
  {
    time: '1 s',
    temperature: '1 MeV',
    event: 'Neutrino Decoupling',
    description: 'Neutrinos stop interacting with matter. Cosmic neutrino background forms.',
    energyGeV: 0.001,
  },
  {
    time: '380,000 years',
    temperature: '0.26 eV',
    event: 'Recombination',
    description: 'Electrons combine with nuclei. Universe becomes transparent. CMB released.',
    energyGeV: 2.6e-10,
  },
];
