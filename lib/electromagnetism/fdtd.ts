/**
 * Maxwell's equations in the plane by Yee's scheme (1966), for waves whose electric field points out
 * of the page (TM). Scaled units: a cell is 1 long, light crosses it in time 1, and ε₀ = μ₀ = 1.
 * The edge is Berenger's perfectly matched layer (1994), which needs E split into two parts. The
 * same four numbers per cell, in the same order, live in the texture of the WebGL version.
 */

export const DT = 0.7;
/** Thickness of the absorbing edge in cells. */
export const PML = 14;

export interface Tank {
  nx: number;
  ny: number;
  /** Two parts of Ez at the middle of a cell, Hx half a cell below it (y down), Hy half a cell to its right. */
  ezx: Float32Array;
  ezy: Float32Array;
  hx: Float32Array;
  hy: Float32Array;
  matter: Matter;
  absorb: boolean;
  t: number;
}
export interface Matter {
  /** Relative permittivity, metal (1 = perfect conductor) and loss rate of each cell. */
  eps: Float32Array;
  metal: Uint8Array;
  loss: Float32Array;
}

export function makeMatter(nx: number, ny: number): Matter {
  return { eps: new Float32Array(nx * ny).fill(1), metal: new Uint8Array(nx * ny), loss: new Float32Array(nx * ny) };
}
export function makeTank(nx: number, ny: number, matter = makeMatter(nx, ny), absorb = true): Tank {
  const f = () => new Float32Array(nx * ny);
  return { nx, ny, ezx: f(), ezy: f(), hx: f(), hy: f(), matter, absorb, t: 0 };
}

/** Loss rate of the edge layer at position p along a side of n cells. */
export function edgeRate(p: number, n: number): number {
  const depth = Math.max(PML - 0.5 - p, p - (n - 0.5 - PML), 0) / PML;
  return (4 * 9.2 * depth ** 3) / (2 * PML);
}

/** A source: an amplitude added to E in a small round patch, or along a line with a slope of phase. */
export interface Feed {
  x: number;
  y: number;
  value: number;
}

export function stepTank(s: Tank, feeds: readonly Feed[]): void {
  const { nx, ny, ezx, ezy, hx, hy, matter, absorb } = s;
  const rate = (p: number, n: number) => (absorb ? edgeRate(p, n) : 0);
  const pair = (r: number): [number, number] => {
    const a = Math.exp(-r * DT);
    return [a, r > 1e-9 ? (1 - a) / r : DT];
  };
  const xh = Array.from({ length: nx }, (_, i) => pair(rate(i + 0.5, nx)));
  const yh = Array.from({ length: ny }, (_, j) => pair(rate(j + 0.5, ny)));
  for (let j = 0; j < ny; j++) {
    const [ay, by] = yh[j];
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      const e = ezx[k] + ezy[k];
      const right = i + 1 < nx ? ezx[k + 1] + ezy[k + 1] : 0;
      const below = j + 1 < ny ? ezx[k + nx] + ezy[k + nx] : 0;
      const [ax, bx] = xh[i];
      hx[k] = ay * hx[k] - by * (below - e);
      hy[k] = ax * hy[k] + bx * (right - e);
    }
  }
  const xe = Array.from({ length: nx }, (_, i) => rate(i, nx));
  const ye = Array.from({ length: ny }, (_, j) => rate(j, ny));
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      if (matter.metal[k]) {
        ezx[k] = ezy[k] = 0;
        continue;
      }
      const [ax, bx] = pair(xe[i] + matter.loss[k]);
      const [ay, by] = pair(ye[j] + matter.loss[k]);
      const g = 1 / matter.eps[k];
      ezx[k] = ax * ezx[k] + g * bx * (hy[k] - (i > 0 ? hy[k - 1] : 0));
      ezy[k] = ay * ezy[k] - g * by * (hx[k] - (j > 0 ? hx[k - nx] : 0));
    }
  for (const f of feeds) {
    for (let b = -2; b <= 2; b++)
      for (let a = -2; a <= 2; a++) {
        const i = Math.round(f.x) + a;
        const j = Math.round(f.y) + b;
        if (i < 0 || j < 0 || i >= nx || j >= ny || matter.metal[j * nx + i]) continue;
        const w = f.value * Math.exp(-((i - f.x) ** 2 + (j - f.y) ** 2) / 1.5) * DT;
        ezx[j * nx + i] += w / 2;
        ezy[j * nx + i] += w / 2;
      }
  }
  s.t += DT;
}

/** Energy in the field, ½(εE² + H²). H is half a step behind E, so for a wave going round and round the figure wobbles a little about its true value. */
export function tankEnergy(s: Tank): number {
  let u = 0;
  for (let k = 0; k < s.ezx.length; k++) u += 0.5 * (s.matter.eps[k] * (s.ezx[k] + s.ezy[k]) ** 2 + s.hx[k] ** 2 + s.hy[k] ** 2);
  return u;
}

/** Share of the power a flat surface sends straight back, for light arriving head on. */
export const fresnelNormal = (n1: number, n2: number) => ((n1 - n2) / (n1 + n2)) ** 2;
/** For E out of the page (parallel to the surface), at any angle; 1 beyond the critical angle. */
export function fresnelTM(n1: number, n2: number, angle: number): number {
  const s = (n1 / n2) * Math.sin(angle);
  if (s >= 1) return 1;
  const c1 = Math.cos(angle);
  const c2 = Math.sqrt(1 - s * s);
  return ((n1 * c1 - n2 * c2) / (n1 * c1 + n2 * c2)) ** 2;
}

/* ---- Drawing matter ---- */

export type Stuff = 'metal' | 'glass' | 'soak' | 'air';
export const GLASS_EPS = 2.25;
export function dab(m: Matter, nx: number, ny: number, x: number, y: number, r: number, stuff: Stuff): void {
  for (let j = Math.max(0, Math.floor(y - r)); j <= Math.min(ny - 1, Math.ceil(y + r)); j++)
    for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(nx - 1, Math.ceil(x + r)); i++) {
      if ((i - x) ** 2 + (j - y) ** 2 > r * r) continue;
      put(m, j * nx + i, stuff);
    }
}
export function put(m: Matter, k: number, stuff: Stuff): void {
  m.metal[k] = stuff === 'metal' ? 1 : 0;
  m.eps[k] = stuff === 'glass' ? GLASS_EPS : 1;
  m.loss[k] = stuff === 'soak' ? 0.12 : 0;
}
