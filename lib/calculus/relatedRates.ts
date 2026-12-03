/**
 * Related rates: quantities tied by an equation change at rates tied by its
 * derivative. A ladder whose ends obey x² + y² = L², and water rising in a
 * vessel whose volume and depth obey dV/dt = A(h)·dh/dt.
 */

// ---------------------------------------------------------------- ladder

export interface LadderState {
  x: number;
  y: number;
  /** dy/dt = −(x/y)·dx/dt */
  dydt: number;
  /** d²y/dt² = −v²L²/y³ for constant dx/dt = v */
  d2ydt2: number;
}

/** The top of a ladder of length L whose foot is at distance x and moving at dx/dt = v. */
export function ladderState(L: number, x: number, v: number): LadderState {
  const y = Math.sqrt(Math.max(0, L * L - x * x));
  return { x, y, dydt: y > 0 ? (-x / y) * v : -Infinity, d2ydt2: y > 0 ? (-v * v * L * L) / y ** 3 : -Infinity };
}

/**
 * The envelope of all the ladder positions: the astroid x^(2/3) + y^(2/3) =
 * L^(2/3), here in the first quadrant as (L cos³θ, L sin³θ).
 */
export function astroidPoints(L: number, n = 120): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = (Math.PI / 2) * (i / n);
    out.push([L * Math.cos(t) ** 3, L * Math.sin(t) ** 3]);
  }
  return out;
}

// ---------------------------------------------------------------- vessels

/**
 * Cumulative volume V(h) = ∫₀ʰ π r(s)² ds of a vessel of revolution with
 * radius profile r on [0, H], tabulated at n + 1 equally spaced heights
 * (composite Simpson on each step, so it is exact for cones and spheres).
 */
export function volumeTable(r: (h: number) => number, H: number, n = 1200): Float64Array {
  const V = new Float64Array(n + 1);
  const A = (h: number) => Math.PI * r(h) ** 2;
  const dh = H / n;
  for (let i = 1; i <= n; i++) {
    const a = (i - 1) * dh;
    const b = i * dh;
    V[i] = V[i - 1] + (dh / 6) * (A(a) + 4 * A((a + b) / 2) + A(b));
  }
  return V;
}

/** Invert a volume table: the depth h at which the vessel holds volume `vol` (clamped to [0, H]). */
export function heightForVolume(table: Float64Array, H: number, vol: number): number {
  const n = table.length - 1;
  if (vol <= 0) return 0;
  if (vol >= table[n]) return H;
  let lo = 0;
  let hi = n;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (table[mid] <= vol) lo = mid;
    else hi = mid;
  }
  const t = (vol - table[lo]) / (table[hi] - table[lo]);
  return ((lo + t) / n) * H;
}

/** dh/dt = Q/A(h) for inflow Q into a vessel of radius profile r. */
export function fillRate(r: (h: number) => number, h: number, Q: number): number {
  const A = Math.PI * r(h) ** 2;
  return A > 0 ? Q / A : Infinity;
}
