import { type Expr, compile2, diff, parse, simplify, sub, add, toText } from './expr';
import type { Fn2 } from './numeric';

/**
 * Plane vector fields F(x, y) = (P, Q): a library of named fields, compiled
 * with their divergence and curl (symbolically, via the CAS), and
 * streamlines traced with RK4. Shared by the line-integral, Green’s theorem
 * and flux demos.
 */

export interface Field2 {
  P: Fn2;
  Q: Fn2;
}

export interface FieldPreset {
  id: string;
  label: string;
  /** P and Q as typed formulas in x and y */
  P: string;
  Q: string;
  /** half-widths of a good viewing window centred on the origin */
  view: [number, number];
  /** a potential φ with ∇φ = F, if the field is a gradient */
  potential?: string;
  /** a sentence about the field */
  blurb: string;
}

export const FIELD_PRESETS: FieldPreset[] = [
  {
    id: 'rotation',
    label: 'Rotation',
    P: '-y',
    Q: 'x',
    view: [3, 3],
    blurb: 'Rigid rotation about the origin: speed grows with distance, every orbit is a circle, curl 2 everywhere.',
  },
  {
    id: 'source',
    label: 'Source',
    P: 'x',
    Q: 'y',
    view: [3, 3],
    potential: '(x^2 + y^2)/2',
    blurb: 'Everything streams straight out of the origin: divergence 2 everywhere, no swirl at all.',
  },
  {
    id: 'saddle',
    label: 'Saddle',
    P: 'x',
    Q: '-y',
    view: [3, 3],
    potential: '(x^2 - y^2)/2',
    blurb: 'In along the y-axis, out along the x-axis: an area-preserving squeeze, divergence and curl both zero.',
  },
  {
    id: 'vortex',
    label: 'Vortex',
    P: '-y/(x^2 + y^2)',
    Q: 'x/(x^2 + y^2)',
    view: [3, 3],
    blurb: 'A point vortex: circles again, but speed 1/r, fast at the centre and slow far out. Curl zero everywhere except the origin.',
  },
  {
    id: 'dipole',
    label: 'Dipole',
    P: '(x + 1)/((x + 1)^2 + y^2) - (x - 1)/((x - 1)^2 + y^2)',
    Q: 'y/((x + 1)^2 + y^2) - y/((x - 1)^2 + y^2)',
    view: [3, 3],
    potential: 'ln((x + 1)^2 + y^2)/2 - ln((x - 1)^2 + y^2)/2',
    blurb: 'A source at (−1, 0) and a sink at (1, 0): the flow loops from one to the other, like the field of a bar magnet.',
  },
  {
    id: 'river',
    label: 'River with eddies',
    P: '1 - 0.8 sin(x) cos(y)',
    Q: '0.8 cos(x) sin(y)',
    view: [6, 3.5],
    blurb: 'A steady current with a chain of eddies: the stream function y − 0.8 sin x sin y, so divergence is exactly zero.',
  },
  {
    id: 'hill',
    label: 'Gradient of a hill',
    P: '-x e^(-(x^2 + y^2)/2)',
    Q: '-y e^(-(x^2 + y^2)/2)',
    view: [3, 3],
    potential: 'e^(-(x^2 + y^2)/2)',
    blurb: 'The gradient of the hill e^(−(x² + y²)/2): every arrow points straight uphill, towards the summit at the origin.',
  },
  {
    id: 'pendulum',
    label: 'Pendulum',
    P: 'y',
    Q: '-sin(x)',
    view: [7, 3.2],
    blurb: 'The phase plane of a pendulum, angle x and angular velocity y: closed orbits are swings, wavy ones are full loops over the top.',
  },
];

export interface CompiledField extends Field2 {
  divergence: Fn2;
  curl: Fn2;
  divergenceText: string;
  curlText: string;
  /** the scalar curl as an expression, for tests and symbolic checks */
  curlExpr: Expr;
}

/** Parse P and Q, and differentiate to get div F = P_x + Q_y and curl F = Q_x − P_y. */
export function compileField(P: string, Q: string): CompiledField {
  const p = parse(P, ['x', 'y']);
  const q = parse(Q, ['x', 'y']);
  const divExpr = simplify(add(diff(p, 'x'), diff(q, 'y')));
  const curlExpr = simplify(sub(diff(q, 'x'), diff(p, 'y')));
  return {
    P: compile2(p),
    Q: compile2(q),
    divergence: compile2(divExpr),
    curl: compile2(curlExpr),
    divergenceText: toText(divExpr),
    curlText: toText(curlExpr),
    curlExpr,
  };
}

/** The divergence and curl by central differences, for fields given only as functions. */
export function divergenceAt(F: Field2, x: number, y: number, h = 1e-5): number {
  return (F.P(x + h, y) - F.P(x - h, y) + F.Q(x, y + h) - F.Q(x, y - h)) / (2 * h);
}

export function curlAt(F: Field2, x: number, y: number, h = 1e-5): number {
  return (F.Q(x + h, y) - F.Q(x - h, y) - F.P(x, y + h) + F.P(x, y - h)) / (2 * h);
}

export interface StreamlineOptions {
  /** arc-length step */
  h?: number;
  /** maximum steps in each direction */
  steps?: number;
  /** stay inside [x0, x1] × [y0, y1] */
  box?: [number, number, number, number];
  /** trace backwards as well as forwards */
  both?: boolean;
}

/**
 * The streamline through (x, y), traced by RK4 on the unit field F/|F| so
 * that points are evenly spaced along it. Stops at zeros and singularities
 * of F, on leaving the box, or on closing up into a loop. Returns the points
 * in the direction of flow.
 */
export function streamline(F: Field2, x: number, y: number, { h = 0.02, steps = 1500, box, both = true }: StreamlineOptions = {}): [number, number][] {
  const unit = (px: number, py: number, sign: number): [number, number] | null => {
    const p = F.P(px, py);
    const q = F.Q(px, py);
    const m = Math.hypot(p, q);
    if (!Number.isFinite(m) || m < 1e-10) return null;
    return [(sign * p) / m, (sign * q) / m];
  };
  const trace = (sign: number): [number, number][] => {
    const pts: [number, number][] = [];
    let px = x;
    let py = y;
    for (let i = 0; i < steps; i++) {
      const k1 = unit(px, py, sign);
      if (!k1) break;
      const k2 = unit(px + (h / 2) * k1[0], py + (h / 2) * k1[1], sign);
      if (!k2) break;
      const k3 = unit(px + (h / 2) * k2[0], py + (h / 2) * k2[1], sign);
      if (!k3) break;
      const k4 = unit(px + h * k3[0], py + h * k3[1], sign);
      if (!k4) break;
      const nx = px + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
      const ny = py + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      // a jump much longer than the step means a singularity was crossed
      if (!Number.isFinite(nx) || !Number.isFinite(ny) || Math.hypot(nx - px, ny - py) > 2 * h) break;
      px = nx;
      py = ny;
      if (box && (px < box[0] || px > box[1] || py < box[2] || py > box[3])) break;
      pts.push([px, py]);
      // closed orbit: back near the start after going some way
      if (i > 20 && Math.hypot(px - x, py - y) < h * 0.75) {
        pts.push([x, y]);
        return pts;
      }
    }
    return pts;
  };
  const forward = trace(1);
  const closed = forward.length > 1 && forward[forward.length - 1][0] === x && forward[forward.length - 1][1] === y;
  if (!both || closed) return [[x, y], ...forward];
  const backward = trace(-1).reverse();
  return [...backward, [x, y], ...forward];
}
