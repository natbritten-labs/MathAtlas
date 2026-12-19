/**
 * A passive dye carried by a 2D flow on the periodic square [0, 2π)², by the semi-Lagrangian
 * method: the dye at each grid point is read from where that fluid particle was a moment ago,
 * x − u dt, by bilinear interpolation. Unconditionally stable, slightly diffusive, and good enough
 * to make a flow visible.
 */

const TAU = 2 * Math.PI;

/** Bilinear periodic interpolation of an n × n grid at (x, y) in [0, 2π)² (any real values). */
export function samplePeriodic(field: ArrayLike<number>, n: number, x: number, y: number): number {
  const fx = (((x / TAU) * n) % n + n) % n;
  const fy = (((y / TAU) * n) % n + n) % n;
  const i0 = Math.floor(fx);
  const j0 = Math.floor(fy);
  const wx = fx - i0;
  const wy = fy - j0;
  const i1 = (i0 + 1) % n;
  const j1 = (j0 + 1) % n;
  return (
    field[j0 * n + i0] * (1 - wx) * (1 - wy) +
    field[j0 * n + i1] * wx * (1 - wy) +
    field[j1 * n + i0] * (1 - wx) * wy +
    field[j1 * n + i1] * wx * wy
  );
}

/**
 * Advance the dye by dt in the velocity (u, v), all on the same n × n grid. Uses a midpoint
 * back-trace for second-order accuracy in the path. Returns a new array.
 */
export function advectDye(dye: ArrayLike<number>, u: ArrayLike<number>, v: ArrayLike<number>, n: number, dt: number): Float64Array {
  const out = new Float64Array(n * n);
  const h = TAU / n;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i;
      const x = i * h;
      const y = j * h;
      const xm = x - 0.5 * dt * u[k];
      const ym = y - 0.5 * dt * v[k];
      const um = samplePeriodic(u, n, xm, ym);
      const vm = samplePeriodic(v, n, xm, ym);
      out[k] = samplePeriodic(dye, n, x - dt * um, y - dt * vm);
    }
  return out;
}

/** Add a soft blob of dye of the given radius at (x, y), capped at 1. In place. */
export function addDye(dye: Float64Array, n: number, x: number, y: number, radius = 0.3, amount = 1): void {
  const h = TAU / n;
  const r2 = radius * radius;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let dx = i * h - x;
      let dy = j * h - y;
      dx -= TAU * Math.round(dx / TAU);
      dy -= TAU * Math.round(dy / TAU);
      const g = amount * Math.exp(-(dx * dx + dy * dy) / r2);
      if (g > 1e-4) dye[j * n + i] = Math.min(1, dye[j * n + i] + g);
    }
}

/** Dye in horizontal stripes, a good start for watching a flow mix. */
export function stripes(n: number, count = 4): Float64Array {
  const out = new Float64Array(n * n);
  for (let j = 0; j < n; j++) {
    const val = Math.sin((count * j * TAU) / n) > 0 ? 1 : 0;
    for (let i = 0; i < n; i++) out[j * n + i] = val;
  }
  return out;
}
