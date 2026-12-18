/**
 * Waves and Optics Module Configuration
 *
 * Sound, light, ripples, strings and quantum particles obey the same mathematics. Every wave in
 * the module is computed live in lib/waves/: oscillators integrated with Runge–Kutta, strings and
 * ripple tanks solved by finite differences with the Courant condition enforced, interference and
 * diffraction added up from Huygens' wavelets, rays traced through lenses and raindrops, the sky's
 * colour from Rayleigh scattering, and Maxwell's equations stepped with Yee's scheme.
 */
import type { LessonInfo } from './lesson-navigation';

export const WAVES_AND_OPTICS_PAGES: LessonInfo[] = [
  {
    slug: 'oscillations',
    title: 'Oscillations',
    shortTitle: 'Oscillations',
    description:
      'Hooke’s law gives simple harmonic motion: a point going round a circle in phase space. Swing a pendulum through any angle and time it against the exact period, then drop a ball into any well and find the spring hiding at the bottom',
    demoCount: 3,
  },
  {
    slug: 'damping-and-resonance',
    title: 'Damping and Resonance',
    shortTitle: 'Resonance',
    description:
      'Friction turns a ringing oscillator into a fading one, in three different ways. Drive it and build the resonance curve point by point, measure its Q, and see why the Tacoma Narrows Bridge fell to flutter, not to resonance',
    demoCount: 3,
  },
  {
    slug: 'coupled-oscillators',
    title: 'Coupled Oscillators',
    shortTitle: 'Coupled',
    description:
      'Two pendulums joined by a spring trade their energy back and forth. Their normal modes are eigenvectors; so are those of a line of masses. Lengthen the line and a wave appears, with a speed set by the springs',
    demoCount: 3,
  },
  {
    slug: 'travelling-waves',
    title: 'Travelling Waves',
    shortTitle: 'Travelling',
    description:
      'The wave equation, solved on a string you can shake. Pulses split in two, flip at a fixed end and not at a free one, travel at √(T/μ), and partly bounce back where a light string meets a heavy one',
    demoCount: 3,
  },
  {
    slug: 'superposition-and-standing-waves',
    title: 'Superposition and Standing Waves',
    shortTitle: 'Standing Waves',
    description:
      'Waves pass through each other and simply add. Two opposite waves make a standing wave; a plucked string is a sum of harmonics, solved and compared with its Fourier series; and a plate driven at the right pitch sorts sand into Chladni figures',
    demoCount: 3,
  },
  {
    slug: 'sound',
    title: 'Sound',
    shortTitle: 'Sound',
    description:
      'Sound is a pressure wave. Hear pitch and loudness change as you move the sliders, listen to beats between two close tones, and move a siren faster and faster until its wavefronts pile into a Mach cone',
    demoCount: 3,
  },
  {
    slug: 'waves-in-two-dimensions',
    title: 'Waves in Two Dimensions',
    shortTitle: 'Two Dimensions',
    description:
      'A ripple tank you draw in: drop pebbles, build walls and watch the waves reflect and bend round corners. Huygens’ wavelets build each new wavefront, and an elliptical wall focuses every ripple onto one point',
    demoCount: 3,
  },
  {
    slug: 'interference',
    title: 'Interference',
    shortTitle: 'Interference',
    description:
      'Two sources make fringes, and their spacing is λL/d. Add phasors by hand to see why, then light a soap film and watch its colours come from the interference of two reflections',
    demoCount: 3,
  },
  {
    slug: 'diffraction',
    title: 'Diffraction',
    shortTitle: 'Diffraction',
    description:
      'Light spreads through a slit by exactly the amount Huygens’ wavelets predict. Gratings split colours, which is why a CD shines in rainbows, and a telescope’s round mirror turns each star into an Airy disc that limits what it can resolve',
    demoCount: 3,
  },
  {
    slug: 'reflection-and-refraction',
    title: 'Reflection and Refraction',
    shortTitle: 'Refraction',
    description:
      'A lifeguard who wants to reach a swimmer fastest follows Snell’s law, and so does light: Fermat’s principle of least time. Bend a ray into glass, find the critical angle, and trap light in an optical fibre',
    demoCount: 3,
  },
  {
    slug: 'lenses-and-mirrors',
    title: 'Lenses and Mirrors',
    shortTitle: 'Lenses',
    description:
      'Drag an object past a lens and watch its image form, flip and turn virtual, checked against the thin-lens equation. Then curved mirrors, and the aberrations that exact ray tracing reveals and the equation hides',
    demoCount: 3,
  },
  {
    slug: 'dispersion-and-colour',
    title: 'Dispersion and Colour',
    shortTitle: 'Colour',
    description:
      'Glass bends blue more than red. Spread sunlight with a prism, find the rainbow’s 42° from the refractive index of water, and compute the colour of the sky and of the setting Sun from Rayleigh scattering',
    demoCount: 3,
  },
  {
    slug: 'polarisation',
    title: 'Polarisation',
    shortTitle: 'Polarisation',
    description:
      'Light’s vibration has a direction. Turn a polariser and check Malus’s cos² law, let light through two crossed polarisers by adding a third, and reflect light off glass at Brewster’s angle',
    demoCount: 3,
  },
  {
    slug: 'light-is-a-wave',
    title: 'Light Is a Wave',
    shortTitle: 'Light',
    description:
      'Maxwell found the speed of light in two constants of electricity and magnetism. Step his equations on a grid, spin Fizeau’s toothed wheel, and pull a wave packet apart to see group and phase velocity differ',
    demoCount: 3,
  },
  {
    slug: 'waves-and-quanta',
    title: 'Waves and Quanta',
    shortTitle: 'Quanta',
    description:
      'Light also arrives in lumps. Shine colours on metals and see why only the colour matters, build a double-slit pattern one particle at a time, and find the wavelength of electrons, molecules and a baseball',
    demoCount: 3,
  },
];
