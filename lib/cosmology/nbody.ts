import { fftInPlace } from '@/lib/fourier/fft';
import { expansion2, type Universe } from '@/lib/relativity/cosmology';
import { growth } from './universe';

/**
 * A particle-mesh simulation of matter in an expanding box, in two or three dimensions.
 *
 * Each step shares every particle's mass among its nearest mesh cells, solves Poisson's equation
 * ∇²φ = (3/2) Ω_m δ/a by a Fourier transform, and moves the particles by leapfrog in the scale
 * factor. Time is in units of 1/H0 and length in units of the box. In two dimensions the particles
 * are parallel rods seen end on; gentle ripples then grow exactly as they do in three.
 */
export interface Box {
  dim: 2 | 3;
  /** Mesh cells along a side (a power of two), and particles along a side. */
  mesh: number;
  side: number;
  u: Universe;
  a: number;
  x: Float32Array;
  p: Float32Array;
  /** Density contrast on the mesh, refreshed at each step. */
  density: Float64Array;
  phi: Float64Array;
}
/** A reproducible stream of normally distributed numbers. */
export function gaussians(seed: number): () => number {
  let s = seed >>> 0 || 1;
  const uniform = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let spare: number | null = null;
  return () => {
    if (spare !== null) {
      const v = spare;
      spare = null;
      return v;
    }
    const r = Math.sqrt(-2 * Math.log(1 - uniform()));
    const q = 2 * Math.PI * uniform();
    spare = r * Math.sin(q);
    return r * Math.cos(q);
  };
}

/** Fourier transform of a cube or square of side n, along each axis in turn. */
export function transformMesh(re: Float64Array, im: Float64Array, n: number, dim: 2 | 3, inverse = false) {
  const lr = new Float64Array(n);
  const li = new Float64Array(n);
  const total = re.length;
  for (let axis = 0, stride = 1; axis < dim; axis++, stride *= n) {
    const block = stride * n;
    for (let base = 0; base < total; base += block) {
      for (let off = 0; off < stride; off++) {
        const s = base + off;
        for (let i = 0; i < n; i++) {
          lr[i] = re[s + i * stride];
          li[i] = im[s + i * stride];
        }
        fftInPlace(lr, li, inverse);
        for (let i = 0; i < n; i++) {
          re[s + i * stride] = lr[i];
          im[s + i * stride] = li[i];
        }
      }
    }
  }
}
const wave = (i: number, n: number) => (i <= n / 2 ? i : i - n);

/**
 * Set up particles whose density has the given variance per unit ln k (k in units of 2π per box side)
 * at a = 1, if it grew gently, starting at scale factor `start` (Zel'dovich's approximation).
 */
export function seedBox(dim: 2 | 3, side: number, mesh: number, u: Universe, variance: (k: number) => number, seed: number, start: number): Box {
  const n = side;
  const total = n ** dim;
  const re = new Float64Array(total);
  const im = new Float64Array(total);
  const g = gaussians(seed);
  for (let i = 0; i < total; i++) re[i] = g();
  transformMesh(re, im, n, dim);
  // White noise of unit variance has the same power, n^dim, in every mode.
  const norm = 1 / Math.sqrt(total);
  const disp: Float64Array[] = [];
  const [D0, D1] = growth(u, [start, 1]);
  for (let axis = 0; axis < dim; axis++) {
    const dr = new Float64Array(total);
    const di = new Float64Array(total);
    for (let i = 0; i < total; i++) {
      const k = [wave(i % n, n), wave(Math.floor(i / n) % n, n), dim === 3 ? wave(Math.floor(i / (n * n)), n) : 0];
      const k2 = k[0] ** 2 + k[1] ** 2 + k[2] ** 2;
      if (k2 === 0 || Math.abs(k[axis]) === n / 2) continue;
      const kk = Math.sqrt(k2);
      // Modes per unit ln k: 2πk² in the plane, 4πk³ in space.
      const modes = dim === 2 ? 2 * Math.PI * k2 : 4 * Math.PI * k2 * kk;
      const amp = Math.sqrt(variance(kk) / modes) * norm * total;
      // ψ_k = i k δ_k / k², lengths in box sides.
      const c = (amp * k[axis]) / (k2 * 2 * Math.PI);
      dr[i] = -c * im[i];
      di[i] = c * re[i];
    }
    transformMesh(dr, di, n, dim, true);
    disp.push(dr);
  }
  const x = new Float32Array(total * dim);
  const p = new Float32Array(total * dim);
  const d0 = D0.d / D1.d;
  const speed = start * start * Math.sqrt(Math.max(1e-12, expansion2(u, start))) * D0.f * d0;
  for (let i = 0; i < total; i++) {
    const q = [i % n, Math.floor(i / n) % n, Math.floor(i / (n * n))];
    for (let axis = 0; axis < dim; axis++) {
      // Starting between mesh points, a small shift changes the density in proportion.
      const at = q[axis] / n + d0 * disp[axis][i];
      x[dim * i + axis] = at - Math.floor(at);
      p[dim * i + axis] = speed * disp[axis][i];
    }
  }
  const cells = mesh ** dim;
  const box: Box = { dim, mesh, side, u, a: start, x, p, density: new Float64Array(cells), phi: new Float64Array(cells) };
  solve(box);
  return box;
}

/** Mass to mesh (cloud in cell), then the potential. */
function solve(b: Box) {
  const { dim, mesh: n, density } = b;
  deposit(b);
  const re = Float64Array.from(density);
  const im = new Float64Array(re.length);
  transformMesh(re, im, n, dim);
  const s2 = new Float64Array(n);
  for (let i = 0; i < n; i++) s2[i] = (2 * n * Math.sin((Math.PI * i) / n)) ** 2;
  const c = (-1.5 * b.u.matter) / b.a;
  for (let i = 0; i < re.length; i++) {
    const k2 = s2[i % n] + s2[Math.floor(i / n) % n] + (dim === 3 ? s2[Math.floor(i / (n * n))] : 0);
    const f = k2 > 0 ? c / k2 : 0;
    re[i] *= f;
    im[i] *= f;
  }
  transformMesh(re, im, n, dim, true);
  b.phi = re;
}
function deposit(b: Box) {
  const { dim, mesh: n, x, density } = b;
  density.fill(0);
  const count = x.length / dim;
  const w = n ** dim / count;
  const m = n - 1;
  for (let i = 0; i < count; i++) {
    const fx = x[dim * i] * n - 0.5 + n;
    const fy = x[dim * i + 1] * n - 0.5 + n;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const u = fx - ix;
    const v = fy - iy;
    const x0 = ix & m;
    const x1 = (ix + 1) & m;
    const y0 = (iy & m) * n;
    const y1 = ((iy + 1) & m) * n;
    if (dim === 2) {
      density[x0 + y0] += w * (1 - u) * (1 - v);
      density[x1 + y0] += w * u * (1 - v);
      density[x0 + y1] += w * (1 - u) * v;
      density[x1 + y1] += w * u * v;
    } else {
      const fz = x[3 * i + 2] * n - 0.5 + n;
      const iz = Math.floor(fz);
      const q = fz - iz;
      for (let c = 0; c < 2; c++) {
        const z = ((iz + c) & m) * n * n;
        const f = w * (c ? q : 1 - q);
        density[x0 + y0 + z] += f * (1 - u) * (1 - v);
        density[x1 + y0 + z] += f * u * (1 - v);
        density[x0 + y1 + z] += f * (1 - u) * v;
        density[x1 + y1 + z] += f * u * v;
      }
    }
  }
  for (let i = 0; i < density.length; i++) density[i] -= 1;
}
/** Add dt × (−∇φ) to every particle's momentum, with the same sharing among cells as the mass, so that no net push arises. */
function kick(b: Box, dt: number) {
  const { dim, mesh: n, x, p, phi } = b;
  const m = n - 1;
  const count = x.length / dim;
  const s = (-dt * n) / 2;
  const strides = [1, n, n * n];
  const force = Array.from({ length: dim }, (_, axis) => {
    const f = new Float32Array(phi.length);
    const st = strides[axis];
    for (let i = 0; i < f.length; i++) {
      const c = Math.floor(i / st) & m;
      f[i] = s * (phi[i + (((c + 1) & m) - c) * st] - phi[i + (((c + m) & m) - c) * st]);
    }
    return f;
  });
  for (let i = 0; i < count; i++) {
    const fx = x[dim * i] * n - 0.5 + n;
    const fy = x[dim * i + 1] * n - 0.5 + n;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const u = fx - ix;
    const v = fy - iy;
    const x0 = ix & m;
    const x1 = (ix + 1) & m;
    const y0 = (iy & m) * n;
    const y1 = ((iy + 1) & m) * n;
    const w00 = (1 - u) * (1 - v);
    const w10 = u * (1 - v);
    const w01 = (1 - u) * v;
    const w11 = u * v;
    if (dim === 2) {
      for (let axis = 0; axis < 2; axis++) {
        const f = force[axis];
        p[2 * i + axis] += w00 * f[x0 + y0] + w10 * f[x1 + y0] + w01 * f[x0 + y1] + w11 * f[x1 + y1];
      }
    } else {
      const fz = x[3 * i + 2] * n - 0.5 + n;
      const iz = Math.floor(fz);
      const q = fz - iz;
      const z0 = (iz & m) * n * n;
      const z1 = ((iz + 1) & m) * n * n;
      for (let axis = 0; axis < 3; axis++) {
        const f = force[axis];
        p[3 * i + axis] +=
          (1 - q) * (w00 * f[x0 + y0 + z0] + w10 * f[x1 + y0 + z0] + w01 * f[x0 + y1 + z0] + w11 * f[x1 + y1 + z0]) +
          q * (w00 * f[x0 + y0 + z1] + w10 * f[x1 + y0 + z1] + w01 * f[x0 + y1 + z1] + w11 * f[x1 + y1 + z1]);
      }
    }
  }
}
/** Time between two scale factors, weighted by a^power, by Simpson's rule. */
function span(u: Universe, a0: number, a1: number, power: number): number {
  const f = (a: number) => a ** (power - 1) / Math.sqrt(Math.max(1e-12, expansion2(u, a)));
  const m = (a0 + a1) / 2;
  return ((a1 - a0) / 6) * (f(a0) + 4 * f(m) + f(a1));
}
/** Move on to scale factor `to`: half a kick, a drift, a new force, half a kick. */
export function stepBox(b: Box, to: number) {
  const mid = Math.sqrt(b.a * to);
  kick(b, span(b.u, b.a, mid, 0));
  const drift = span(b.u, b.a, to, -2);
  const { x, p } = b;
  for (let i = 0; i < x.length; i++) {
    const v = x[i] + drift * p[i];
    x[i] = v - Math.floor(v);
    if (x[i] >= 1) x[i] = 0;
  }
  // φ goes as δ/a: the solver uses the scale factor at the end of the step.
  b.a = to;
  solve(b);
  kick(b, span(b.u, mid, to, 0));
}
/** Mean variance per unit ln k of the density on the mesh, in rings of k (box units). Not corrected for the mesh. */
export function measurePower(b: Box): { k: number; power: number }[] {
  const n = b.mesh;
  const re = Float64Array.from(b.density);
  const im = new Float64Array(re.length);
  transformMesh(re, im, n, b.dim);
  const bins = 24;
  const top = Math.log(n / 2);
  const sum = new Float64Array(bins);
  const num = new Float64Array(bins);
  const kk = new Float64Array(bins);
  for (let i = 1; i < re.length; i++) {
    const kx = wave(i % n, n);
    const ky = wave(Math.floor(i / n) % n, n);
    const kz = b.dim === 3 ? wave(Math.floor(i / (n * n)), n) : 0;
    const k = Math.sqrt(kx * kx + ky * ky + kz * kz);
    const q = Math.floor((Math.log(k) / top) * bins);
    if (q < 0 || q >= bins) continue;
    // Undo the smoothing of the cloud-in-cell assignment.
    const sinc = (v: number) => (v === 0 ? 1 : Math.sin((Math.PI * v) / n) / ((Math.PI * v) / n));
    const w = (sinc(kx) * sinc(ky) * sinc(kz)) ** 2;
    const modes = b.dim === 2 ? 2 * Math.PI * k * k : 4 * Math.PI * k ** 3;
    sum[q] += ((re[i] ** 2 + im[i] ** 2) / re.length ** 2 / (w * w)) * modes;
    kk[q] += k;
    num[q]++;
  }
  const out: { k: number; power: number }[] = [];
  for (let q = 0; q < bins; q++) if (num[q]) out.push({ k: kk[q] / num[q], power: sum[q] / num[q] });
  return out;
}
/**
 * Share of the matter in places more than `over` times the mean density, and share of space nearly
 * empty. A mesh finer than the spacing of the particles is first averaged down to it, or the gaps
 * between them would count as voids.
 */
export function census(b: Pick<Box, 'dim' | 'side' | 'mesh'> & { density: ArrayLike<number> }, over = 5, empty = 0.2): { clumped: number; void: number } {
  const n = b.mesh;
  const q = Math.max(1, Math.round(n / b.side));
  const m = n / q;
  const deep = b.dim === 3 ? q : 1;
  const cells = new Float64Array(m * m * (b.dim === 3 ? m : 1));
  for (let i = 0; i < b.density.length; i++) cells[Math.floor((i % n) / q) + m * (Math.floor((Math.floor(i / n) % n) / q) + (b.dim === 3 ? m * Math.floor(i / (n * n) / q) : 0))] += b.density[i] / (q * q * deep);
  let c = 0;
  let v = 0;
  for (const d of cells) {
    if (1 + d > over) c += 1 + d;
    if (1 + d < empty) v++;
  }
  return { clumped: c / cells.length, void: v / cells.length };
}
