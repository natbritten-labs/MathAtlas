/** Metrics the reader can start from and edit. */
export interface SurfacePreset {
  id: string;
  name: string;
  coords: readonly [string, string];
  g: readonly [string, string, string];
  /** The window shown: x from, x to, y from, y to. */
  window: readonly [number, number, number, number];
  note: string;
}
/** Two-dimensional metrics: g_xx, g_xy, g_yy. All use coordinates named x and y. */
export const SURFACES: readonly SurfacePreset[] = [
  { id: 'flat', name: 'Flat', coords: ['x', 'y'], g: ['1', '0', '1'], window: [-3, 3, -2, 2], note: 'The ordinary plane: every ruler the same everywhere.' },
  { id: 'sphere', name: 'Sphere', coords: ['x', 'y'], g: ['cos(y)^2', '0', '1'], window: [-3, 3, -1.45, 1.45], note: 'A globe on a flat map, x for longitude and y for latitude: rulers laid east and west shrink towards the poles.' },
  { id: 'half-plane', name: 'Hyperbolic', coords: ['x', 'y'], g: ['1/y^2', '0', '1/y^2'], window: [-3, 3, 0.15, 4.15], note: 'Poincaré’s half-plane: distances grow without limit towards the bottom edge.' },
  { id: 'hill', name: 'Gaussian hill', coords: ['x', 'y'], g: ['1 + 4*x^2*exp(-2*(x^2+y^2))', '4*x*y*exp(-2*(x^2+y^2))', '1 + 4*y^2*exp(-2*(x^2+y^2))'], window: [-3, 3, -2, 2], note: 'The surface z = exp(−x² − y²) seen from above.' },
  { id: 'lens', name: 'Glass bead', coords: ['x', 'y'], g: ['(1 + 1.2*exp(-2*(x^2+y^2)))^2', '0', '(1 + 1.2*exp(-2*(x^2+y^2)))^2'], window: [-3, 3, -2, 2], note: 'Distances stretched near the middle, equally in all directions, as light finds them inside glass.' },
];

export interface SpacetimePreset {
  id: string;
  name: string;
  coords: readonly string[];
  g: Readonly<Record<string, string>>;
  params: Readonly<Record<string, { value: number; min: number; max: number; step: number }>>;
  /** Where to evaluate, and which coordinate the slider moves. */
  at: readonly number[];
  probe: { index: number; min: number; max: number; step: number };
  about: string;
}
/** Four-dimensional metrics in units with G = c = 1. */
export const SPACETIMES: readonly SpacetimePreset[] = [
  {
    id: 'schwarzschild', name: 'Outside a star', coords: ['t', 'r', 'theta', 'phi'],
    g: { 't,t': '-(1 - 2*M/r)', 'r,r': '1/(1 - 2*M/r)', 'theta,theta': 'r^2', 'phi,phi': 'r^2*sin(theta)^2' },
    params: { M: { value: 1, min: 0, max: 2, step: 0.05 } }, at: [0, 6, 1.1, 0], probe: { index: 1, min: 4.2, max: 20, step: 0.1 },
    about: 'Karl Schwarzschild’s solution of 1916: the empty space round any ball of mass M.',
  },
  {
    id: 'interior', name: 'Inside a star', coords: ['t', 'r', 'theta', 'phi'],
    g: { 't,t': '-(1.5*sqrt(1 - 0.02*k) - 0.5*sqrt(1 - 0.0002*k*r^2))^2', 'r,r': '1/(1 - 0.0002*k*r^2)', 'theta,theta': 'r^2', 'phi,phi': 'r^2*sin(theta)^2' },
    params: { k: { value: 20, min: 0, max: 40, step: 1 } }, at: [0, 4, 1.1, 0], probe: { index: 1, min: 0.5, max: 10, step: 0.1 },
    about: 'Schwarzschild’s second paper: a star of the same density throughout, radius 10, with 2M/R = 0.02 k.',
  },
  {
    id: 'flrw', name: 'Expanding universe', coords: ['t', 'x', 'y', 'z'],
    g: { 't,t': '-1', 'x,x': 't^(2*n)', 'y,y': 't^(2*n)', 'z,z': 't^(2*n)' },
    params: { n: { value: 0.667, min: 0, max: 1.5, step: 0.001 } }, at: [2, 0, 0, 0], probe: { index: 0, min: 0.5, max: 8, step: 0.05 },
    about: 'Flat space whose distances grow as tⁿ. Matter alone gives n = 2/3 and radiation n = 1/2.',
  },
  {
    id: 'de-sitter', name: 'Exponential growth', coords: ['t', 'x', 'y', 'z'],
    g: { 't,t': '-1', 'x,x': 'exp(2*H*t)', 'y,y': 'exp(2*H*t)', 'z,z': 'exp(2*H*t)' },
    params: { H: { value: 0.4, min: 0, max: 1, step: 0.02 } }, at: [0, 0, 0, 0], probe: { index: 0, min: -2, max: 2, step: 0.05 },
    about: 'Willem de Sitter’s universe of 1917, driven by a cosmological constant alone.',
  },
  {
    id: 'wormhole', name: 'Wormhole', coords: ['t', 'l', 'theta', 'phi'],
    g: { 't,t': '-1', 'l,l': '1', 'theta,theta': 'b^2 + l^2', 'phi,phi': '(b^2 + l^2)*sin(theta)^2' },
    params: { b: { value: 1, min: 0.3, max: 3, step: 0.05 } }, at: [0, 0.5, 1.1, 0], probe: { index: 1, min: -5, max: 5, step: 0.05 },
    about: 'Two flat spaces joined by a throat of radius b, studied by Homer Ellis in 1973 and by Michael Morris and Kip Thorne in 1988.',
  },
  {
    id: 'warp', name: 'Warp drive', coords: ['t', 'x', 'y', 'z'],
    g: { 't,t': '-1 + (v*exp(-((x - v*t)^2+y^2+z^2)/4))^2', 't,x': '-v*exp(-((x - v*t)^2+y^2+z^2)/4)', 'x,x': '1', 'y,y': '1', 'z,z': '1' },
    params: { v: { value: 1.5, min: 0, max: 3, step: 0.05 } }, at: [0, 0.3, 1.2, 0], probe: { index: 2, min: 0.05, max: 5, step: 0.05 },
    about: 'Miguel Alcubierre’s bubble of 1994, here with soft edges: space slides past the ship at v times the speed of light.',
  },
];
