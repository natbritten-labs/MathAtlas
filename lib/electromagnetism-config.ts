/**
 * Electromagnetism Module Configuration
 *
 * How charges that never touch push one another, and why the answer turns out to be light. Every
 * picture is computed as it is watched, in SI units unless it says otherwise, by the code in
 * lib/electromagnetism/: point charges and field lines, Laplace's equation, circuits, Biot–Savart,
 * particle orbits, magnets, induction and machines, Maxwell's equations on a grid (WebGL 2 with a
 * processor fallback), the exact field of a moving charge, and the change of field between observers.
 */
import type { LessonInfo } from './lesson-navigation';

export const ELECTROMAGNETISM_PAGES: LessonInfo[] = [
  {
    slug: 'electric-fields',
    title: 'Electric Fields',
    shortTitle: 'E Fields',
    description:
      'A table of charges to push about with the field, its lines and the forces following your hand, charge laid down with a finger, Coulomb’s own balance from 1785, and how fast the field of a cluster fades',
    demoCount: 4,
  },
  {
    slug: 'gauss-law',
    title: 'Gauss’s Law',
    shortTitle: 'Gauss’s Law',
    description:
      'Bend a closed surface round some charges and watch the flux through it refuse to change, draw a cloud of charge and read off its field, and see why an empty metal shell tests the inverse square law',
    demoCount: 3,
  },
  {
    slug: 'electric-potential',
    title: 'Electric Potential',
    shortTitle: 'Potential',
    description:
      'Electric fields as a landscape for a marble to roll on, volts added up along any path you draw, and a beam of electrons that writes on a screen',
    demoCount: 3,
  },
  {
    slug: 'conductors-and-capacitors',
    title: 'Conductors and Capacitors',
    shortTitle: 'Conductors',
    description:
      'Paint metal and glass and solve the field around them, replace a metal sheet with a charge that is not there, and grow a lightning bolt towards a rod',
    demoCount: 3,
  },
  {
    slug: 'currents-and-circuits',
    title: 'Currents and Circuits',
    shortTitle: 'Circuits',
    description:
      'A bench of resistors, coils, capacitors, diodes and switches with a live oscilloscope, electrons bouncing their way through a metal, and a resistance that can be measured on a sheet of any shape',
    demoCount: 3,
  },
  {
    slug: 'magnetic-fields',
    title: 'Magnetic Fields',
    shortTitle: 'B Fields',
    description:
      'Bend a wire in space and see its field wrap round it, sort real isotopes by weight with a magnet, and stack coils until the field between them is even',
    demoCount: 3,
  },
  {
    slug: 'moving-charges',
    title: 'Moving Charges',
    shortTitle: 'Moving Charges',
    description:
      'A proton caught in the Earth’s magnetic field, spiralling, bouncing and drifting as in the Van Allen belts, a cyclotron to tune by hand, and why cosmic rays come down near the poles',
    demoCount: 3,
  },
  {
    slug: 'magnets-and-materials',
    title: 'Magnets and Materials',
    shortTitle: 'Magnets',
    description:
      'Magnetic domains that shift, stick and remember, blocks of magnet that put nearly all their field on one side, and a table of compass needles that line one another up',
    demoCount: 3,
  },
  {
    slug: 'ampere-faraday',
    title: 'Ampère’s and Faraday’s Laws',
    shortTitle: 'Ampère & Faraday',
    description:
      'Draw a loop round some wires and count what it encloses, shake a magnet in a coil to make a voltage, and drop a magnet down a copper pipe',
    demoCount: 3,
  },
  {
    slug: 'motors-and-generators',
    title: 'Motors and Generators',
    shortTitle: 'Motors',
    description:
      'A motor in three dimensions with its commutator, torque and back voltage, a generator turned by your own hand, and three still coils whose field goes round',
    demoCount: 3,
  },
  {
    slug: 'induction-at-work',
    title: 'Induction at Work',
    shortTitle: 'Induction at Work',
    description:
      'Send power across a country with and without transformers, stop a metal plate with a magnet and then cut slots in it, and find out why only some pans work on an induction hob',
    demoCount: 3,
  },
  {
    slug: 'maxwell-equations',
    title: 'Maxwell’s Equations',
    shortTitle: 'Maxwell',
    description:
      'Carry a charge about and watch all four equations balance on a box you choose, find the current that is missing inside a capacitor, and get the speed of light from two measurements on a bench',
    demoCount: 3,
  },
  {
    slug: 'em-waves',
    title: 'Electromagnetic Waves',
    shortTitle: 'EM Waves',
    description:
      'A tank of light in real time in which to paint mirrors, glass and aerials, a stack of polarisers that lets through more when you add to it, and the whole spectrum at its true scale',
    demoCount: 3,
  },
  {
    slug: 'radiation-and-antennas',
    title: 'Radiation and Antennas',
    shortTitle: 'Radiation',
    description:
      'Shake a charge by hand and watch the kinks in its field run out at the speed of light, stop one suddenly, and steer a beam from a row of aerials that never move',
    demoCount: 3,
  },
  {
    slug: 'applications',
    title: 'Energy in the Field',
    shortTitle: 'Field Energy',
    description:
      'The energy of a circuit travels outside its wires. Follow it from battery to lamp, send it across a gap between two tuned coils, and look for the hot spots in a microwave oven',
    demoCount: 3,
  },
  {
    slug: 'fields-and-relativity',
    title: 'Fields and Relativity',
    shortTitle: 'Relativity',
    description:
      'Ride alongside the electrons in a wire and see magnetism turn into electricity, mix electric and magnetic fields by moving, and repeat the thought that opens Einstein’s paper of 1905',
    demoCount: 3,
  },
];
