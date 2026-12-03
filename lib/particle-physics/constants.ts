/**
 * Physical Constants for Particle Physics
 * All values in natural units unless noted
 */

export const ALPHA_EM = 1 / 137.035999084;          // Fine structure constant at Q=0
export const ALPHA_S_MZ = 0.1179;                   // Strong coupling at M_Z

// Particle masses (GeV/c²)
export const MASSES = {
  // Quarks
  up: 0.00216,
  down: 0.00467,
  charm: 1.27,
  strange: 0.093,
  top: 172.76,
  bottom: 4.18,
  // Leptons
  electron: 0.000511,
  muon: 0.10566,
  tau: 1.77686,
  electronNeutrino: 0,     // effectively zero
  muonNeutrino: 0,
  tauNeutrino: 0,
  // Gauge bosons
  photon: 0,
  gluon: 0,
  wBoson: 80.379,
  zBoson: 91.1876,
  // Scalar boson
  higgs: 125.25,
} as const;

// CKM Wolfenstein parameters
export const WOLFENSTEIN = {
  lambda: 0.22650,
  A: 0.790,
  rhoBar: 0.141,
  etaBar: 0.357,
} as const;

// Force relative strengths (at typical nuclear scale ~1 GeV)
export const FORCE_STRENGTHS = {
  strong: 1,
  electromagnetic: 1 / 137,
  weak: 1e-6,
  gravity: 6e-39,
} as const;

// Color display constants
export const PARTICLE_COLORS = {
  quark: '#f43f5e',          // rose-500
  lepton: '#3b82f6',         // blue-500
  gaugeBoson: '#f59e0b',     // amber-500
  higgs: '#10b981',          // emerald-500
  strong: '#ef4444',         // red-500
  electromagnetic: '#3b82f6', // blue-500
  weak: '#a855f7',           // purple-500
  gravity: '#6b7280',        // gray-500
} as const;

// Color charge display colors
export const COLOR_CHARGE_COLORS = {
  red: '#ef4444',
  green: '#22c55e',
  blue: '#3b82f6',
  'anti-red': '#06b6d4',     // cyan (complement)
  'anti-green': '#ec4899',   // pink (complement)
  'anti-blue': '#f59e0b',    // amber (complement)
  none: '#9ca3af',
} as const;
