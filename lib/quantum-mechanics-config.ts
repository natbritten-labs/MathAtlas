/**
 * Quantum Mechanics Module Configuration
 *
 * What an electron does between one look and the next, and how that builds atoms, colours, the
 * periodic table and solids. Everything is computed from the Schrödinger equation in
 * lib/quantum-mechanics/: a unitary solver and an eigenvalue solver on a line, a leapfrog solver in
 * the plane (WebGL 2 with a processor fallback), transfer matrices for barriers and crystals, exact
 * hydrogen, self-consistent atoms, the exact hydrogen molecular ion, spin chains and decoherence.
 */
import type { LessonInfo } from './lesson-navigation';

export const QUANTUM_MECHANICS_PAGES: LessonInfo[] = [
  {
    slug: 'why-classical-physics-failed',
    title: 'Why Classical Physics Failed',
    shortTitle: 'What Failed',
    description:
      'An atom that ought to collapse in sixteen trillionths of a second, computed as it falls, the sharp colours of real elements against the smear classical physics predicts, and vibrations that refuse their share of heat',
    demoCount: 3,
  },
  {
    slug: 'the-wave-function',
    title: 'The Wave Function',
    shortTitle: 'Wave Function',
    description:
      'Shape a wave and watch the pattern it predicts build up one detection at a time, see why phase matters even though a single look cannot show it, and send electrons, neutrons and molecules at a crystal',
    demoCount: 3,
  },
  {
    slug: 'the-schrodinger-equation',
    title: 'The Schrödinger Equation',
    shortTitle: 'Schrödinger Equation',
    description:
      'Launch an electron and watch it travel and spread, see energy as the speed at which phase turns, and paint walls, hills and wells on a plane for a wave to run through',
    demoCount: 3,
  },
  {
    slug: 'position-and-momentum',
    title: 'Position and Momentum',
    shortTitle: 'Position & Momentum',
    description:
      'One state seen two ways: squeeze it in position and it widens in momentum. A beam through a narrowing gap, the uncertainty principle as a theorem about waves, and the size it gives an atom',
    demoCount: 3,
  },
  {
    slug: 'trapped-particles',
    title: 'Trapped Particles',
    shortTitle: 'Trapped Particles',
    description:
      'Why confinement makes energy come in levels. Draw a well of any shape and find its levels, hunt for an allowed energy by hand, and set the colour of a quantum dot by its size',
    demoCount: 3,
  },
  {
    slug: 'tunnelling',
    title: 'Tunnelling',
    shortTitle: 'Tunnelling',
    description:
      'Send a wave at a barrier of any shape, account for alpha-decay half-lives that run from nanoseconds to longer than the age of the universe with one radius, and scan atoms with a tunnelling current',
    demoCount: 3,
  },
  {
    slug: 'the-harmonic-oscillator',
    title: 'The Harmonic Oscillator',
    shortTitle: 'Harmonic Oscillator',
    description:
      'The evenly spaced ladder and the energy that is left at the bottom, packets that swing for ever without spreading, and the vibrations of real molecules',
    demoCount: 3,
  },
  {
    slug: 'measurement',
    title: 'Measurement',
    shortTitle: 'Measurement',
    description:
      'What a look does to a wave, the averages and spreads the Born rule predicts tested on simulated runs, and the quantum Zeno effect with the figures measured in 1990',
    demoCount: 3,
  },
  {
    slug: 'spin',
    title: 'Spin',
    shortTitle: 'Spin',
    description:
      'The silver beam that split in two in 1922, magnets in a row that you can turn, and the full turn that leaves a neutron’s wave with its sign changed',
    demoCount: 3,
  },
  {
    slug: 'angular-momentum',
    title: 'Angular Momentum',
    shortTitle: 'Angular Momentum',
    description:
      'Spherical harmonics as the waves that fit on a sphere, why only one component of angular momentum can be known along with its length, and the evenly spaced radio lines of carbon monoxide',
    demoCount: 3,
  },
  {
    slug: 'the-hydrogen-atom',
    title: 'The Hydrogen Atom',
    shortTitle: 'Hydrogen Atom',
    description:
      'Orbitals as clouds you can turn and slice, how nodes and distance set the levels, a superposition that sloshes and shines, and wavelengths computed and compared with the measured ones',
    demoCount: 4,
  },
  {
    slug: 'identical-particles',
    title: 'Identical Particles',
    shortTitle: 'Identical Particles',
    description:
      'Two particles with one wave function, what it means for them to be exactly alike, pairs of photons that leave a mirror together, and the exclusion that keeps matter from being squeezed flat',
    demoCount: 3,
  },
  {
    slug: 'building-the-periodic-table',
    title: 'Building the Periodic Table',
    shortTitle: 'Periodic Table',
    description:
      'Solve any atom up to krypton as you watch, compare the energy to remove an electron with thirty-six measurements, and see why chromium and copper break the filling rule',
    demoCount: 3,
  },
  {
    slug: 'molecules-and-bonds',
    title: 'Molecules and Bonds',
    shortTitle: 'Molecules & Bonds',
    description:
      'One electron shared by two protons is the simplest bond there is. See the wave that binds and the wave that does not, compare a simple guess with the exact curve, and shake the molecule',
    demoCount: 3,
  },
  {
    slug: 'from-atoms-to-solids',
    title: 'From Atoms to Solids',
    shortTitle: 'Atoms to Solids',
    description:
      'Add wells one at a time and watch single levels become bands, compare a finite row with Bloch’s theorem for an endless one, and fill the bands to make a metal, an insulator or a semiconductor',
    demoCount: 3,
  },
  {
    slug: 'the-classical-world',
    title: 'The Classical World',
    shortTitle: 'Classical World',
    description:
      'Where Newton’s laws come from and where they stop, how surroundings wash out a superposition, Schrödinger’s cat, and what people who agree on every prediction still disagree about',
    demoCount: 4,
  },
];
