/**
 * Loop Quantum Gravity Module Configuration
 * Defines the structure and navigation for the Loop Quantum Gravity educational pages
 *
 * Space as a quantum object: background independence, holonomies, spin networks,
 * the discrete spectra of area and volume, spin foam dynamics, the big bounce,
 * black hole entropy, and what could ever be observed.
 *
 * Every idea is shown geometry-first, with the operator formalism one toggle away.
 */

interface LoopQuantumGravityPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const LOOP_QUANTUM_GRAVITY_PAGES: LoopQuantumGravityPageInfo[] = [
  {
    slug: 'the-problem-of-quantum-gravity',
    title: 'The Problem of Quantum Gravity',
    shortTitle: 'The Problem',
    description:
      'Two theories that each work perfectly, and a scale where they demand incompatible things of the same event',
    demoCount: 3,
  },
  {
    slug: 'geometry-is-the-field',
    title: 'Geometry Is the Field',
    shortTitle: 'Background Independence',
    description:
      'General relativity has no stage: the gravitational field and the geometry of space are the same object',
    demoCount: 3,
  },
  {
    slug: 'holonomies-and-loops',
    title: 'Holonomies and Loops',
    shortTitle: 'Holonomies',
    description:
      'Rewrite gravity in terms of what a vector does when you carry it around a loop, and the infinities go away',
    demoCount: 3,
  },
  {
    slug: 'spin-networks',
    title: 'Spin Networks',
    shortTitle: 'Spin Networks',
    description:
      'A graph with spins on its edges is not a picture of space — it is a quantum state of space itself',
    demoCount: 3,
  },
  {
    slug: 'the-quanta-of-area',
    title: 'The Quanta of Area',
    shortTitle: 'Area & Volume',
    description:
      'Area and volume become operators with discrete spectra, and there is a smallest nonzero patch of surface',
    demoCount: 3,
  },
  {
    slug: 'atoms-of-space',
    title: 'Atoms of Space',
    shortTitle: 'Atoms of Space',
    description:
      'Read the graph the other way and each node is a polyhedron, each link a shared face — space as a packing of grains',
    demoCount: 3,
  },
  {
    slug: 'spin-foams',
    title: 'Spin Foams',
    shortTitle: 'Spin Foams',
    description:
      'Let a spin network evolve and its history sweeps out a foam: the sum over spacetimes, one vertex at a time',
    demoCount: 3,
  },
  {
    slug: 'the-big-bounce',
    title: 'The Big Bounce',
    shortTitle: 'Big Bounce',
    description:
      'Quantum geometry adds one term to the Friedmann equation, and the Big Bang singularity turns into a bounce',
    demoCount: 3,
  },
  {
    slug: 'black-hole-entropy',
    title: 'Black Hole Entropy',
    shortTitle: 'Black Holes',
    description:
      'Count the ways a spin network can pierce a horizon and the Bekenstein-Hawking entropy comes back out',
    demoCount: 3,
  },
  {
    slug: 'signals-from-the-planck-scale',
    title: 'Signals from the Planck Scale',
    shortTitle: 'Evidence',
    description:
      'What a granular spacetime could actually do to a photon, what the data already rules out, and what is still broken',
    demoCount: 3,
  },
];

export function getLoopQuantumGravityPageInfo(
  slug: string
): LoopQuantumGravityPageInfo | undefined {
  return LOOP_QUANTUM_GRAVITY_PAGES.find((p) => p.slug === slug);
}

function getLoopQuantumGravityPageIndex(slug: string): number {
  return LOOP_QUANTUM_GRAVITY_PAGES.findIndex((p) => p.slug === slug);
}

export function getPreviousLoopQuantumGravityPage(
  slug: string
): LoopQuantumGravityPageInfo | null {
  const index = getLoopQuantumGravityPageIndex(slug);
  return index > 0 ? LOOP_QUANTUM_GRAVITY_PAGES[index - 1] : null;
}

export function getNextLoopQuantumGravityPage(
  slug: string
): LoopQuantumGravityPageInfo | null {
  const index = getLoopQuantumGravityPageIndex(slug);
  return index >= 0 && index < LOOP_QUANTUM_GRAVITY_PAGES.length - 1
    ? LOOP_QUANTUM_GRAVITY_PAGES[index + 1]
    : null;
}

export function getTotalLoopQuantumGravityDemos(): number {
  return LOOP_QUANTUM_GRAVITY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
