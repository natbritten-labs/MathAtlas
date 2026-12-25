import { gaussians } from './nbody';

/** Lines that galaxies show, by their wavelength in the laboratory in air, nanometres. Positive strength is bright, negative dark. */
export interface SpectralLine {
  name: string;
  at: number;
}
export const LINES: readonly SpectralLine[] = [
  { name: 'Ca K', at: 393.37 },
  { name: 'Ca H', at: 396.85 },
  { name: 'Hγ', at: 434.05 },
  { name: 'Hβ', at: 486.13 },
  { name: 'O', at: 500.68 },
  { name: 'Mg', at: 517.5 },
  { name: 'Na', at: 589.3 },
  { name: 'Hα', at: 656.28 },
];
export interface Target {
  name: string;
  /** Measured redshift, from the Sun. */
  z: number;
  /** Strength of each of LINES, and their width in nanometres. */
  strengths: readonly number[];
  width: number;
  seed: number;
  note: string;
}
/** Redshifts as listed in the NASA/IPAC Extragalactic Database; the shapes of the spectra are made up. */
export const TARGETS: readonly Target[] = [
  { name: 'Andromeda', z: -0.001, strengths: [-0.6, -0.55, -0.15, -0.2, 0.05, -0.3, -0.28, 0.1], width: 1.2, seed: 3, note: 'Its light is shifted to the blue: Andromeda comes towards us at about 300 km/s. V. M. Slipher measured this first, in 1912.' },
  { name: 'Coma cluster, NGC 4889', z: 0.0217, strengths: [-0.6, -0.55, -0.12, -0.18, 0.02, -0.32, -0.3, -0.05], width: 1.6, seed: 5, note: 'An old giant galaxy with hardly any young stars, so its lines are dark: cool gas in the stars takes light away.' },
  { name: '3C 273', z: 0.158, strengths: [0, 0, 0.35, 0.6, 0.28, 0, 0, 0.95], width: 5, seed: 9, note: 'In 1963 Maarten Schmidt saw that the strange bright lines of this “star” were ordinary hydrogen, shifted by 16%. It was the first quasar understood.' },
  { name: 'a galaxy making stars', z: 0.42, strengths: [-0.25, -0.2, 0.25, 0.45, 0.8, -0.1, -0.1, 0.95], width: 1.6, seed: 12, note: 'A made-up galaxy. Its bright lines come from gas lit up by hot young stars.' },
];
/** Brightness against wavelength (nm) between a and b, with some noise. */
export function makeSpectrum(t: Target, a: number, b: number, n: number): [number, number][] {
  const g = gaussians(t.seed);
  return Array.from({ length: n + 1 }, (_, i) => {
    const w = a + ((b - a) * i) / n;
    const rest = w / (1 + t.z);
    // A smooth continuum: old stars are faint below 400 nm.
    let v = t.width > 4 ? 0.95 - 0.0007 * (rest - 400) : 0.42 + 0.4 / (1 + Math.exp(-(rest - 402) / 8)) + 0.0003 * (rest - 400);
    LINES.forEach((l, k) => (v += t.strengths[k] * 0.5 * Math.exp(-(((rest - l.at) / t.width) ** 2) / 2)));
    return [w, v + 0.018 * g()];
  });
}
/** How well the lines, shifted by z, sit on the target's own: 1 is perfect. */
export const matched = (t: Target, z: number) => Math.exp(-((((z - t.z) * 500) / (t.width * 1.2)) ** 2) / 2);
/** Speed that a redshift would stand for if space did not grow: the relativistic Doppler formula, km/s. */
export const doppler = (z: number) => (299792.458 * ((1 + z) ** 2 - 1)) / ((1 + z) ** 2 + 1);
