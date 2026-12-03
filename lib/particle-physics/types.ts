/**
 * Particle Physics Type Definitions
 * Core interfaces used across all particle physics demos
 */

type ParticleType = 'quark' | 'lepton' | 'gauge_boson' | 'scalar_boson';
type ParticleGeneration = 1 | 2 | 3;
export type ColorCharge = 'red' | 'green' | 'blue' | 'anti-red' | 'anti-green' | 'anti-blue' | 'none';
type SpinType = 0 | 0.5 | 1;

export interface Particle {
  id: string;
  name: string;
  symbol: string;
  antiSymbol?: string;
  type: ParticleType;
  generation?: ParticleGeneration;
  mass: number;          // in GeV/c²
  charge: number;        // in units of e
  spin: SpinType;
  colorCharge: ColorCharge;
  // Quantum numbers
  baryonNumber: number;
  leptonNumber: number;
  strangeness: number;
  charm: number;
  bottomness: number;
  topness: number;
  isospin?: number;
  weakIsospin?: number;
  hypercharge?: number;
  // Display
  color: string;         // CSS color for rendering
  description: string;
  discoveryYear?: number;
  lifetime?: number;     // in seconds (Infinity for stable)
  decayModes?: DecayMode[];
}

interface DecayMode {
  products: string[];    // particle IDs
  branchingRatio: number;
  description: string;
}

interface FeynmanVertex {
  id: string;
  x: number;
  y: number;
  type: 'interaction' | 'external_in' | 'external_out';
}

interface FeynmanPropagator {
  id: string;
  from: string;  // vertex ID
  to: string;    // vertex ID
  particleId: string;
  type: PropagatorType;
  label?: string;
}

export type PropagatorType = 'fermion' | 'photon' | 'gluon' | 'weak_boson' | 'higgs' | 'scalar';

export interface FeynmanDiagram {
  vertices: FeynmanVertex[];
  propagators: FeynmanPropagator[];
  name?: string;
  description?: string;
}

export interface ConservationResult {
  conserved: boolean;
  charge: { before: number; after: number; conserved: boolean };
  baryonNumber: { before: number; after: number; conserved: boolean };
  leptonNumber: { before: number; after: number; conserved: boolean };
  strangeness: { before: number; after: number; conserved: boolean };
  charm: { before: number; after: number; conserved: boolean };
  bottomness: { before: number; after: number; conserved: boolean };
  topness: { before: number; after: number; conserved: boolean };
  energy: { valid: boolean; message: string };
}

export interface ForceInfo {
  name: string;
  carrier: string;
  carrierSymbol: string;
  relativeStrength: number;
  range: number | typeof Infinity;  // in meters
  affectedParticles: ParticleType[];
  color: string;
  description: string;
}

export interface CrossSectionPoint {
  energy: number;  // GeV
  crossSection: number;  // picobarns
}

export interface ResonancePeak {
  mass: number;     // GeV
  width: number;    // GeV
  particle: string;
  crossSection: number;
}

