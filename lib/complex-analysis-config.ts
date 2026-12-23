/**
 * Complex Analysis module configuration.
 *
 * What happens to calculus when numbers can turn as well as stretch. Everything on the page is
 * computed from the function the reader types or draws by the library in lib/complex/: a formula
 * parser with a JavaScript and a GLSL evaluator, phase portraits, a zero and pole finder, power
 * series, contour integrals with error estimates, a numerical Riemann map, ideal flow, feedback
 * loops and analytic continuation.
 */
import type { LessonInfo } from './lesson-navigation';

export const COMPLEX_ANALYSIS_PAGES: LessonInfo[] = [
  {
    slug: 'basics',
    title: 'Numbers That Turn',
    shortTitle: 'Numbers',
    description: 'Multiplication as a turn and a stretch, i² = −1 as two quarter turns, powers and roots of any number, and the cubic equations that forced complex numbers on Cardano and Bombelli',
    demoCount: 3,
  },
  {
    slug: 'functions',
    title: 'Reading a Phase Portrait',
    shortTitle: 'Portraits',
    description: 'Type any complex function and see it in colour, learn to spot zeros and poles and count their orders, and drag the roots of a polynomial or a fraction while its picture follows',
    demoCount: 4,
  },
  {
    slug: 'many-valued-functions',
    title: 'Functions with Many Values',
    shortTitle: 'Many Values',
    description: 'Walk √z or log z round a branch point and come back to a different value, choose where to cut, and walk on the Riemann surface where the function has one value again',
    demoCount: 3,
  },
  {
    slug: 'analytic',
    title: 'The Complex Derivative',
    shortTitle: 'Derivative',
    description: 'A derivative that must be the same in every direction: difference quotients all round a point, the Cauchy–Riemann equations measured for your own function, and why z̄ and |z|² fail',
    demoCount: 3,
  },
  {
    slug: 'harmonic-functions',
    title: 'Harmonic Functions',
    shortTitle: 'Harmonic',
    description: 'Real and imaginary parts as steady heat: crossing level curves, the mean value property and maximum principle, and a temperature found from its edge by formula and by random walkers',
    demoCount: 3,
  },
  {
    slug: 'contour',
    title: 'Contour Integration',
    shortTitle: 'Contours',
    description: 'Integrate along a path you draw by adding small arrows, count turns with ∮ dz/z, and deform a path to see when the answer can change',
    demoCount: 3,
  },
  {
    slug: 'cauchys-formula',
    title: 'Cauchy’s Integral Formula',
    shortTitle: 'Cauchy’s Formula',
    description: 'Rebuild a function from its values on a loop, read off derivatives of every order, and follow Liouville’s theorem to the fundamental theorem of algebra',
    demoCount: 3,
  },
  {
    slug: 'series',
    title: 'Taylor and Laurent Series',
    shortTitle: 'Series',
    description: 'Discs of convergence that grow until they touch the nearest singularity, why 1/(1 + x²) stops at 1 on a real line that shows no reason, and Laurent series ring by ring',
    demoCount: 3,
  },
  {
    slug: 'singularities',
    title: 'Singularities',
    shortTitle: 'Singularities',
    description: 'Removable points, poles and essential singularities told apart by their portraits, an endless zoom into e^(1/z), and Picard’s theorem tested on any value you ask for',
    demoCount: 3,
  },
  {
    slug: 'residues',
    title: 'The Residue Theorem',
    shortTitle: 'Residues',
    description: 'Exact bookkeeping for any loop you draw, residues that do not care how wide the circle is, and the one waiting at infinity',
    demoCount: 3,
  },
  {
    slug: 'real-integrals',
    title: 'Real Integrals by Contour',
    shortTitle: 'Real Integrals',
    description: 'Close the contour and watch the arc die, or choose the wrong half-plane and see why its answer is wrong, turn trigonometric integrals into circles, and slip round a branch cut with a keyhole',
    demoCount: 4,
  },
  {
    slug: 'counting-zeros',
    title: 'Counting Zeros',
    shortTitle: 'Counting Zeros',
    description: 'The argument principle on a loop you draw, Rouché’s theorem as a dog on a lead, and the Nyquist test for a feedback loop checked against a simulation of the loop',
    demoCount: 3,
  },
  {
    slug: 'mobius-transformations',
    title: 'Möbius Transformations',
    shortTitle: 'Möbius',
    description: 'The Riemann sphere, circles that always go to circles, a map pinned down by three points, and the elliptic, hyperbolic, parabolic and loxodromic flows',
    demoCount: 3,
  },
  {
    slug: 'conformal',
    title: 'Conformal Maps',
    shortTitle: 'Conformal',
    description: 'Warp a grid with any function and measure the angles, draw a shape and map it to the disc with a numerical Riemann map, and find out which regions cannot be matched',
    demoCount: 3,
  },
  {
    slug: 'applications',
    title: 'Wings and Electric Fields',
    shortTitle: 'Applications',
    description: 'From a cylinder to a wing by Joukowsky’s map, lift from the Kutta condition against wind-tunnel measurements, ideal flow round a shape you draw, and the field at the edge of a capacitor',
    demoCount: 4,
  },
  {
    slug: 'analytic-continuation',
    title: 'Analytic Continuation',
    shortTitle: 'Continuation',
    description: 'Carry a function along a path of overlapping discs, extend the factorial to the gamma function, get zeta past the edge of its series, and meet a wall that no path can cross',
    demoCount: 4,
  },
];
