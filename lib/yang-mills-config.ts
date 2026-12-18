/**
 * Yang–Mills and the Mass Gap Module Configuration
 *
 * The Millennium problem about the quantum fields behind the nuclear forces: do they exist as
 * mathematics in four dimensions, and is there a least energy above the vacuum? Everything is
 * computed live by lib/yang-mills/ and the SU(2) lattice engine in lib/qft/lattice-gauge.ts: gauge
 * transformations on graphs, holonomy and curvature, the Aharonov–Bohm effect, SU(3) transport,
 * colliding classical waves, instantons, solvable chains, lattice Monte Carlo in two, three and four
 * dimensions, the running coupling, exact two-dimensional theory, and a glueball mass measured in
 * the browser, with a dated status board.
 */
import type { LessonInfo } from './lesson-navigation';

export const YANG_MILLS_PAGES: LessonInfo[] = [
  {
    slug: 'the-problem',
    title: 'The Problem',
    shortTitle: 'The Problem',
    description:
      'What the Clay Mathematics Institute asks for: a quantum Yang–Mills theory on four-dimensional space for every compact simple gauge group, and a gap above the vacuum. Choose the group, grow the box, and run a first simulation',
    demoCount: 3,
  },
  {
    slug: 'symmetry-you-can-choose-locally',
    title: 'Symmetry You Can Choose Locally',
    shortTitle: 'Local Symmetry',
    description:
      'Change a convention at one place only and comparisons between places need a correction. Redenominate currencies, turn the phases of a charged field one site at a time, and gauge away every link that can go',
    demoCount: 3,
  },
  {
    slug: 'connections-and-curvature',
    title: 'Connections and Curvature',
    shortTitle: 'Curvature',
    description:
      'A connection carries a value along a path, and curvature is what is left after a closed loop. Draw loops and compare two computations, shrink a non-abelian square to a point, and roll a ball round a rectangle',
    demoCount: 3,
  },
  {
    slug: 'electromagnetism-as-a-gauge-theory',
    title: 'Electromagnetism as a Gauge Theory',
    shortTitle: 'Electromagnetism',
    description:
      'The group U(1) gives Maxwell’s theory. Send an electron wave past a hidden solenoid, try to put a net magnetic flux through a closed box, and see why Dirac’s monopole comes in whole units',
    demoCount: 3,
  },
  {
    slug: 'non-abelian-fields',
    title: 'Non-abelian Fields',
    shortTitle: 'Non-abelian',
    description:
      'In 1954 Yang and Mills replaced the phase by a matrix. Carry a quark’s colour along two routes, collide two classical waves that scatter each other, and read which gluons interact from the structure constants',
    demoCount: 3,
  },
  {
    slug: 'the-yang-mills-equations',
    title: 'The Yang–Mills Equations',
    shortTitle: 'The Equations',
    description:
      'The action, its critical points, and the instantons of 1975. Integrate an instanton’s action to 8π² and its charge to one, cool a random field until lumps appear, and watch uniform fields move chaotically',
    demoCount: 3,
  },
  {
    slug: 'what-a-mass-gap-is',
    title: 'What a Mass Gap Is',
    shortTitle: 'The Mass Gap',
    description:
      'A least energy above the ground state, seen three ways: the levels of a quantum chain solved exactly, the decay of correlations along a chain of spins, and a row of pendulums that refuses slow waves',
    demoCount: 3,
  },
  {
    slug: 'quantising-a-field',
    title: 'Quantising a Field',
    shortTitle: 'Quantising',
    description:
      'Path integrals, the turn to imaginary time, and what the axioms of Wightman and of Osterwalder and Schrader ask of a theory. Test candidate correlation functions for reflection positivity',
    demoCount: 3,
  },
  {
    slug: 'fields-on-a-lattice',
    title: 'Fields on a Lattice',
    shortTitle: 'The Lattice',
    description:
      'Wilson’s 1974 formulation: a group element on every link, an energy for every plaquette. Run it live in two, three and four dimensions, look inside a single update, and test it against expansions and published values',
    demoCount: 3,
  },
  {
    slug: 'confinement',
    title: 'Confinement',
    shortTitle: 'Confinement',
    description:
      'Large Wilson loops decide whether charges can be pulled apart. Scan the force in SU(2) and in electromagnetism, tile a loop at strong coupling, and stretch a string until it breaks or does not',
    demoCount: 3,
  },
  {
    slug: 'asymptotic-freedom',
    title: 'Asymptotic Freedom',
    shortTitle: 'Asymptotic Freedom',
    description:
      'The coupling fades at short distances, which tells the lattice how to reach the continuum. Add particles of each spin, extrapolate published masses to zero spacing, and measure a mass that no power of the coupling can give',
    demoCount: 3,
  },
  {
    slug: 'two-dimensions-and-three',
    title: 'Two Dimensions and Three',
    shortTitle: 'Two and Three',
    description:
      'In two dimensions the theory is solved, and the simulation can be checked against a formula. Compare three lattice actions on the way to one continuum limit, and see what has been measured and proved in three',
    demoCount: 3,
  },
  {
    slug: 'glueballs',
    title: 'Glueballs',
    shortTitle: 'Glueballs',
    description:
      'The lightest particle of the theory is made of the field alone. Measure its mass yourself on a three-dimensional lattice, read the published spectra with their errors, and see what evidence of this kind cannot settle',
    demoCount: 3,
  },
  {
    slug: 'the-state-of-the-problem',
    title: 'The State of the Problem',
    shortTitle: 'Where It Stands',
    description:
      'A dated status board for December 2026: what is proved, what is checked by machine, what is claimed and what is open, how far in the coupling the proofs reach, and what a solution would have to contain',
    demoCount: 3,
  },
];
