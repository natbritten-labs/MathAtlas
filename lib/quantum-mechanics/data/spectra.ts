/**
 * Strong visible lines of a few elements in a discharge lamp, wavelengths in air (nm).
 *
 * Source: A. Kramida, Yu. Ralchenko, J. Reader and the NIST ASD Team, NIST Atomic Spectra Database,
 * physics.nist.gov/asd, DOI 10.18434/T4W30F, retrieved 23 December 2026. NIST Standard Reference
 * Database 78. NIST claims copyright in its Standard Reference Data compilations; the few measured
 * values quoted here are facts, given with their citation. Hydrogen is in hydrogen-lines.ts. Weak lines are left out, and the lines are drawn equally bright.
 */
export type Lamp = 'H' | 'He' | 'Ne' | 'Na' | 'Hg';

export const LAMP_LINES: Record<Exclude<Lamp, 'H'>, number[]> = {
  He: [388.8648, 447.14802, 501.56783, 587.5621, 667.8151, 706.519, 728.1349],
  Ne: [540.05616, 585.24878, 616.35937, 621.72812, 626.64952, 633.44276, 638.29914, 640.2248, 650.65277, 659.89528, 692.94672, 703.24128],
  Na: [588.995095, 589.592424],
  Hg: [404.6565, 407.7837, 435.8335, 546.075, 576.961, 579.067],
};
