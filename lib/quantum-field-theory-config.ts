/**
 * Quantum Field Theory Module Configuration
 * Defines the structure and navigation for the Quantum Field Theory pages
 *
 * The framework behind the Standard Model, built from things the reader can
 * run: a field as a lattice of oscillators, the path integral as a Monte
 * Carlo simulation, Feynman diagrams as terms of a series checked against the
 * exact answer, renormalisation as something measured, and a gauge theory
 * simulated until it confines. Where the Particle Physics module tours the
 * particles and forces, this one builds the machinery underneath.
 */

interface QFTPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const QFT_PAGES: QFTPageInfo[] = [
  {
    slug: 'fields-from-oscillators',
    title: 'From Oscillators to Fields',
    shortTitle: 'Oscillators',
    description:
      'A field is what you get by joining oscillators with springs. Find the normal modes of a chain, give each one quantum energy levels, and watch particles appear as the quanta of waves',
    demoCount: 3,
  },
  {
    slug: 'the-vacuum',
    title: 'The Vacuum Is Not Empty',
    shortTitle: 'The Vacuum',
    description:
      'The lowest-energy state of a field still fluctuates everywhere. Sample the vacuum, measure how its fluctuations are correlated, and compute the force two plates feel from nothing at all',
    demoCount: 3,
  },
  {
    slug: 'relativity-and-antiparticles',
    title: 'Why Antiparticles Exist',
    shortTitle: 'Antiparticles',
    description:
      'A single relativistic particle cannot be kept inside its light cone, and a steep enough wall makes more of them. Follow wave packets of the Klein–Gordon and Dirac equations to see why relativity plus quantum mechanics needs fields',
    demoCount: 3,
  },
  {
    slug: 'the-path-integral',
    title: 'The Path Integral',
    shortTitle: 'Path Integral',
    description:
      'A quantum particle takes every path at once. Add up the arrows, rotate time to turn oscillation into decay, and recover energy levels and tunnelling from random paths',
    demoCount: 3,
  },
  {
    slug: 'a-field-theory-in-one-integral',
    title: 'A Field Theory in One Integral',
    shortTitle: 'Zero Dimensions',
    description:
      'Shrink spacetime to a point and the path integral becomes an ordinary integral you can do exactly. Generate its Feynman diagrams, count their symmetry factors, and watch the perturbation series diverge',
    demoCount: 3,
  },
  {
    slug: 'propagators-and-forces',
    title: 'Propagators and Forces',
    shortTitle: 'Propagators',
    description:
      'A force is the exchange of a field’s quanta. Build the propagator, turn exchanged mass into the range of a force, and compute a scattering amplitude from its diagrams',
    demoCount: 3,
  },
  {
    slug: 'symmetry-breaking',
    title: 'Symmetry and Its Breaking',
    shortTitle: 'Symmetry Breaking',
    description:
      'Every continuous symmetry gives a conserved current, and a vacuum that breaks one gives a massless particle. Simulate a field through its phase transition, find the Goldstone mode, and let a gauge field eat it',
    demoCount: 3,
  },
  {
    slug: 'infinities',
    title: 'Infinities and Renormalisation',
    shortTitle: 'Renormalisation',
    description:
      'Loop diagrams diverge, and the cure is to admit what you cannot measure. Watch a prediction blow up with the cutoff, then tune the bare parameters and see every physical answer settle down',
    demoCount: 3,
  },
  {
    slug: 'the-renormalisation-group',
    title: 'The Renormalisation Group',
    shortTitle: 'RG Flow',
    description:
      'Zoom out and a theory turns into another theory. Block spins until the couplings flow, find the fixed point that makes different materials behave identically, and run the couplings of the Standard Model',
    demoCount: 3,
  },
  {
    slug: 'gauge-symmetry',
    title: 'Gauge Symmetry and Light',
    shortTitle: 'Gauge Symmetry',
    description:
      'Demand that the phase of the electron field can be chosen freely at every point, and the photon is forced on you. Twist the phases, thread a flux nobody can touch, and compute the most precise prediction in science',
    demoCount: 3,
  },
  {
    slug: 'confinement',
    title: 'Confinement on a Lattice',
    shortTitle: 'Confinement',
    description:
      'Quarks are never seen alone. Simulate a gauge theory on a lattice, measure the energy of a separated pair growing without limit, and meet the unproved mass gap',
    demoCount: 3,
  },
  {
    slug: 'anomalies-and-topology',
    title: 'Anomalies and Topology',
    shortTitle: 'Anomalies',
    description:
      'Some symmetries of the equations do not survive quantisation, and the damage is counted by whole numbers. Wind a gauge field, watch energy levels cross zero, and see an integer that no small change can alter',
    demoCount: 3,
  },
  {
    slug: 'particles-depend-on-the-observer',
    title: 'Particles Depend on the Observer',
    shortTitle: 'Observers',
    description:
      'What counts as a particle depends on who is counting. Stretch space and create pairs from the vacuum, accelerate and find it warm, and follow the same mathematics to a black hole that glows',
    demoCount: 3,
  },
  {
    slug: 'what-is-a-quantum-field-theory',
    title: 'What Is a Quantum Field Theory?',
    shortTitle: 'State of Play',
    description:
      'The most accurate theories in science still lack a rigorous definition. Effective theories and why they work, the precision tests and their open tensions, and the problems nobody has solved',
    demoCount: 3,
  },
];

export function getQftPageInfo(slug: string): QFTPageInfo | undefined {
  return QFT_PAGES.find((p) => p.slug === slug);
}

function getQftPageIndex(slug: string): number {
  return QFT_PAGES.findIndex((p) => p.slug === slug);
}

export function getPreviousQftPage(slug: string): QFTPageInfo | null {
  const index = getQftPageIndex(slug);
  return index > 0 ? QFT_PAGES[index - 1] : null;
}

export function getNextQftPage(slug: string): QFTPageInfo | null {
  const index = getQftPageIndex(slug);
  return index >= 0 && index < QFT_PAGES.length - 1 ? QFT_PAGES[index + 1] : null;
}

export function getTotalQftDemos(): number {
  return QFT_PAGES.reduce((sum, p) => sum + p.demoCount, 0);
}
