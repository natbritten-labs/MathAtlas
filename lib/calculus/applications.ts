import { integrate, type Fn1 } from './numeric';

/**
 * Integrals that add up something other than area: the length of a curve,
 * the area of a surface of revolution, the mass and balance point of a thin
 * plate, and the work done pumping water out of a tank.
 */

/** The length of the polyline through n + 1 equally spaced points of the graph. */
export function polylineLength(f: Fn1, a: number, b: number, n: number): number {
  let s = 0;
  let px = a;
  let py = f(a);
  for (let i = 1; i <= n; i++) {
    const x = a + ((b - a) * i) / n;
    const y = f(x);
    s += Math.hypot(x - px, y - py);
    px = x;
    py = y;
  }
  return s;
}

/** The area swept by the same polyline spun about the x-axis: a stack of cone frusta, 2π·(mean |y|)·(slant). */
export function frustumArea(f: Fn1, a: number, b: number, n: number): number {
  let s = 0;
  let px = a;
  let py = f(a);
  for (let i = 1; i <= n; i++) {
    const x = a + ((b - a) * i) / n;
    const y = f(x);
    s += Math.PI * (Math.abs(py) + Math.abs(y)) * Math.hypot(x - px, y - py);
    px = x;
    py = y;
  }
  return s;
}

/**
 * The arc length ∫√(1 + f′²) dx given the derivative. If the integrand blows
 * up at an end (a vertical tangent), fall back to Richardson-extrapolated
 * polylines, which still converge.
 */
export function arcLengthIntegral(f: Fn1, df: Fn1, a: number, b: number): number {
  const fa = df(a);
  const fb = df(b);
  if (Number.isFinite(fa) && Number.isFinite(fb)) {
    const v = integrate((x) => Math.sqrt(1 + df(x) ** 2), a, b, 1e-10);
    if (Number.isFinite(v)) return v;
  }
  return refinedPolyline((n) => polylineLength(f, a, b, n));
}

/** The surface area 2π∫|f|√(1 + f′²) dx of y = f(x) spun about the x-axis. */
export function surfaceOfRevolution(f: Fn1, df: Fn1, a: number, b: number): number {
  const fa = df(a);
  const fb = df(b);
  if (Number.isFinite(fa) && Number.isFinite(fb)) {
    const v = 2 * Math.PI * integrate((x) => Math.abs(f(x)) * Math.sqrt(1 + df(x) ** 2), a, b, 1e-10);
    if (Number.isFinite(v)) return v;
  }
  return refinedPolyline((n) => frustumArea(f, a, b, n));
}

/** Extrapolate polyline values with n and 4n segments, assuming error ∝ 1/n². */
function refinedPolyline(L: (n: number) => number): number {
  const coarse = L(50_000);
  const fine = L(200_000);
  return fine + (fine - coarse) / 15;
}

/**
 * A thin plate between two curves on [a, b] whose density varies with x.
 * Returns the mass, the moments about the axes and the centre of mass:
 * M = ∫ρ(f − g) dx, M_y = ∫xρ(f − g) dx, M_x = ∫ρ(f² − g²)/2 dx.
 */
export function laminaMoments(
  top: Fn1,
  bottom: Fn1,
  a: number,
  b: number,
  density: Fn1 = () => 1
): { mass: number; My: number; Mx: number; xBar: number; yBar: number; area: number } {
  const h = (x: number) => Math.max(0, top(x) - bottom(x));
  const mass = integrate((x) => density(x) * h(x), a, b, 1e-11);
  const My = integrate((x) => x * density(x) * h(x), a, b, 1e-11);
  const Mx = integrate((x) => (density(x) * (Math.max(top(x), bottom(x)) ** 2 - bottom(x) ** 2)) / 2, a, b, 1e-11);
  const area = integrate(h, a, b, 1e-11);
  return { mass, My, Mx, xBar: My / mass, yBar: Mx / mass, area };
}

/** The moment of inertia of the same plate about an axis through (px, py) perpendicular to it. */
export function laminaInertia(top: Fn1, bottom: Fn1, a: number, b: number, density: Fn1, px: number, py: number): number {
  return integrate(
    (x) => {
      const f = top(x);
      const g = bottom(x);
      if (f <= g) return 0;
      return density(x) * ((x - px) ** 2 * (f - g) + ((f - py) ** 3 - (g - py) ** 3) / 3);
    },
    a,
    b,
    1e-10
  );
}

export const WATER_DENSITY = 1000; // kg/m³
export const GRAVITY = 9.8; // m/s²

export type TankShape = 'cylinder' | 'cone' | 'trough' | 'sphere';

export interface Tank {
  shape: TankShape;
  label: string;
  /** height of the tank in metres; y runs from 0 at the bottom to `height` */
  height: number;
  /** half the width of the side view at height y */
  halfWidth: Fn1;
  /** horizontal cross-section area at height y, in m² */
  area: Fn1;
  /** a description of the dimensions */
  dims: string;
  /** A(y) written out */
  areaFormula: string;
}

export const TANKS: Record<TankShape, Tank> = {
  cylinder: {
    shape: 'cylinder',
    label: 'Cylinder',
    height: 3,
    halfWidth: () => 1.5,
    area: () => Math.PI * 1.5 ** 2,
    dims: 'radius 1.5 m, height 3 m',
    areaFormula: 'A(y) = π·1.5²',
  },
  cone: {
    shape: 'cone',
    label: 'Cone, point down',
    height: 4,
    halfWidth: (y) => Math.max(0, y) / 2,
    area: (y) => Math.PI * (Math.max(0, y) / 2) ** 2,
    dims: 'top radius 2 m, depth 4 m',
    areaFormula: 'A(y) = π(y/2)²',
  },
  trough: {
    shape: 'trough',
    label: 'Trough',
    height: 1.5,
    halfWidth: (y) => Math.max(0, y) * (2 / 3),
    area: (y) => 4 * Math.max(0, y) * (4 / 3),
    dims: 'V-shaped end 2 m wide and 1.5 m deep, 4 m long',
    areaFormula: 'A(y) = 4·(4y/3)',
  },
  sphere: {
    shape: 'sphere',
    label: 'Spherical tank',
    height: 3,
    halfWidth: (y) => Math.sqrt(Math.max(0, 1.5 ** 2 - (y - 1.5) ** 2)),
    area: (y) => Math.PI * Math.max(0, 1.5 ** 2 - (y - 1.5) ** 2),
    dims: 'radius 1.5 m',
    areaFormula: 'A(y) = π(1.5² − (y − 1.5)²)',
  },
};

/** W = ∫₀^depth ρ g A(y) (outlet − y) dy, in joules. */
export function pumpingWork(tank: Tank, depth: number, outlet: number): number {
  return WATER_DENSITY * GRAVITY * integrate((y) => tank.area(y) * (outlet - y), 0, depth, 1e-9);
}

export interface Layer {
  /** midpoint height */
  y: number;
  y0: number;
  y1: number;
  area: number;
  lift: number;
  /** ρ g A(y) Δy · lift, in joules */
  work: number;
}

/** The water cut into n horizontal layers, each lifted from its midpoint to the outlet. */
export function pumpingLayers(tank: Tank, depth: number, outlet: number, n: number): Layer[] {
  const dy = depth / n;
  return Array.from({ length: n }, (_, i) => {
    const y = (i + 0.5) * dy;
    const area = tank.area(y);
    const lift = outlet - y;
    return { y, y0: i * dy, y1: (i + 1) * dy, area, lift, work: WATER_DENSITY * GRAVITY * area * dy * lift };
  });
}

/** Work to stretch a Hooke’s-law spring from rest to x: ∫₀ˣ k s ds = kx²/2. */
export function springWork(k: number, x: number): number {
  return (k * x * x) / 2;
}
