/** Springs, roads, towers and bridges: forced linear oscillators, solved exactly where a formula exists. */

type C = readonly [number, number];
const mul = ([a, b]: C, [c, d]: C): C => [a * c - b * d, a * d + b * c];
const sub = ([a, b]: C, [c, d]: C): C => [a - c, b - d];
const over = ([a, b]: C, [c, d]: C): C => {
  const m = c * c + d * d;
  return [(a * c + b * d) / m, (b * c - a * d) / m];
};
export const abs = ([a, b]: C): number => Math.hypot(a, b);

/** Motion under y″ + 2a y′ + b y = 0 from (y0, v0), and its speed, for any a and b. Works across critical damping without a jump. */
export function freeMotion(a: number, b: number, y0: number, v0: number, t: number): [number, number] {
  const q = a * a - b;
  const r = Math.sqrt(Math.abs(q)) * t;
  const e = Math.exp(-a * t);
  // C and S are the solutions of z″ = q z that start as (1, 0) and (0, 1).
  const [c, s] = Math.abs(r) < 1e-5 ? [1 + (q * t * t) / 2, t * (1 + (q * t * t) / 6)] : q > 0 ? [Math.cosh(r), (Math.sinh(r) / r) * t] : [Math.cos(r), (Math.sin(r) / r) * t];
  const w = v0 + a * y0;
  const y = e * (y0 * c + w * s);
  return [y, e * (y0 * q * s + w * c) - a * y];
}
/** How long a door takes to stay within a gap of `near` times its first angle, under y″ + 2z y′ + y = 0 from rest. Time in units of 1/(natural angular frequency). */
export function settleTime(z: number, near: number): number {
  let last = 0;
  const h = 0.01;
  for (let t = 0; t < 400; t += h) if (Math.abs(freeMotion(z, 1, 1, 0, t)[0]) > near) last = t + h;
  return last;
}

// ---------------------------------------------------------------- a quarter of a car
/** Body 300 kg and wheel 40 kg for one corner of a car, tyre 180 kN/m: common textbook values for a family car. */
export const CAR = { body: 300, wheel: 40, tyre: 180000 };
export interface Ride {
  /** Every value is given at the same steps of time. */
  dt: number;
  road: Float64Array;
  body: Float64Array;
  wheel: Float64Array;
  /** Acceleration of the body in m/s². */
  push: Float64Array;
  /** Force between tyre and road beyond zero; none means the wheel is in the air. */
  aloft: number;
}
/** Drives a drawn road (heights in metres, `dx` apart) at a given speed. The tyre can only push, not pull. */
export function drive(road: ArrayLike<number>, dx: number, speed: number, spring: number, damper: number): Ride {
  const length = (road.length - 1) * dx;
  const dt = 1 / 240;
  const n = Math.min(6000, Math.ceil(length / speed / dt));
  const inner = 6;
  const h = dt / inner;
  const at = (x: number) => {
    const s = Math.max(0, Math.min(road.length - 1.0001, x / dx));
    const i = Math.floor(s);
    return road[i] + (s - i) * (road[i + 1] - road[i]);
  };
  const g = 9.81;
  const { body: M, wheel: m, tyre } = CAR;
  const sag = ((M + m) * g) / tyre;
  let [y, v, z, w] = [at(0), 0, at(0), 0];
  const out: Ride = { dt, road: new Float64Array(n), body: new Float64Array(n), wheel: new Float64Array(n), push: new Float64Array(n), aloft: 0 };
  const acc = (yy: number, vv: number, zz: number, ww: number, r: number): [number, number, boolean] => {
    const f = spring * (zz - yy) + damper * (ww - vv);
    const load = tyre * (r - zz + sag);
    const touch = load > 0;
    return [f / M, (-f + (touch ? load : 0) - (M + m) * g) / m, touch];
  };
  for (let i = 0; i < n; i++) {
    const r0 = at(i * dt * speed);
    const [a, , touch] = acc(y, v, z, w, r0);
    out.road[i] = r0;
    out.body[i] = y;
    out.wheel[i] = z;
    out.push[i] = a;
    if (!touch) out.aloft += dt;
    for (let k = 0; k < inner; k++) {
      const t = i * dt + k * h;
      // Runge and Kutta, written out.
      const f = (t1: number, s: number[]) => {
        const [p, q] = acc(s[0], s[1], s[2], s[3], at(t1 * speed));
        return [s[1], p, s[3], q];
      };
      const s = [y, v, z, w];
      const k1 = f(t, s);
      const k2 = f(t + h / 2, s.map((c, j) => c + (h / 2) * k1[j]));
      const k3 = f(t + h / 2, s.map((c, j) => c + (h / 2) * k2[j]));
      const k4 = f(t + h, s.map((c, j) => c + h * k3[j]));
      [y, v, z, w] = s.map((c, j) => c + (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
    }
  }
  return out;
}

// ---------------------------------------------------------------- a tower on shaking ground
export interface Tower {
  /** Tonnes on each floor, from the ground up. */
  masses: number[];
  /** Stiffness of each storey, in kN per mm (so MN/m). */
  springs: number[];
  /** Damping of each storey in MN·s/m. */
  dampers: number[];
}
const KILO = 1000;
/** Storeys whose own damping is a small share of the critical one for each spring. */
export function makeTower(floors: number[], stiffness: number[], share = 0.02): Tower {
  // Damping in proportion to stiffness: c = 2·share·k/ω₁, which gives the slowest swing exactly that share of critical damping.
  const w1 = swings({ masses: floors, springs: stiffness, dampers: [] })[0].w;
  return { masses: floors, springs: stiffness, dampers: stiffness.map((k) => (2 * share * k) / w1) };
}
/** The tower with one more mass hung on its top floor. */
export function withDamper(t: Tower, mass: number, spring: number, damper: number): Tower {
  return { masses: [...t.masses, mass], springs: [...t.springs, spring], dampers: [...t.dampers, damper] };
}
/** The natural swings of a tower without damping: angular frequencies, slowest first, and shapes scaled to 1 at their largest. Jacobi's method on the symmetric form. */
export function swings({ masses, springs }: Tower): { w: number; shape: number[] }[] {
  const n = masses.length;
  const m = masses.map((v) => v / KILO); // tonnes → kilotonnes, so that MN/m ÷ kt = 1/s²
  const K = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    K[i][i] += springs[i];
    if (i) {
      K[i - 1][i - 1] += springs[i];
      K[i][i - 1] -= springs[i];
      K[i - 1][i] -= springs[i];
    }
  }
  const S = K.map((row, i) => row.map((v, j) => v / Math.sqrt(m[i] * m[j])));
  const { values, vectors } = symmetricEigen(S);
  return values.map((v, k) => {
    const s = vectors[k].map((x, i) => x / Math.sqrt(m[i]));
    const top = s.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0) || 1;
    return { w: Math.sqrt(Math.max(0, v)), shape: s.map((x) => x / top) };
  });
}
export function symmetricEigen(input: number[][]): { values: number[]; vectors: number[][] } {
  const a = input.map((r) => [...r]);
  const n = a.length;
  const v: number[][] = a.map((_, i) => a.map((__, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++)
      for (let q = p + 1; q < n; q++) {
        off += a[p][q] ** 2;
        if (Math.abs(a[p][q]) < 1e-300) continue;
        const th = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) [a[k][p], a[k][q]] = [c * a[k][p] - s * a[k][q], s * a[k][p] + c * a[k][q]];
        for (let k = 0; k < n; k++) [a[p][k], a[q][k]] = [c * a[p][k] - s * a[q][k], s * a[p][k] + c * a[q][k]];
        for (let k = 0; k < n; k++) [v[k][p], v[k][q]] = [c * v[k][p] - s * v[k][q], s * v[k][p] + c * v[k][q]];
      }
    if (off < 1e-24) break;
  }
  const order = a.map((_, i) => i).sort((i, j) => a[i][i] - a[j][j]);
  return { values: order.map((i) => a[i][i]), vectors: order.map((i) => v.map((row) => row[i])) };
}
/** Steady swing of every floor, relative to the ground, per unit of ground motion cos(ωt): complex amplitudes. */
export function response({ masses, springs, dampers }: Tower, w: number): C[] {
  const n = masses.length;
  const z = springs.map((k, i): C => [k, w * dampers[i]]);
  const m = masses.map((v) => v / KILO);
  // A chain gives a table with three diagonals, solved from the top down.
  const diag = m.map((mi, i): C => [z[i][0] + (z[i + 1]?.[0] ?? 0) - w * w * mi, z[i][1] + (z[i + 1]?.[1] ?? 0)]);
  const rhs = m.map((mi): C => [w * w * mi, 0]);
  const d = [...diag];
  const b = [...rhs];
  for (let i = n - 2; i >= 0; i--) {
    const g = over(z[i + 1], d[i + 1]);
    d[i] = sub(d[i], mul(g, z[i + 1]));
    b[i] = [b[i][0] + mul(g, b[i + 1])[0], b[i][1] + mul(g, b[i + 1])[1]];
  }
  const x: C[] = [];
  for (let i = 0; i < n; i++) {
    const below = i ? mul(z[i], x[i - 1]) : ([0, 0] as C);
    x.push(over([b[i][0] + below[0], b[i][1] + below[1]], d[i]));
  }
  return x;
}
/** Moves a tower on by dt under a given acceleration of the ground (m/s²). State: places then speeds, relative to the ground. Storeys marked broken carry nothing. */
export function shake(t: Tower, s: Float64Array, ground: (time: number) => number, time: number, dt: number): Float64Array {
  const n = t.masses.length;
  const f = (y: Float64Array, at: number) => {
    const o = new Float64Array(2 * n);
    const a = ground(at);
    const force = t.springs.map((k, i) => k * (y[i] - (i ? y[i - 1] : 0)) + t.dampers[i] * (y[n + i] - (i ? y[n + i - 1] : 0)));
    for (let i = 0; i < n; i++) {
      o[i] = y[n + i];
      o[n + i] = ((force[i + 1] ?? 0) - force[i]) / (t.masses[i] / KILO) - a;
    }
    return o;
  };
  const go = (k: Float64Array, h: number) => s.map((v, i) => v + h * k[i]);
  const a = f(s, time);
  const b = f(go(a, dt / 2), time + dt / 2);
  const c = f(go(b, dt / 2), time + dt / 2);
  const d = f(go(c, dt), time + dt);
  return s.map((v, i) => v + (dt / 6) * (a[i] + 2 * b[i] + 2 * c[i] + d[i]));
}
/** The largest sway over all rhythms near the tower's own. */
export function worstSway(mu: number, tune: number, share: number, own: number): number {
  let top = 0;
  for (let i = 0; i <= 300; i++) top = Math.max(top, pushed(0.7 + 0.002 * i, mu, tune, share, own));
  return top;
}
/** The lowest worst sway that a ball of this mass can reach if the tower has damping of its own, found by search from Den Hartog's setting. */
export function bestBall(mu: number, own: number): { tune: number; share: number; peak: number } {
  let { tune, share } = denHartog(mu);
  let peak = worstSway(mu, tune, share, own);
  for (let step = 0.02; step > 1e-4; ) {
    const tries = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].map(([a, b]) => {
      const [p, q] = [tune + a * step, Math.max(0, share + b * step)];
      return { p, q, peak: worstSway(mu, p, q, own) };
    });
    const won = tries.reduce((a, b) => (b.peak < a.peak ? b : a));
    if (won.peak < peak - 1e-9) ({ p: tune, q: share, peak } = won);
    else step /= 2;
  }
  return { tune, share, peak };
}
/** Den Hartog's tuning for a damper of mass ratio μ on an undamped mass that is pushed by a force: ratio of frequencies, share of critical damping, and the largest response in units of the still one. */
export const denHartog = (mu: number) => ({ tune: 1 / (1 + mu), share: Math.sqrt((3 * mu) / (8 * (1 + mu))), peak: Math.sqrt(1 + 2 / mu) });
/** How far a mass with a damper on it swings, for a steady push at `f` times its own frequency, in units of the still push. */
export function pushed(f: number, mu: number, tune: number, share: number, own = 0): number {
  const c2 = 2 * share * tune * f;
  const small: C = [tune * tune - f * f, c2];
  // (1 − f² + 2i·own·f) x − μ f² × (motion of the small mass) = 1
  const big: C = [1 - f * f, 2 * own * f];
  if (mu <= 0) return 1 / abs(big);
  const ratio = over([tune * tune, c2], small); // small mass ÷ big mass
  return 1 / abs(sub(big, mul([mu * f * f, 0], ratio)));
}

// ---------------------------------------------------------------- walkers on a footbridge
/** The north span of London's Millennium Bridge as modelled by Belykh and colleagues (Nature Communications 12, 2021, Table 3): modal mass in kg, damping in N·s/m, and the frequency near 1.04 Hz. */
export const FOOTBRIDGE = { mass: 113000, damping: 29251, hertz: 1.039 };
/** Each walker acts on average like a damper of negative strength. Arup measured about 300 N·s/m at mid-span; spread evenly over a span shaped like half a sine wave, half of that counts. */
const PER_WALKER = 300;
export const criticalCrowd = (perWalker = PER_WALKER): number => FOOTBRIDGE.damping / (perWalker / 2);
/** Rate at which the sway grows (or dies away, if negative), per second. */
export const swayGrowth = (walkers: number, extra = 0, perWalker = PER_WALKER): number => ((walkers * perWalker) / 2 - FOOTBRIDGE.damping - extra) / (2 * FOOTBRIDGE.mass);
