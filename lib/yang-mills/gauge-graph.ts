/**
 * Gauge freedom on small graphs: exchange rates between countries, a charged field on a ring, and
 * the count of what is left when every removable link has been gauged away.
 */
import { hermitianEigenvalues, type Rng } from '@/lib/qft/numerics';

// --- 1. Countries and exchange rates (gauge group: the positive reals) -----------------------------

export interface Trade {
  from: number;
  to: number;
  /** Units of the currency of `to` bought by one unit of the currency of `from`. */
  rate: number;
}

/** Country i issues a new currency worth 1/factor of the old one: every price in it grows by `factor`. */
export function redenominate(trades: readonly Trade[], country: number, factor: number): Trade[] {
  return trades.map((t) => ({
    ...t,
    rate: t.rate * (t.to === country ? factor : 1) * (t.from === country ? 1 / factor : 1),
  }));
}

/** The rate from one country to another, using a trade in either direction; NaN if there is none. */
export function rateBetween(trades: readonly Trade[], from: number, to: number): number {
  for (const t of trades) {
    if (t.from === from && t.to === to) return t.rate;
    if (t.from === to && t.to === from) return 1 / t.rate;
  }
  return NaN;
}

/** What one unit becomes after trading round a closed route and back home. */
export function loopGain(trades: readonly Trade[], route: readonly number[]): number {
  let m = 1;
  for (let i = 0; i < route.length; i++) m *= rateBetween(trades, route[i], route[(i + 1) % route.length]);
  return m;
}

// --- 2. A charged field on a ring (gauge group U(1)) -----------------------------------------------

export interface RingField {
  re: Float64Array;
  im: Float64Array;
  /** link[x] is the phase carrying a value from site x + 1 back to site x. */
  link: Float64Array;
}

export function makeRingField(n: number, flux: number, winding = 1): RingField {
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let x = 0; x < n; x++) {
    const size = 1 + 0.35 * Math.cos((2 * Math.PI * x) / n);
    re[x] = size * Math.cos((2 * Math.PI * winding * x) / n);
    im[x] = size * Math.sin((2 * Math.PI * winding * x) / n);
  }
  return { re, im, link: new Float64Array(n).fill(flux / n) };
}

/** Rotate the phase at every site by alpha[x], and the links to match: U(x) → e^{iα(x)} U(x) e^{−iα(x+1)}. */
export function transformRing(f: RingField, alpha: ArrayLike<number>): RingField {
  const n = f.re.length;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  const link = new Float64Array(n);
  for (let x = 0; x < n; x++) {
    const c = Math.cos(alpha[x]);
    const s = Math.sin(alpha[x]);
    re[x] = c * f.re[x] - s * f.im[x];
    im[x] = s * f.re[x] + c * f.im[x];
    link[x] = f.link[x] + alpha[x] - alpha[(x + 1) % n];
  }
  return { re, im, link };
}

/** Σ |U(x) ψ(x+1) − ψ(x)|², or the same with every U set to 1 when `covariant` is false. */
export function ringEnergy(f: RingField, covariant: boolean): number {
  const n = f.re.length;
  let e = 0;
  for (let x = 0; x < n; x++) {
    const y = (x + 1) % n;
    const c = covariant ? Math.cos(f.link[x]) : 1;
    const s = covariant ? Math.sin(f.link[x]) : 0;
    e += (c * f.re[y] - s * f.im[y] - f.re[x]) ** 2 + (s * f.re[y] + c * f.im[y] - f.im[x]) ** 2;
  }
  return e;
}

/** The phase round the ring, reduced to (−π, π]. */
export function ringFlux(f: RingField): number {
  let total = 0;
  for (const a of f.link) total += a;
  return wrapAngle(total);
}

/** Eigenvalues of the covariant Laplacian, the energy levels of a charge on the ring, by diagonalisation. */
export function ringSpectrum(f: RingField): number[] {
  const n = f.link.length;
  const a = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const b = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let x = 0; x < n; x++) {
    const y = (x + 1) % n;
    a[x][x] += 2;
    a[x][y] -= Math.cos(f.link[x]);
    a[y][x] -= Math.cos(f.link[x]);
    b[x][y] -= Math.sin(f.link[x]);
    b[y][x] += Math.sin(f.link[x]);
  }
  return hermitianEigenvalues(a, b);
}

/** The reduction of an angle to (−π, π]. */
export function wrapAngle(a: number): number {
  const t = a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
  return t <= -Math.PI ? t + 2 * Math.PI : t;
}

// --- 3. Gauging links away on a grid ----------------------------------------------------------------

export interface GridLink {
  a: number;
  b: number;
  angle: number;
}

export interface GaugeGrid {
  cols: number;
  rows: number;
  links: GridLink[];
  /** Links already set to zero, which later moves must keep at zero. */
  fixed: boolean[];
  /** Group label of every site: sites joined by fixed links must turn together. */
  group: number[];
}

export function makeGaugeGrid(cols: number, rows: number, rng: Rng): GaugeGrid {
  const links: GridLink[] = [];
  const at = (c: number, r: number) => r * cols + c;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (c + 1 < cols) links.push({ a: at(c, r), b: at(c + 1, r), angle: wrapAngle(2 * Math.PI * rng.uniform()) });
      if (r + 1 < rows) links.push({ a: at(c, r), b: at(c, r + 1), angle: wrapAngle(2 * Math.PI * rng.uniform()) });
    }
  }
  return { cols, rows, links, fixed: links.map(() => false), group: Array.from({ length: cols * rows }, (_, i) => i) };
}

/**
 * Try to turn link k into zero by a gauge transformation that keeps every fixed link at zero.
 * Possible exactly when its ends are not yet joined by fixed links; otherwise the link's value is
 * the flux through the loop it closes, and no gauge transformation can touch it.
 */
export function fixLink(g: GaugeGrid, k: number): { grid: GaugeGrid; done: boolean } {
  const { a, b, angle } = g.links[k];
  if (g.group[a] === g.group[b]) return { grid: g, done: false };
  const moving = g.group[b];
  const turn = (s: number) => (g.group[s] === moving ? angle : 0);
  const links = g.links.map((l, i) => ({ ...l, angle: i === k ? 0 : wrapAngle(l.angle + turn(l.a) - turn(l.b)) }));
  return {
    grid: {
      ...g,
      links,
      fixed: g.fixed.map((f, i) => f || i === k),
      group: g.group.map((x) => (x === moving ? g.group[a] : x)),
    },
    done: true,
  };
}

/** The flux through each plaquette of the grid, reduced to (−π, π]. */
export function gridFluxes(g: GaugeGrid): number[] {
  const { cols, rows } = g;
  const find = new Map(g.links.map((l) => [`${l.a},${l.b}`, l.angle]));
  const link = (a: number, b: number) => find.get(`${a},${b}`)!;
  const out: number[] = [];
  for (let r = 0; r + 1 < rows; r++) {
    for (let c = 0; c + 1 < cols; c++) {
      const s = r * cols + c;
      out.push(wrapAngle(link(s, s + 1) + link(s + 1, s + 1 + cols) - link(s + cols, s + cols + 1) - link(s, s + cols)));
    }
  }
  return out;
}

/** Independent loops of a connected graph: links − sites + 1. */
export const loopCount = (links: number, sites: number): number => links - sites + 1;
