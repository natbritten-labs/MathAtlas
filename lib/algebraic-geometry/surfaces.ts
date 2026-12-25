/** Surfaces worth looking at, with their equations as typed. Irrational constants are given to 12 figures. */
export interface SurfacePreset {
  id: string;
  name: string;
  equation: string;
  radius: number;
  note: string;
  /** Known number of singular points of the complex surface, with who found the bound. */
  nodes?: number;
}

// (1+√5)/2 and its square
const G2 = 2.61803398875;
const barth = `4(${G2}x^2-y^2)(${G2}y^2-z^2)(${G2}z^2-x^2) - 4.2360679775(x^2+y^2+z^2-1)^2`;
/** Kummer's quartic with parameter m = μ². The four planes (1 ± z)² = 2x², 2y² multiply out without the root. */
export function kummer(m: number): string {
  const l = (3 * m - 1) / (3 - m);
  return `(x^2+y^2+z^2-${m})^2 - ${l.toFixed(12)}((1-z)^2-2x^2)((1+z)^2-2y^2)`.replace('- -', '+ ');
}

export const SURFACE_PRESETS: SurfacePreset[] = [
  { id: 'clebsch', name: 'Clebsch cubic', equation: '81(x^3+y^3+z^3) - 189(x^2y+x^2z+y^2x+y^2z+z^2x+z^2y) + 54xyz + 126(xy+yz+zx) - 9(x^2+y^2+z^2) - 9(x+y+z) + 1', radius: 1.3, note: 'A smooth cubic. All 27 of its lines are real.', nodes: 0 },
  { id: 'cayley', name: 'Cayley cubic', equation: '4(x^2+y^2+z^2) + 16xyz - 1', radius: 1.35, note: 'A cubic with four cone points. A cubic surface cannot have more.', nodes: 4 },
  { id: 'barth', name: 'Barth sextic', equation: barth, radius: 1.75, note: 'Degree 6 with 65 cone points, the most possible in degree 6. Fifteen of them are at infinity.', nodes: 65 },
  { id: 'kummer', name: 'Kummer quartic', equation: kummer(1.7), radius: 1.9, note: 'Degree 4 with 16 cone points, the most possible in degree 4.', nodes: 16 },
  { id: 'heart', name: 'A heart', equation: '(x^2+9/4y^2+z^2-1)^3 - x^2z^3 - 9/80y^2z^3', radius: 1.6, note: 'Degree 6. Two sharp points, at the top and the bottom.' },
  { id: 'whitney', name: 'Whitney umbrella', equation: 'x^2 - y^2z', radius: 1.5, note: 'Two sheets cross along the upper half of a line. The lower half is still part of the solution set, too thin to see.' },
  { id: 'ding', name: 'Ding-dong', equation: 'x^2+y^2 - (1-z)z^2', radius: 1.6, note: 'A cubic of revolution, with one cone point.', nodes: 1 },
  { id: 'torus', name: 'Torus', equation: '(x^2+y^2+z^2+0.77)^2 - 4(x^2+y^2)', radius: 1.8, note: 'An ordinary ring is algebraic, of degree 4.' },
  { id: 'chmutov', name: 'Chmutov quartic', equation: '8(x^4+y^4+z^4) - 8(x^2+y^2+z^2) + 3', radius: 1.7, note: 'Built from Chebyshev polynomials: smooth lumps joined in a lattice.' },
  { id: 'steiner', name: 'Steiner’s Roman surface', equation: 'x^2y^2+y^2z^2+z^2x^2 - xyz', radius: 0.75, note: 'The projective plane squeezed into space. It has to pass through itself.' },
  { id: 'daisy', name: 'Daisy', equation: '(x^2-y^3)^2 - (z^2-y^2)^3', radius: 1.4, note: 'Degree 6, with folds that meet at one very bad point.' },
];
