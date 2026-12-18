/**
 * Wilson's lattice gauge theory for the groups Z₂ and SU(2), in any number of
 * dimensions, on a periodic lattice with spacing a = 1.
 *
 * A gauge field lives on the links. The link leaving `site` in the positive
 * direction `mu` has index `site * nd + mu`. A Z₂ link is ±1 (an Int8Array); an
 * SU(2) link is a unit quaternion (a₀, a₁, a₂, a₃) standing for the matrix
 * U = a₀ + i(a₁σ₁ + a₂σ₂ + a₃σ₃), four numbers per link in a flat Float64Array,
 * so that ½ Tr U = a₀ and U† = (a₀, −a₁, −a₂, −a₃).
 *
 * Actions: Z₂  S = −β Σ_p U_p;  SU(2)  S = β Σ_p (1 − ½ Tr U_p)  (Wilson, 1974),
 * with β = 4/g² for SU(2). Configurations are drawn with weight e^(−S).
 *
 * Contents: 1. geometry; 2. Z₂; 3. quaternions and SU(2); 4. error analysis of
 * Wilson loops, Creutz ratios and Polyakov loops; 5. exact results and
 * expansions used as checks; 6. resumable simulations and scans for the demos.
 */

import { jackknife, makeRng, meanAndError, type Rng } from './numerics';

// ---------------------------------------------------------------------------
// 1. Geometry
// ---------------------------------------------------------------------------

export interface GaugeLattice {
  dims: number[];
  nd: number;
  volume: number;
  /** up[site * nd + mu] is the neighbour of `site` one step along +mu. */
  up: Int32Array;
  down: Int32Array;
}

export interface Estimate {
  value: number;
  error: number;
}

export function makeGaugeLattice(dims: number[]): GaugeLattice {
  const nd = dims.length;
  const strides: number[] = [];
  let volume = 1;
  for (const d of dims) {
    strides.push(volume);
    volume *= d;
  }
  const up = new Int32Array(volume * nd);
  const down = new Int32Array(volume * nd);
  for (let site = 0; site < volume; site++) {
    for (let mu = 0; mu < nd; mu++) {
      const c = Math.floor(site / strides[mu]) % dims[mu];
      up[site * nd + mu] = site + (c + 1 === dims[mu] ? -(dims[mu] - 1) : 1) * strides[mu];
      down[site * nd + mu] = site + (c === 0 ? dims[mu] - 1 : -1) * strides[mu];
    }
  }
  return { dims: [...dims], nd, volume, up, down };
}

/** Number of plaquettes on the lattice. */
export function plaquetteCount(lat: GaugeLattice): number {
  return (lat.volume * lat.nd * (lat.nd - 1)) / 2;
}

interface Hops {
  maxLen: number;
  /** tables[mu * (maxLen + 1) + r][site] is the site r steps along +mu. */
  tables: Int32Array[];
}

const HOPS = new WeakMap<GaugeLattice, Hops>();

function hops(lat: GaugeLattice, maxLen: number): Hops {
  const cached = HOPS.get(lat);
  if (cached && cached.maxLen >= maxLen) return cached;
  const tables: Int32Array[] = [];
  for (let mu = 0; mu < lat.nd; mu++) {
    let previous = Int32Array.from({ length: lat.volume }, (_, i) => i);
    tables.push(previous);
    for (let r = 1; r <= maxLen; r++) {
      const next = new Int32Array(lat.volume);
      for (let x = 0; x < lat.volume; x++) next[x] = lat.up[previous[x] * lat.nd + mu];
      tables.push(next);
      previous = next;
    }
  }
  const made = { maxLen, tables };
  HOPS.set(lat, made);
  return made;
}

// ---------------------------------------------------------------------------
// 2. Z₂ gauge theory (Wegner, 1971)
// ---------------------------------------------------------------------------

export function z2Cold(lat: GaugeLattice): Int8Array {
  return new Int8Array(lat.volume * lat.nd).fill(1);
}

export function z2Hot(lat: GaugeLattice, rng: Rng): Int8Array {
  const links = new Int8Array(lat.volume * lat.nd);
  for (let i = 0; i < links.length; i++) links[i] = rng.uniform() < 0.5 ? 1 : -1;
  return links;
}

/** The product of the four links round the plaquette at `site` in the (mu, nu) plane. */
export function z2Plaquette(lat: GaugeLattice, links: Int8Array, site: number, mu: number, nu: number): number {
  const { nd, up } = lat;
  return (
    links[site * nd + mu] * links[up[site * nd + mu] * nd + nu] * links[up[site * nd + nu] * nd + mu] * links[site * nd + nu]
  );
}

/** How many plaquettes have product −1. */
export function z2Frustrated(lat: GaugeLattice, links: Int8Array): number {
  let count = 0;
  for (let site = 0; site < lat.volume; site++) {
    for (let mu = 0; mu < lat.nd; mu++) {
      for (let nu = mu + 1; nu < lat.nd; nu++) if (z2Plaquette(lat, links, site, mu, nu) < 0) count++;
    }
  }
  return count;
}

export function z2AveragePlaquette(lat: GaugeLattice, links: Int8Array): number {
  const n = plaquetteCount(lat);
  return (n - 2 * z2Frustrated(lat, links)) / n;
}

/** S = −β Σ_p U_p. */
export function z2Action(lat: GaugeLattice, links: Int8Array, beta: number): number {
  const n = plaquetteCount(lat);
  return -beta * (n - 2 * z2Frustrated(lat, links));
}

/** The gauge transformation −1 at one site: flip every link that touches it. */
export function z2GaugeTransform(lat: GaugeLattice, links: Int8Array, site: number): void {
  for (let mu = 0; mu < lat.nd; mu++) {
    links[site * lat.nd + mu] = -links[site * lat.nd + mu] as 1 | -1;
    const back = lat.down[site * lat.nd + mu] * lat.nd + mu;
    links[back] = -links[back] as 1 | -1;
  }
}

/** An independent random gauge transformation at every site. */
export function z2RandomGaugeTransform(lat: GaugeLattice, links: Int8Array, rng: Rng): void {
  for (let site = 0; site < lat.volume; site++) if (rng.uniform() < 0.5) z2GaugeTransform(lat, links, site);
}

/** One Metropolis sweep: offer every link a flip, accepted with probability min(1, e^(−ΔS)). */
export function z2Sweep(lat: GaugeLattice, links: Int8Array, beta: number, rng: Rng): void {
  const { nd, up, down, volume } = lat;
  for (let site = 0; site < volume; site++) {
    for (let mu = 0; mu < nd; mu++) {
      const xmu = up[site * nd + mu];
      let staples = 0;
      for (let nu = 0; nu < nd; nu++) {
        if (nu === mu) continue;
        const xnu = up[site * nd + nu];
        const below = down[site * nd + nu];
        staples += links[xmu * nd + nu] * links[xnu * nd + mu] * links[site * nd + nu];
        staples += links[down[xmu * nd + nu] * nd + nu] * links[below * nd + mu] * links[below * nd + nu];
      }
      const dS = 2 * beta * links[site * nd + mu] * staples;
      if (dS <= 0 || rng.uniform() < Math.exp(-dS)) links[site * nd + mu] = -links[site * nd + mu] as 1 | -1;
    }
  }
}

/** The Wilson loop with one corner at `site`: R links along mu, then T along nu, and back. */
export function z2WilsonLoop(
  lat: GaugeLattice,
  links: Int8Array,
  site: number,
  mu: number,
  nu: number,
  R: number,
  T: number,
): number {
  const { nd, up, down } = lat;
  let w = 1;
  let x = site;
  for (let i = 0; i < R; i++) {
    w *= links[x * nd + mu];
    x = up[x * nd + mu];
  }
  for (let i = 0; i < T; i++) {
    w *= links[x * nd + nu];
    x = up[x * nd + nu];
  }
  for (let i = 0; i < R; i++) {
    x = down[x * nd + mu];
    w *= links[x * nd + mu];
  }
  for (let i = 0; i < T; i++) {
    x = down[x * nd + nu];
    w *= links[x * nd + nu];
  }
  return w;
}

/**
 * Every R × T Wilson loop with R, T ≤ maxLen, averaged over all positions,
 * planes and both orientations: out[(R − 1) * maxLen + (T − 1)], symmetric in
 * R and T.
 */
export function z2LoopAverages(
  lat: GaugeLattice,
  links: Int8Array,
  maxLen: number,
  out: Float64Array = new Float64Array(maxLen * maxLen),
): Float64Array {
  const { nd, volume } = lat;
  const { tables, maxLen: tableLen } = hops(lat, maxLen);
  const hop = (mu: number, r: number) => tables[mu * (tableLen + 1) + r];
  const lines: Int8Array[] = [];
  for (let mu = 0; mu < nd; mu++) {
    for (let len = 1; len <= maxLen; len++) {
      const line = new Int8Array(volume);
      const shorter = len > 1 ? lines[mu * maxLen + len - 2] : null;
      const end = hop(mu, len - 1);
      for (let x = 0; x < volume; x++) line[x] = (shorter ? shorter[x] : 1) * links[end[x] * nd + mu];
      lines.push(line);
    }
  }
  const acc = new Float64Array(maxLen * maxLen);
  for (let mu = 0; mu < nd; mu++) {
    for (let nu = mu + 1; nu < nd; nu++) {
      for (let r = 1; r <= maxLen; r++) {
        const lr = lines[mu * maxLen + r - 1];
        const shiftR = hop(mu, r);
        for (let t = 1; t <= maxLen; t++) {
          const lt = lines[nu * maxLen + t - 1];
          const shiftT = hop(nu, t);
          let sum = 0;
          for (let x = 0; x < volume; x++) sum += lr[x] * lt[shiftR[x]] * lr[shiftT[x]] * lt[x];
          acc[(r - 1) * maxLen + (t - 1)] += sum;
        }
      }
    }
  }
  const norm = 1 / (plaquetteCount(lat) * 2);
  for (let r = 0; r < maxLen; r++) {
    for (let t = 0; t < maxLen; t++) out[r * maxLen + t] = (acc[r * maxLen + t] + acc[t * maxLen + r]) * norm;
  }
  return out;
}

/** The product of the links along the closed line through `site` in direction `dir`. */
export function z2PolyakovLoop(lat: GaugeLattice, links: Int8Array, site: number, dir: number): number {
  let w = 1;
  let x = site;
  for (let i = 0; i < lat.dims[dir]; i++) {
    w *= links[x * lat.nd + dir];
    x = lat.up[x * lat.nd + dir];
  }
  return w;
}

// ---------------------------------------------------------------------------
// 3. Quaternions and SU(2)
// ---------------------------------------------------------------------------

/** out[oi..] = a[ai..] · b[bi..] as SU(2) matrices. `out` may alias an input. */
export function quatMul(
  a: ArrayLike<number>,
  ai: number,
  b: ArrayLike<number>,
  bi: number,
  out: Float64Array | number[],
  oi: number,
): void {
  const a0 = a[ai];
  const a1 = a[ai + 1];
  const a2 = a[ai + 2];
  const a3 = a[ai + 3];
  const b0 = b[bi];
  const b1 = b[bi + 1];
  const b2 = b[bi + 2];
  const b3 = b[bi + 3];
  out[oi] = a0 * b0 - a1 * b1 - a2 * b2 - a3 * b3;
  out[oi + 1] = a0 * b1 + b0 * a1 - (a2 * b3 - a3 * b2);
  out[oi + 2] = a0 * b2 + b0 * a2 - (a3 * b1 - a1 * b3);
  out[oi + 3] = a0 * b3 + b0 * a3 - (a1 * b2 - a2 * b1);
}

/** Rescale a quaternion to unit length, which undoes accumulated rounding. */
export function quatNormalise(q: Float64Array | number[], i = 0): void {
  const n = Math.sqrt(q[i] * q[i] + q[i + 1] * q[i + 1] + q[i + 2] * q[i + 2] + q[i + 3] * q[i + 3]);
  q[i] /= n;
  q[i + 1] /= n;
  q[i + 2] /= n;
  q[i + 3] /= n;
}

/** A group element drawn from the Haar measure: a uniform point on the 3-sphere. */
export function randomSu2(rng: Rng, out: Float64Array | number[], i = 0): void {
  out[i] = rng.gaussian();
  out[i + 1] = rng.gaussian();
  out[i + 2] = rng.gaussian();
  out[i + 3] = rng.gaussian();
  quatNormalise(out, i);
}

export function su2Cold(lat: GaugeLattice): Float64Array {
  const links = new Float64Array(4 * lat.volume * lat.nd);
  for (let i = 0; i < links.length; i += 4) links[i] = 1;
  return links;
}

export function su2Hot(lat: GaugeLattice, rng: Rng): Float64Array {
  const links = new Float64Array(4 * lat.volume * lat.nd);
  for (let i = 0; i < links.length; i += 4) randomSu2(rng, links, i);
  return links;
}

const STAPLE = new Float64Array(4);

/**
 * The sum A of the 2(d − 1) staples of the link (site, mu), so that the part
 * of the action containing that link U is −(β/2) Tr(U A). Written to STAPLE.
 */
function stapleSum(lat: GaugeLattice, u: Float64Array, site: number, mu: number): void {
  const { nd, up, down } = lat;
  const xmu = up[site * nd + mu];
  let s0 = 0;
  let s1 = 0;
  let s2 = 0;
  let s3 = 0;
  for (let nu = 0; nu < nd; nu++) {
    if (nu === mu) continue;
    // Forward staple U_ν(x+μ) U_μ†(x+ν) U_ν†(x) = P Q† with Q = U_ν(x) U_μ(x+ν).
    let a = 4 * (site * nd + nu);
    let b = 4 * (up[site * nd + nu] * nd + mu);
    let a0 = u[a];
    let a1 = u[a + 1];
    let a2 = u[a + 2];
    let a3 = u[a + 3];
    let b0 = u[b];
    let b1 = u[b + 1];
    let b2 = u[b + 2];
    let b3 = u[b + 3];
    let q0 = a0 * b0 - a1 * b1 - a2 * b2 - a3 * b3;
    let q1 = a0 * b1 + b0 * a1 - (a2 * b3 - a3 * b2);
    let q2 = a0 * b2 + b0 * a2 - (a3 * b1 - a1 * b3);
    let q3 = a0 * b3 + b0 * a3 - (a1 * b2 - a2 * b1);
    let p = 4 * (xmu * nd + nu);
    let p0 = u[p];
    let p1 = u[p + 1];
    let p2 = u[p + 2];
    let p3 = u[p + 3];
    // P Q†
    s0 += p0 * q0 + p1 * q1 + p2 * q2 + p3 * q3;
    s1 += -p0 * q1 + q0 * p1 + (p2 * q3 - p3 * q2);
    s2 += -p0 * q2 + q0 * p2 + (p3 * q1 - p1 * q3);
    s3 += -p0 * q3 + q0 * p3 + (p1 * q2 - p2 * q1);
    // Backward staple U_ν†(x+μ−ν) U_μ†(x−ν) U_ν(x−ν) = Q† R with Q = U_μ(x−ν) U_ν(x+μ−ν).
    const below = down[site * nd + nu];
    a = 4 * (below * nd + mu);
    b = 4 * (down[xmu * nd + nu] * nd + nu);
    a0 = u[a];
    a1 = u[a + 1];
    a2 = u[a + 2];
    a3 = u[a + 3];
    b0 = u[b];
    b1 = u[b + 1];
    b2 = u[b + 2];
    b3 = u[b + 3];
    q0 = a0 * b0 - a1 * b1 - a2 * b2 - a3 * b3;
    q1 = a0 * b1 + b0 * a1 - (a2 * b3 - a3 * b2);
    q2 = a0 * b2 + b0 * a2 - (a3 * b1 - a1 * b3);
    q3 = a0 * b3 + b0 * a3 - (a1 * b2 - a2 * b1);
    p = 4 * (below * nd + nu);
    p0 = u[p];
    p1 = u[p + 1];
    p2 = u[p + 2];
    p3 = u[p + 3];
    // Q† R, with R held in p.
    s0 += q0 * p0 + q1 * p1 + q2 * p2 + q3 * p3;
    s1 += q0 * p1 - p0 * q1 + (q2 * p3 - q3 * p2);
    s2 += q0 * p2 - p0 * q2 + (q3 * p1 - q1 * p3);
    s3 += q0 * p3 - p0 * q3 + (q1 * p2 - q2 * p1);
  }
  STAPLE[0] = s0;
  STAPLE[1] = s1;
  STAPLE[2] = s2;
  STAPLE[3] = s3;
}

/** The staple sum of a link, copied to `out`, for lessons that cool or smear configurations. */
export function su2Staple(lat: GaugeLattice, links: Float64Array, site: number, mu: number, out: Float64Array): void {
  stapleSum(lat, links, site, mu);
  out.set(STAPLE);
}

/**
 * Draw a₀ ∈ [−1, 1] with density ∝ √(1 − a₀²) e^(α a₀): the distribution of
 * ½ Tr of an SU(2) element in a fixed background. Creutz's method (1980) for
 * small α, Kennedy and Pendleton's (1985) for large α, where Creutz's rejects
 * almost everything. Both are exact.
 */
export function sampleHeatBathTrace(alpha: number, rng: Rng): number {
  if (alpha < 1e-9) {
    // Flat background: density ∝ √(1 − a₀²).
    for (;;) {
      const a0 = 2 * rng.uniform() - 1;
      if (rng.uniform() ** 2 <= 1 - a0 * a0) return a0;
    }
  }
  if (alpha < 2) {
    const floor = Math.exp(-2 * alpha);
    for (;;) {
      const a0 = 1 + Math.log(floor + (1 - floor) * rng.uniform()) / alpha;
      if (rng.uniform() ** 2 <= 1 - a0 * a0) return a0;
    }
  }
  for (;;) {
    const r1 = 1 - rng.uniform();
    const c = Math.cos(2 * Math.PI * rng.uniform());
    const r3 = 1 - rng.uniform();
    const d = -(Math.log(r1) + c * c * Math.log(r3)) / alpha;
    if (rng.uniform() ** 2 <= 1 - d / 2) return 1 - d;
  }
}

export type Su2UpdateKind = 'heatbath' | 'overrelax' | 'metropolis';

/**
 * Update every link leaving the sites `from` … `to − 1`.
 *  - 'heatbath': replace the link by a fresh draw from its exact conditional
 *    distribution given its neighbours.
 *  - 'overrelax': reflect the link to the other element with the same action,
 *    U → V†U†V† where V is the normalised staple sum. Changes nothing
 *    statistical on its own, but moves through configurations quickly.
 *  - 'metropolis': multiply by a random element near the identity and accept
 *    with probability min(1, e^(−ΔS)). Slower; kept as an independent check.
 */
export function su2Update(
  lat: GaugeLattice,
  links: Float64Array,
  beta: number,
  rng: Rng,
  kind: Su2UpdateKind = 'heatbath',
  from = 0,
  to = lat.volume,
): void {
  const { nd } = lat;
  for (let site = from; site < to; site++) {
    for (let mu = 0; mu < nd; mu++) {
      const i = 4 * (site * nd + mu);
      stapleSum(lat, links, site, mu);
      const A0 = STAPLE[0];
      const A1 = STAPLE[1];
      const A2 = STAPLE[2];
      const A3 = STAPLE[3];
      if (kind === 'metropolis') {
        const e = 0.5;
        let r0 = 1;
        let r1 = e * rng.gaussian();
        let r2 = e * rng.gaussian();
        let r3 = e * rng.gaussian();
        const n = 1 / Math.sqrt(r0 * r0 + r1 * r1 + r2 * r2 + r3 * r3);
        r0 *= n;
        r1 *= n;
        r2 *= n;
        r3 *= n;
        const u0 = links[i];
        const u1 = links[i + 1];
        const u2 = links[i + 2];
        const u3 = links[i + 3];
        const n0 = r0 * u0 - r1 * u1 - r2 * u2 - r3 * u3;
        const n1 = r0 * u1 + u0 * r1 - (r2 * u3 - r3 * u2);
        const n2 = r0 * u2 + u0 * r2 - (r3 * u1 - r1 * u3);
        const n3 = r0 * u3 + u0 * r3 - (r1 * u2 - r2 * u1);
        // ½ Tr(U A) is the scalar part of the quaternion product.
        const before = u0 * A0 - u1 * A1 - u2 * A2 - u3 * A3;
        const after = n0 * A0 - n1 * A1 - n2 * A2 - n3 * A3;
        const dS = -beta * (after - before);
        if (dS <= 0 || rng.uniform() < Math.exp(-dS)) {
          links[i] = n0;
          links[i + 1] = n1;
          links[i + 2] = n2;
          links[i + 3] = n3;
        }
        continue;
      }
      const k = Math.sqrt(A0 * A0 + A1 * A1 + A2 * A2 + A3 * A3);
      if (k < 1e-12) {
        if (kind === 'heatbath') randomSu2(rng, links, i);
        continue;
      }
      const v0 = A0 / k;
      const v1 = A1 / k;
      const v2 = A2 / k;
      const v3 = A3 / k;
      if (kind === 'heatbath') {
        // U = X V† with ½ Tr X drawn from √(1 − a₀²) e^(βk a₀) and a random axis.
        const x0 = sampleHeatBathTrace(beta * k, rng);
        const r = Math.sqrt(Math.max(0, 1 - x0 * x0));
        const cosTheta = 2 * rng.uniform() - 1;
        const sinTheta = Math.sqrt(Math.max(0, 1 - cosTheta * cosTheta));
        const phi = 2 * Math.PI * rng.uniform();
        const x1 = r * sinTheta * Math.cos(phi);
        const x2 = r * sinTheta * Math.sin(phi);
        const x3 = r * cosTheta;
        links[i] = x0 * v0 + x1 * v1 + x2 * v2 + x3 * v3;
        links[i + 1] = -x0 * v1 + v0 * x1 + (x2 * v3 - x3 * v2);
        links[i + 2] = -x0 * v2 + v0 * x2 + (x3 * v1 - x1 * v3);
        links[i + 3] = -x0 * v3 + v0 * x3 + (x1 * v2 - x2 * v1);
      } else {
        // U′ = (U V V)†.
        const u0 = links[i];
        const u1 = links[i + 1];
        const u2 = links[i + 2];
        const u3 = links[i + 3];
        const w0 = u0 * v0 - u1 * v1 - u2 * v2 - u3 * v3;
        const w1 = u0 * v1 + v0 * u1 - (u2 * v3 - u3 * v2);
        const w2 = u0 * v2 + v0 * u2 - (u3 * v1 - u1 * v3);
        const w3 = u0 * v3 + v0 * u3 - (u1 * v2 - u2 * v1);
        links[i] = w0 * v0 - w1 * v1 - w2 * v2 - w3 * v3;
        links[i + 1] = -(w0 * v1 + v0 * w1 - (w2 * v3 - w3 * v2));
        links[i + 2] = -(w0 * v2 + v0 * w2 - (w3 * v1 - w1 * v3));
        links[i + 3] = -(w0 * v3 + v0 * w3 - (w1 * v2 - w2 * v1));
      }
    }
  }
}

/** ½ Tr of the plaquette at `site` in the (mu, nu) plane. */
export function su2Plaquette(lat: GaugeLattice, links: Float64Array, site: number, mu: number, nu: number): number {
  return su2WilsonLoop(lat, links, site, mu, nu, 1, 1);
}

/** The average of ½ Tr U_p over every plaquette. */
export function su2AveragePlaquette(lat: GaugeLattice, links: Float64Array): number {
  return su2LoopAverages(lat, links, 1)[0];
}

/** Wilson's action S = β Σ_p (1 − ½ Tr U_p). */
export function su2Action(lat: GaugeLattice, links: Float64Array, beta: number): number {
  return beta * plaquetteCount(lat) * (1 - su2AveragePlaquette(lat, links));
}

/** Apply an independent random gauge transformation: U_μ(x) → g(x) U_μ(x) g†(x + μ). */
export function su2RandomGaugeTransform(lat: GaugeLattice, links: Float64Array, rng: Rng): void {
  const { nd, volume, up } = lat;
  const g = new Float64Array(4 * volume);
  for (let x = 0; x < volume; x++) randomSu2(rng, g, 4 * x);
  const dagger = [0, 0, 0, 0];
  for (let x = 0; x < volume; x++) {
    for (let mu = 0; mu < nd; mu++) {
      const i = 4 * (x * nd + mu);
      const y = 4 * up[x * nd + mu];
      dagger[0] = g[y];
      dagger[1] = -g[y + 1];
      dagger[2] = -g[y + 2];
      dagger[3] = -g[y + 3];
      quatMul(g, 4 * x, links, i, links, i);
      quatMul(links, i, dagger, 0, links, i);
    }
  }
}

/** ½ Tr of the R × T Wilson loop with a corner at `site`, multiplied out link by link. */
export function su2WilsonLoop(
  lat: GaugeLattice,
  links: Float64Array,
  site: number,
  mu: number,
  nu: number,
  R: number,
  T: number,
): number {
  const { nd, up, down } = lat;
  const w = [1, 0, 0, 0];
  const dagger = [0, 0, 0, 0];
  let x = site;
  for (let i = 0; i < R; i++) {
    quatMul(w, 0, links, 4 * (x * nd + mu), w, 0);
    x = up[x * nd + mu];
  }
  for (let i = 0; i < T; i++) {
    quatMul(w, 0, links, 4 * (x * nd + nu), w, 0);
    x = up[x * nd + nu];
  }
  const back = (dir: number) => {
    x = down[x * nd + dir];
    const j = 4 * (x * nd + dir);
    dagger[0] = links[j];
    dagger[1] = -links[j + 1];
    dagger[2] = -links[j + 2];
    dagger[3] = -links[j + 3];
    quatMul(w, 0, dagger, 0, w, 0);
  };
  for (let i = 0; i < R; i++) back(mu);
  for (let i = 0; i < T; i++) back(nu);
  return w[0];
}

const LINES = new WeakMap<GaugeLattice, { maxLen: number; lines: Float64Array[] }>();

/**
 * ⟨½ Tr W(R, T)⟩ on one configuration for every R, T ≤ maxLen, averaged over
 * all positions, planes and both orientations: out[(R − 1) * maxLen + (T − 1)],
 * symmetric in R and T. Straight lines of links are multiplied up once and
 * shared between loops, so a loop costs two products instead of 2(R + T).
 */
export function su2LoopAverages(
  lat: GaugeLattice,
  links: Float64Array,
  maxLen: number,
  out: Float64Array = new Float64Array(maxLen * maxLen),
): Float64Array {
  const { nd, volume } = lat;
  const { tables, maxLen: tableLen } = hops(lat, maxLen);
  const hop = (mu: number, r: number) => tables[mu * (tableLen + 1) + r];
  let scratch = LINES.get(lat);
  if (!scratch || scratch.maxLen < maxLen) {
    scratch = { maxLen, lines: Array.from({ length: nd * maxLen }, () => new Float64Array(4 * volume)) };
    LINES.set(lat, scratch);
  }
  // lineOf(mu, len) is the product of `len` links from each site along +mu.
  const stride = scratch.maxLen;
  const { lines } = scratch;
  for (let mu = 0; mu < nd; mu++) {
    const first = lines[mu * stride];
    for (let x = 0; x < volume; x++) {
      const j = 4 * (x * nd + mu);
      first[4 * x] = links[j];
      first[4 * x + 1] = links[j + 1];
      first[4 * x + 2] = links[j + 2];
      first[4 * x + 3] = links[j + 3];
    }
    for (let len = 2; len <= maxLen; len++) {
      const shorter = lines[mu * stride + len - 2];
      const line = lines[mu * stride + len - 1];
      const end = hop(mu, len - 1);
      for (let x = 0; x < volume; x++) quatMul(shorter, 4 * x, links, 4 * (end[x] * nd + mu), line, 4 * x);
    }
  }
  const acc = new Float64Array(maxLen * maxLen);
  for (let mu = 0; mu < nd; mu++) {
    for (let nu = mu + 1; nu < nd; nu++) {
      for (let r = 1; r <= maxLen; r++) {
        const lr = lines[mu * stride + r - 1];
        const shiftR = hop(mu, r);
        for (let t = 1; t <= maxLen; t++) {
          const lt = lines[nu * stride + t - 1];
          const shiftT = hop(nu, t);
          let sum = 0;
          for (let x = 0; x < volume; x++) {
            // Two routes from x to the opposite corner: along μ then ν, and along ν then μ.
            let a = 4 * x;
            let b = 4 * shiftR[x];
            let a0 = lr[a];
            let a1 = lr[a + 1];
            let a2 = lr[a + 2];
            let a3 = lr[a + 3];
            let b0 = lt[b];
            let b1 = lt[b + 1];
            let b2 = lt[b + 2];
            let b3 = lt[b + 3];
            const p0 = a0 * b0 - a1 * b1 - a2 * b2 - a3 * b3;
            const p1 = a0 * b1 + b0 * a1 - (a2 * b3 - a3 * b2);
            const p2 = a0 * b2 + b0 * a2 - (a3 * b1 - a1 * b3);
            const p3 = a0 * b3 + b0 * a3 - (a1 * b2 - a2 * b1);
            a = 4 * x;
            b = 4 * shiftT[x];
            a0 = lt[a];
            a1 = lt[a + 1];
            a2 = lt[a + 2];
            a3 = lt[a + 3];
            b0 = lr[b];
            b1 = lr[b + 1];
            b2 = lr[b + 2];
            b3 = lr[b + 3];
            // ½ Tr(P Q†) is the dot product of the two quaternions.
            sum +=
              p0 * (a0 * b0 - a1 * b1 - a2 * b2 - a3 * b3) +
              p1 * (a0 * b1 + b0 * a1 - (a2 * b3 - a3 * b2)) +
              p2 * (a0 * b2 + b0 * a2 - (a3 * b1 - a1 * b3)) +
              p3 * (a0 * b3 + b0 * a3 - (a1 * b2 - a2 * b1));
          }
          acc[(r - 1) * maxLen + (t - 1)] += sum;
        }
      }
    }
  }
  const norm = 1 / (plaquetteCount(lat) * 2);
  for (let r = 0; r < maxLen; r++) {
    for (let t = 0; t < maxLen; t++) out[r * maxLen + t] = (acc[r * maxLen + t] + acc[t * maxLen + r]) * norm;
  }
  return out;
}

/**
 * The Polyakov loop ½ Tr Π_t U_t(x, t) at every spatial site, taking the
 * last dimension as (Euclidean) time. Returns its average over space; the
 * local values go into `out` (length volume / N_t).
 */
export function su2PolyakovLoops(lat: GaugeLattice, links: Float64Array, out?: Float64Array): number {
  const { nd, volume, dims } = lat;
  const nt = dims[nd - 1];
  const spatial = volume / nt;
  const w = [1, 0, 0, 0];
  let total = 0;
  for (let s = 0; s < spatial; s++) {
    w[0] = 1;
    w[1] = 0;
    w[2] = 0;
    w[3] = 0;
    for (let t = 0; t < nt; t++) quatMul(w, 0, links, 4 * ((s + t * spatial) * nd + nd - 1), w, 0);
    if (out) out[s] = w[0];
    total += w[0];
  }
  return total / spatial;
}

// ---------------------------------------------------------------------------
// 4. Time series of loops, and what is extracted from them
// ---------------------------------------------------------------------------

/** Lattice-averaged Wilson loops recorded configuration by configuration. */
export interface LoopSeries {
  maxLen: number;
  cap: number;
  count: number;
  /** data[(R − 1) * maxLen + (T − 1)] is the series of W(R, T). */
  data: Float64Array[];
}

export function makeLoopSeries(maxLen: number, cap: number): LoopSeries {
  return { maxLen, cap, count: 0, data: Array.from({ length: maxLen * maxLen }, () => new Float64Array(cap)) };
}

/** Append one configuration's loop averages (as returned by z2LoopAverages or su2LoopAverages). */
export function recordLoops(series: LoopSeries, values: ArrayLike<number>): void {
  if (series.count >= series.cap) return;
  for (let k = 0; k < series.data.length; k++) series.data[k][series.count] = values[k];
  series.count++;
}

function binsFor(count: number): number {
  return Math.max(2, Math.min(20, Math.floor(count / 2)));
}

function loopData(series: LoopSeries, R: number, T: number): Float64Array {
  return series.data[(R - 1) * series.maxLen + (T - 1)].subarray(0, series.count);
}

function guarded(series: Float64Array[], f: (means: number[]) => number): Estimate {
  if (!series.length || series[0].length < 4) return { value: NaN, error: NaN };
  const { value, error } = jackknife(series, f, binsFor(series[0].length));
  return Number.isFinite(value) ? { value, error } : { value: NaN, error: NaN };
}

/** ⟨W(R, T)⟩ with its binned standard error. */
export function loopEstimate(series: LoopSeries, R: number, T: number): Estimate {
  if (series.count < 4) return { value: NaN, error: NaN };
  const { mean, error } = meanAndError(loopData(series, R, T), binsFor(series.count));
  return { value: mean, error };
}

/** −ln⟨W(R, T)⟩ with a jackknife error; NaN when the average is not positive. */
export function logLoopEstimate(series: LoopSeries, R: number, T: number): Estimate {
  return guarded([loopData(series, R, T)], ([w]) => -Math.log(w));
}

/**
 * The static potential from the decay of loops in the time direction:
 * V(R) ≈ −ln[W(R, T + 1) / W(R, T)], exact as T → ∞.
 */
export function potentialEstimate(series: LoopSeries, R: number, T: number): Estimate {
  return guarded([loopData(series, R, T + 1), loopData(series, R, T)], ([a, b]) => -Math.log(a / b));
}

/**
 * Creutz's ratio χ(R, T) = −ln[W(R, T) W(R − 1, T − 1) / (W(R, T − 1) W(R − 1, T))]
 * given a function returning the loop averages; W with a zero side is 1. If
 * W = exp(−σRT − μ(R + T) − c) the perimeter and constant terms cancel and
 * χ = σ exactly.
 */
export function creutzRatio(W: (R: number, T: number) => number, R: number, T: number): number {
  const w = (r: number, t: number) => (r === 0 || t === 0 ? 1 : W(r, t));
  return -Math.log((w(R, T) * w(R - 1, T - 1)) / (w(R, T - 1) * w(R - 1, T)));
}

/** χ(R, T) from a loop series, with a jackknife error. */
export function creutzEstimate(series: LoopSeries, R: number, T: number): Estimate {
  const wanted: [number, number][] = [
    [R, T],
    [R - 1, T - 1],
    [R, T - 1],
    [R - 1, T],
  ];
  const used = wanted.filter(([r, t]) => r > 0 && t > 0);
  return guarded(
    used.map(([r, t]) => loopData(series, r, t)),
    (means) =>
      creutzRatio(
        (r, t) => means[used.findIndex(([a, b]) => a === r && b === t)],
        R,
        T,
      ),
  );
}

/** True when a loop average stands clear of its noise (more than `sigmas` standard errors from zero). */
export function hasSignal(estimate: Estimate, sigmas = 3): boolean {
  return Number.isFinite(estimate.value) && estimate.error > 0 && estimate.value > sigmas * estimate.error;
}

export interface PolyakovSummary {
  /** ⟨|P|⟩, the size of the spatially averaged Polyakov loop. */
  absP: Estimate;
  /** χ = V_s (⟨P²⟩ − ⟨|P|⟩²), which peaks at the transition. */
  susceptibility: Estimate;
}

export function polyakovSummary(series: ArrayLike<number>, spatialVolume: number): PolyakovSummary {
  const n = series.length;
  const abs = new Float64Array(n);
  const sq = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    abs[i] = Math.abs(series[i]);
    sq[i] = series[i] * series[i];
  }
  if (n < 4) {
    const nan = { value: NaN, error: NaN };
    return { absP: nan, susceptibility: nan };
  }
  const bins = binsFor(n);
  const a = meanAndError(abs, bins);
  return {
    absP: { value: a.mean, error: a.error },
    susceptibility: jackknife([sq, abs], ([s, m]) => spatialVolume * (s - m * m), bins),
  };
}

// ---------------------------------------------------------------------------
// 5. Exact results and expansions
// ---------------------------------------------------------------------------

/** The modified Bessel function I_n(x) for integer n ≥ 0, by its power series. */
export function besselI(n: number, x: number): number {
  const h = x / 2;
  let term = 1;
  for (let k = 1; k <= n; k++) term *= h / k;
  let sum = term;
  for (let k = 1; k < 500; k++) {
    term *= (h * h) / (k * (k + n));
    sum += term;
    if (term < 1e-17 * sum) break;
  }
  return sum;
}

/**
 * ⟨W⟩ for a loop enclosing `area` plaquettes in two-dimensional Z₂ gauge
 * theory. On an infinite lattice the plaquettes are independent and
 * ⟨W⟩ = (tanh β)^area. On a periodic lattice of N plaquettes their product is
 * constrained to be +1, which gives (t^A + t^(N − A)) / (1 + t^N), t = tanh β.
 */
export function z2Loop2D(beta: number, area: number, plaquettes = Infinity): number {
  const t = Math.tanh(beta);
  if (!Number.isFinite(plaquettes)) return t ** area;
  return (t ** area + t ** (plaquettes - area)) / (1 + t ** plaquettes);
}

/**
 * Strong-coupling (small β) expansion of the Z₂ plaquette in d dimensions:
 * t + 2(d − 2) t⁵ (1 − t²) + O(t⁹), t = tanh β. The partition function is a sum
 * over closed surfaces weighted t^area; the first is the cube, six plaquettes,
 * and each plaquette lies on 2(d − 2) cubes.
 */
export function z2StrongCouplingPlaquette(beta: number, nd: number): number {
  const t = Math.tanh(beta);
  return t + 2 * (nd - 2) * t ** 5 * (1 - t * t);
}

/**
 * Weak-coupling (large β) expansion of the Z₂ plaquette: the cheapest
 * excitation flips one link, frustrating 2(d − 1) plaquettes at a cost
 * e^(−4(d − 1)β), and each plaquette has four links: 1 − 8 e^(−4(d − 1)β).
 */
export function z2WeakCouplingPlaquette(beta: number, nd: number): number {
  return 1 - 8 * Math.exp(-4 * (nd - 1) * beta);
}

/**
 * The transition of three-dimensional Z₂ gauge theory. The model is dual to
 * the three-dimensional Ising model (Wegner, 1971) with e^(−2β) = tanh K, and
 * the Ising critical coupling is K_c = 0.2216546 from simulations, so
 * β_c = −½ ln tanh K_c ≈ 0.7614.
 */
export const Z2_3D_CRITICAL_BETA = -0.5 * Math.log(Math.tanh(0.2216546));

/**
 * Two-dimensional SU(2) gauge theory is exactly solvable: plaquettes are
 * independent, each with weight e^(β a₀) on the 3-sphere, so
 * ⟨½ Tr U_p⟩ = I₂(β) / I₁(β), and ⟨½ Tr W⟩ for a loop of area A is that
 * number to the power A (infinite lattice).
 */
export function su2Plaquette2D(beta: number): number {
  return besselI(2, beta) / besselI(1, beta);
}

/**
 * Leading strong-coupling string tension of SU(2) in any dimension: tiling
 * the loop with plaquettes gives W ≈ (β/4)^area, so a²σ ≈ −ln(β/4).
 */
export function su2StrongCouplingTension(beta: number): number {
  return -Math.log(beta / 4);
}

/**
 * How a²σ must fall with β once the continuum is near, up to a constant
 * factor: (aΛ)² from the two-loop renormalisation group equation.
 *
 * For SU(N) without quarks, a dg/da = b₀g³ + b₁g⁵ with b₀ = 11N/(48π²) and
 * b₁ = (34/3)N²/(16π²)², which integrates to
 *   aΛ = exp(−1/(2b₀g²)) (b₀g²)^(−b₁/(2b₀²)).
 * For SU(2), β = 4/g², so 1/(2b₀g²) = (3π²/11)β and b₁/(2b₀²) = 51/121:
 *   (aΛ)² = (6π²β/11)^(102/121) exp(−(6π²/11)β).
 * Any quantity of dimension mass², such as σ, is a constant times Λ².
 */
export function su2AsymptoticScaling(beta: number): number {
  const x = (6 * Math.PI * Math.PI * beta) / 11;
  return x ** (102 / 121) * Math.exp(-x);
}

/**
 * Michael Creutz's 1980 estimate of the scale of SU(2) gauge theory from his
 * own ratios: Λ ≈ 0.013 √σ. It fixes the height of the
 * asymptotic-freedom guide line, a²σ = su2AsymptoticScaling(β) / 0.013².
 */
const CREUTZ_LAMBDA_OVER_ROOT_SIGMA = 0.013;

/** The asymptotic-freedom guide for a²σ with Creutz's normalisation. */
export function su2ScalingGuide(beta: number): number {
  return su2AsymptoticScaling(beta) / CREUTZ_LAMBDA_OVER_ROOT_SIGMA ** 2;
}

/** ħc in MeV·fm, for converting between energies and lengths. */
export const HBAR_C_MEV_FM = 197.327;

/**
 * The lattice spacing in femtometres implied by a string tension a²σ in
 * lattice units, if √σ is given its phenomenological value (440 MeV).
 */
export function latticeSpacingFm(sigmaLattice: number, sqrtSigmaMeV = 440): number {
  return (Math.sqrt(sigmaLattice) * HBAR_C_MEV_FM) / sqrtSigmaMeV;
}

// ---------------------------------------------------------------------------
// 6. Resumable simulations and scans
// ---------------------------------------------------------------------------

/**
 * An SU(2) simulation that can be advanced a few sites at a time. One
 * "update" is a heat-bath pass over every link followed by `overrelax`
 * overrelaxation passes.
 */
export interface Su2Sim {
  lat: GaugeLattice;
  links: Float64Array;
  beta: number;
  rng: Rng;
  overrelax: number;
  /** 0 during the heat-bath pass, 1 … overrelax during the overrelaxation passes. */
  pass: number;
  cursor: number;
  updates: number;
}

export function makeSu2Sim(
  dims: number[],
  beta: number,
  seed: number,
  start: 'hot' | 'cold' = 'hot',
  overrelax = 1,
): Su2Sim {
  const lat = makeGaugeLattice(dims);
  const rng = makeRng(seed);
  return {
    lat,
    links: start === 'hot' ? su2Hot(lat, rng) : su2Cold(lat),
    beta,
    rng,
    overrelax,
    pass: 0,
    cursor: 0,
    updates: 0,
  };
}

/** Update up to `maxSites` more sites. Returns true each time a full update has just been completed. */
export function advanceSu2Sim(sim: Su2Sim, maxSites: number): boolean {
  const end = Math.min(sim.lat.volume, sim.cursor + maxSites);
  su2Update(sim.lat, sim.links, sim.beta, sim.rng, sim.pass === 0 ? 'heatbath' : 'overrelax', sim.cursor, end);
  sim.cursor = end;
  if (end < sim.lat.volume) return false;
  sim.cursor = 0;
  sim.pass++;
  if (sim.pass <= sim.overrelax) return false;
  sim.pass = 0;
  sim.updates++;
  return true;
}

/** The work, in site visits, of one full update of a simulation. */
function updateWork(sim: Su2Sim): number {
  return sim.lat.volume * (1 + sim.overrelax);
}

// --- Z₂: plaquette and two loops of equal perimeter across the transition ---

export interface Z2ScanConfig {
  dims: number[];
  betas: number[];
  thermalisation: number;
  measurements: number;
  seed: number;
}

interface Z2ScanPoint {
  beta: number;
  plaquette: Estimate;
  /** −ln⟨W⟩ for the 1 × 3 loop (area 3, perimeter 8). */
  thin: Estimate;
  /** −ln⟨W⟩ for the 2 × 2 loop (area 4, perimeter 8). */
  square: Estimate;
  /** ln⟨W(2, 2)⟩ / ln⟨W(1, 3)⟩: 4/3 for an area law, 1 for a perimeter law. */
  ratio: Estimate;
}

export interface Z2Scan {
  config: Z2ScanConfig;
  results: (Z2ScanPoint | null)[];
  done: boolean;
  work: number;
  totalWork: number;
  index: number;
  step: number;
  lat: GaugeLattice;
  links: Int8Array;
  rng: Rng;
  series: LoopSeries;
  scratch: Float64Array;
}

export function makeZ2Scan(config: Z2ScanConfig): Z2Scan {
  const lat = makeGaugeLattice(config.dims);
  const rng = makeRng(config.seed);
  return {
    config,
    results: config.betas.map(() => null),
    done: config.betas.length === 0,
    work: 0,
    totalWork: config.betas.length * (config.thermalisation + config.measurements),
    index: 0,
    step: 0,
    lat,
    links: z2Hot(lat, rng),
    rng,
    series: makeLoopSeries(3, config.measurements),
    scratch: new Float64Array(9),
  };
}

/** Run up to `sweeps` more sweeps of a Z₂ scan; returns true when it is complete. */
export function advanceZ2Scan(scan: Z2Scan, sweeps: number): boolean {
  const { config } = scan;
  for (let s = 0; s < sweeps && !scan.done; s++) {
    const beta = config.betas[scan.index];
    z2Sweep(scan.lat, scan.links, beta, scan.rng);
    scan.work++;
    if (scan.step >= config.thermalisation) {
      recordLoops(scan.series, z2LoopAverages(scan.lat, scan.links, 3, scan.scratch));
    }
    scan.step++;
    if (scan.step < config.thermalisation + config.measurements) continue;
    scan.results[scan.index] = {
      beta,
      plaquette: loopEstimate(scan.series, 1, 1),
      thin: logLoopEstimate(scan.series, 1, 3),
      square: logLoopEstimate(scan.series, 2, 2),
      ratio: guarded([loopData(scan.series, 2, 2), loopData(scan.series, 1, 3)], ([a, b]) => Math.log(a) / Math.log(b)),
    };
    scan.series.count = 0;
    scan.step = 0;
    scan.index++;
    if (scan.index >= config.betas.length) scan.done = true;
  }
  return scan.done;
}

// --- SU(2): Creutz ratios against β ---

export interface CreutzScanConfig {
  dims: number[];
  betas: number[];
  thermalisation: number;
  measurements: number;
  maxLen: number;
  seed: number;
}

export interface CreutzScanPoint {
  beta: number;
  plaquette: Estimate;
  /** chi[R − 1] is χ(R, R). */
  chi: Estimate[];
  /** signal[R − 1] says whether W(R, R) stands clear of its noise. */
  signal: boolean[];
}

export interface CreutzScan {
  config: CreutzScanConfig;
  results: (CreutzScanPoint | null)[];
  done: boolean;
  work: number;
  totalWork: number;
  index: number;
  sim: Su2Sim;
  series: LoopSeries;
  scratch: Float64Array;
}

export function makeCreutzScan(config: CreutzScanConfig): CreutzScan {
  const sim = makeSu2Sim(config.dims, config.betas[0] ?? 1, config.seed, 'hot');
  return {
    config,
    results: config.betas.map(() => null),
    done: config.betas.length === 0,
    work: 0,
    totalWork: config.betas.length * (config.thermalisation + config.measurements) * updateWork(sim),
    index: 0,
    sim,
    series: makeLoopSeries(config.maxLen, config.measurements),
    scratch: new Float64Array(config.maxLen * config.maxLen),
  };
}

export function creutzPoint(series: LoopSeries, beta: number): CreutzScanPoint {
  const chi: Estimate[] = [];
  const signal: boolean[] = [];
  for (let R = 1; R <= series.maxLen; R++) {
    chi.push(creutzEstimate(series, R, R));
    signal.push(hasSignal(loopEstimate(series, R, R)));
  }
  return { beta, plaquette: loopEstimate(series, 1, 1), chi, signal };
}

/**
 * Advance a Creutz scan by up to `maxSites` site visits (at least one slice
 * of work); returns true when it is complete. Each β continues from the
 * previous one's configuration.
 */
export function advanceCreutzScan(scan: CreutzScan, maxSites: number): boolean {
  if (scan.done) return true;
  const { config, sim } = scan;
  const before = sim.cursor;
  const finished = advanceSu2Sim(sim, maxSites);
  scan.work += Math.min(maxSites, sim.lat.volume - before);
  if (!finished) return false;
  if (sim.updates > config.thermalisation) {
    recordLoops(scan.series, su2LoopAverages(sim.lat, sim.links, config.maxLen, scan.scratch));
  }
  if (sim.updates < config.thermalisation + config.measurements) return false;
  scan.results[scan.index] = creutzPoint(scan.series, sim.beta);
  scan.series.count = 0;
  sim.updates = 0;
  scan.index++;
  if (scan.index >= config.betas.length) scan.done = true;
  else sim.beta = config.betas[scan.index];
  return scan.done;
}

// --- SU(2) at finite temperature: the Polyakov loop against β ---

export interface PolyakovScanConfig {
  /** Spatial sizes followed by N_t. */
  dims: number[];
  betas: number[];
  thermalisation: number;
  measurements: number;
  seed: number;
}

export interface PolyakovScan {
  config: PolyakovScanConfig;
  results: (PolyakovSummary | null)[];
  done: boolean;
  work: number;
  totalWork: number;
  index: number;
  sim: Su2Sim;
  series: Float64Array;
}

export function makePolyakovScan(config: PolyakovScanConfig): PolyakovScan {
  const sim = makeSu2Sim(config.dims, config.betas[0] ?? 1, config.seed, 'hot');
  return {
    config,
    results: config.betas.map(() => null),
    done: config.betas.length === 0,
    work: 0,
    totalWork: config.betas.length * (config.thermalisation + config.measurements) * updateWork(sim),
    index: 0,
    sim,
    series: new Float64Array(config.measurements),
  };
}

/** Advance a Polyakov-loop scan by up to `maxSites` site visits; returns true when it is complete. */
export function advancePolyakovScan(scan: PolyakovScan, maxSites: number): boolean {
  if (scan.done) return true;
  const { config, sim } = scan;
  const before = sim.cursor;
  const finished = advanceSu2Sim(sim, maxSites);
  scan.work += Math.min(maxSites, sim.lat.volume - before);
  if (!finished) return false;
  if (sim.updates > config.thermalisation) {
    scan.series[sim.updates - config.thermalisation - 1] = su2PolyakovLoops(sim.lat, sim.links);
  }
  if (sim.updates < config.thermalisation + config.measurements) return false;
  const nt = sim.lat.dims[sim.lat.nd - 1];
  scan.results[scan.index] = polyakovSummary(scan.series, sim.lat.volume / nt);
  sim.updates = 0;
  scan.index++;
  if (scan.index >= config.betas.length) scan.done = true;
  else sim.beta = config.betas[scan.index];
  return scan.done;
}
