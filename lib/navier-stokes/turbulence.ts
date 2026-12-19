/**
 * Kolmogorov's 1941 scales for everyday flows. With energy dissipated at a rate ε per unit mass
 * (estimated as U³/L for a flow of speed U and size L) and kinematic viscosity ν, the smallest
 * eddies have size η = (ν³/ε)^{1/4}, and a simulation that resolves every scale in a box of size L
 * needs about (L/η)³ ~ Re^{9/4} grid points.
 *
 * Viscosities are standard handbook values at about 20 °C (water 1.0 × 10⁻⁶ m²/s, air
 * 1.5 × 10⁻⁵ m²/s) and, for cruising altitude, the International Standard Atmosphere at 10 km
 * (density 0.41 kg/m³, dynamic viscosity 1.46 × 10⁻⁵ Pa·s, so ν ≈ 3.5 × 10⁻⁵ m²/s). The speeds and
 * sizes are typical round values chosen for illustration, not measurements.
 */

export interface FlowExample {
  id: string;
  label: string;
  /** Speed U in m/s. */
  speed: number;
  /** Size L in metres. */
  size: number;
  /** Kinematic viscosity ν in m²/s. */
  nu: number;
  fluid: string;
}

export const FLOW_EXAMPLES: readonly FlowExample[] = [
  { id: 'honey', label: 'Honey poured from a spoon', speed: 0.02, size: 0.01, nu: 5e-3, fluid: 'honey (roughly 10⁻³ to 10⁻² m²/s, depending on type and temperature)' },
  { id: 'coffee', label: 'Coffee stirred in a cup', speed: 0.1, size: 0.05, nu: 1e-6, fluid: 'water at 20 °C' },
  { id: 'swimmer', label: 'A swimmer', speed: 1.5, size: 1.8, nu: 1e-6, fluid: 'water at 20 °C' },
  { id: 'car', label: 'Air round a car on a motorway', speed: 30, size: 4, nu: 1.5e-5, fluid: 'air at 20 °C' },
  { id: 'airliner', label: 'Air over an airliner wing at cruise', speed: 250, size: 5, nu: 3.5e-5, fluid: 'air at 10 km (standard atmosphere)' },
  { id: 'river', label: 'A river', speed: 1, size: 50, nu: 1e-6, fluid: 'water at 20 °C' },
  { id: 'atmosphere', label: 'Weather: the lower atmosphere', speed: 10, size: 1000, nu: 1.5e-5, fluid: 'air at 20 °C' },
];

export interface KolmogorovScales {
  reynolds: number;
  /** Dissipation rate ε = U³/L in W/kg (m²/s³). */
  epsilon: number;
  /** Kolmogorov length η = (ν³/ε)^{1/4}, in metres. */
  eta: number;
  /** Kolmogorov time τ = (ν/ε)^{1/2}, in seconds. */
  tau: number;
  /** Grid points (L/η)³ to resolve every scale in a box of side L. */
  gridPoints: number;
}

export function kolmogorovScales(speed: number, size: number, nu: number): KolmogorovScales {
  const U = Math.max(1e-12, speed);
  const L = Math.max(1e-12, size);
  const n = Math.max(1e-12, nu);
  const epsilon = U ** 3 / L;
  const eta = (n ** 3 / epsilon) ** 0.25;
  return { reynolds: (U * L) / n, epsilon, eta, tau: Math.sqrt(n / epsilon), gridPoints: (L / eta) ** 3 };
}

/** Kolmogorov's prediction for the energy spectrum in the inertial range, E(k) = C ε^{2/3} k^{−5/3}, C ≈ 1.5. */
export function kolmogorovSpectrum(epsilon: number, k: number, C = 1.5): number {
  return C * epsilon ** (2 / 3) * k ** (-5 / 3);
}
