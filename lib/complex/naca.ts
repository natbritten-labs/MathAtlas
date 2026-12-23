/** The NACA 0012 wing section: its outline, its ideal flow, and lift and drag measured in a wind tunnel. */
import { cx, scale, TAU, type Complex } from './arithmetic';
import { drawnBody, type Body } from './flow';

/**
 * Wind-tunnel measurements on a NACA 0012 section at Reynolds number 6 million and Mach 0.15, with
 * the boundary layer tripped by 80-grit strips: angle of attack in degrees, lift coefficient, drag
 * coefficient. Source: C. L. Ladson, NASA TM 4074 (1988), as tabulated by NASA Langley's Turbulence
 * Modeling Resource (CLCD_Ladson_expdata.dat, retrieved 23 December 2026). A work of the US
 * Government, in the public domain.
 */
export const LADSON: readonly (readonly [alpha: number, lift: number, drag: number])[] = [
  [-4.04, -0.4417, 0.00871], [-2.14, -0.2385, 0.008], [-0.05, -0.0126, 0.00809], [2.05, 0.2125, 0.00816],
  [4.04, 0.4316, 0.00823], [6.09, 0.6546, 0.00885], [8.3, 0.8873, 0.0105], [10.12, 1.0707, 0.01201],
  [11.13, 1.1685, 0.01239], [12.12, 1.2605, 0.01332], [13.08, 1.3455, 0.01503], [14.22, 1.4365, 0.01625],
  [15.26, 1.5129, 0.019], [16.3, 1.5739, 0.02218], [17.13, 1.6116, 0.0256], [18.02, 0.9967, 0.18785],
  [19.08, 1.1358, 0.27292],
];

const thickness = (x: number) => 0.6 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);

/** The section with its chord from −chord/2 to chord/2 and its sharp edge on the right, anticlockwise. */
export function naca0012(chord: number, perSide = 80): Complex[] {
  return Array.from({ length: 2 * perSide }, (_, k) => {
    const x = 0.5 * (1 + Math.cos((Math.PI * k) / perSide));
    return scale(cx(x - 0.5, (k <= perSide ? 1 : -1) * thickness(x)), chord);
  });
}

/** Ideal flow round the section, by the numerical Riemann map of its outside. By symmetry its sharp edge is at angle 0. */
export function nacaBody(chord: number): Body | null {
  const body = drawnBody(naca0012(chord));
  return body && { ...body, trailing: 0 };
}

/** Lift coefficient of ideal flow with Kutta's circulation: 2Γ/chord at unit speed. */
export const idealLift = (body: Body, chord: number, alpha: number) => (4 * TAU * body.size * Math.sin(alpha - (body.trailing ?? 0))) / chord;
