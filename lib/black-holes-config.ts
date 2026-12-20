/**
 * Black Holes Module Configuration
 *
 * What a black hole is, how one would look up close, and how we know they exist. Everything is
 * computed from the geometry in lib/black-holes/: timelike and null geodesics of Schwarzschild
 * spacetime, a per-pixel WebGL ray tracer that integrates the Binet equation (with a CPU
 * reference), a Page–Thorne accretion disk with gravitational redshift and Doppler beaming, Kerr
 * orbits and Bardeen's shadow, white dwarfs and TOV neutron stars, an orbit fit to the real
 * astrometry of the star S2, Event Horizon Telescope interferometry, the quadrupole chirp fitted to
 * real GW150914 strain, Hawking evaporation, and the Page curve from random quantum states.
 */
import type { LessonInfo } from './lesson-navigation';

export const BLACK_HOLES_PAGES: LessonInfo[] = [
  {
    slug: 'what-is-a-black-hole',
    title: 'What Is a Black Hole?',
    shortTitle: 'What Is One?',
    description:
      'Michell’s dark stars of 1783, the escape velocity that reaches the speed of light, the Schwarzschild radius of anything you type, and why the biggest black holes are less dense than water',
    demoCount: 3,
  },
  {
    slug: 'falling-in',
    title: 'Falling In',
    shortTitle: 'Falling In',
    description:
      'A probe dropped towards the hole crosses the horizon in a few seconds of its own time but never, as seen from far away. Proper time against the distant clock, the frozen star, and signals that redden and fade',
    demoCount: 3,
  },
  {
    slug: 'orbits',
    title: 'Orbits',
    shortTitle: 'Orbits',
    description:
      'The effective potential with its extra 1/r³ term, orbits that precess where Newton’s close, the innermost stable circular orbit at 6M, and plunges, all integrated live',
    demoCount: 3,
  },
  {
    slug: 'bending-light',
    title: 'Bending Light',
    shortTitle: 'Bending Light',
    description:
      'Steer a fan of light rays past the hole: bending of 4M/b far away, capture inside b = √27 M, and rays that loop round the photon sphere at 3M any number of times',
    demoCount: 3,
  },
  {
    slug: 'the-view-up-close',
    title: 'The View Up Close',
    shortTitle: 'The View',
    description:
      'A live ray tracer that integrates light’s path for every pixel: fly towards the hole, watch the stars smear into an Einstein ring around the shadow, and check the GPU against the same code on the CPU',
    demoCount: 3,
  },
  {
    slug: 'accretion-disks',
    title: 'Accretion Disks',
    shortTitle: 'Accretion Disks',
    description:
      'Glowing gas down to the innermost stable orbit, seen through the ray tracer with its redshift and beaming computed from the gas’s motion, and why accretion releases ten times more energy than fusion',
    demoCount: 3,
  },
  {
    slug: 'tidal-forces',
    title: 'Tidal Forces',
    shortTitle: 'Tides',
    description:
      'Spaghettification computed: the stretch across your body against the hole’s mass, why you could cross a giant’s horizon unharmed, and stars torn apart in tidal disruption events',
    demoCount: 3,
  },
  {
    slug: 'time-near-a-black-hole',
    title: 'Time Near a Black Hole',
    shortTitle: 'Time',
    description:
      'Clocks hovering and orbiting at different radii, a trip near the hole and back, and what spin it would take for one hour to be seven years, as on Miller’s planet',
    demoCount: 3,
  },
  {
    slug: 'inside-the-horizon',
    title: 'Inside the Horizon',
    shortTitle: 'Inside',
    description:
      'Light cones that tip over, Kruskal and Penrose diagrams you trace a fall on, and why the singularity is a moment in your future rather than a place you could avoid',
    demoCount: 3,
  },
  {
    slug: 'spinning-black-holes',
    title: 'Spinning Black Holes',
    shortTitle: 'Spin',
    description:
      'Kerr black holes: frame dragging, the ergosphere, the ISCO moving in with spin, energy stolen by the Penrose process, and the D-shaped shadow from Bardeen’s formula',
    demoCount: 3,
  },
  {
    slug: 'how-black-holes-form',
    title: 'How Black Holes Form',
    shortTitle: 'Formation',
    description:
      'White dwarfs up to the Chandrasekhar limit, neutron stars up to the TOV limit, Oppenheimer and Snyder’s collapsing star of 1939, the pair-instability gap and the puzzle of the first giant black holes',
    demoCount: 3,
  },
  {
    slug: 'finding-black-holes',
    title: 'Finding Black Holes',
    shortTitle: 'Finding Them',
    description:
      'Weigh the black hole at the centre of the Milky Way by fitting the real orbit of the star S2, test Kepler’s third law live, and find dark companions from the wobble of the stars they hold',
    demoCount: 3,
  },
  {
    slug: 'photographing-a-black-hole',
    title: 'Photographing a Black Hole',
    shortTitle: 'The Photograph',
    description:
      'Telescopes on a turning Earth sample the Fourier transform of the sky. Build the Event Horizon Telescope’s coverage, rebuild an image from sparse samples, and see why the ring of M87* is the size it is',
    demoCount: 3,
  },
  {
    slug: 'colliding-black-holes',
    title: 'Colliding Black Holes',
    shortTitle: 'Collisions',
    description:
      'The chirp computed from the quadrupole formula and played as sound, the real GW150914 strain with its chirp mass fitted, the ringdown, and Hawking’s area theorem checked on real mergers',
    demoCount: 3,
  },
  {
    slug: 'hawking-radiation',
    title: 'Hawking Radiation',
    shortTitle: 'Hawking Radiation',
    description:
      'Temperature, entropy and lifetime against mass, an evaporation integrated to its end, primordial black holes, and the laws of black-hole mechanics as the laws of thermodynamics',
    demoCount: 3,
  },
  {
    slug: 'the-information-paradox',
    title: 'The Information Paradox',
    shortTitle: 'Information',
    description:
      'Does evaporation destroy information? Page curves measured on random quantum states, a diary thrown in and recovered from the radiation, and what islands and replica wormholes did and did not settle',
    demoCount: 3,
  },
];
