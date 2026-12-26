/**
 * Equations on a square grid. Every cell holds four numbers (the state) and four more that the reader can paint
 * (the material). A rule says how a cell changes from its own numbers and those of its four neighbours. Each rule is
 * written twice, once for the processor and once for the graphics card; the page compares the two before it trusts the card.
 */

type Edge = 'mirror' | 'wrap';

/**
 * One pass over one cell. `c, n, s, e, w` are where the numbers of the cell and its neighbours begin, in both arrays;
 * the four new numbers go to `out` at `c`.
 */
type CellRule = (state: Float32Array, material: Float32Array, c: number, n: number, s: number, e: number, w: number, p: readonly number[], pass: number, out: Float32Array) => void;

export interface Rule {
  name: string;
  edge: Edge;
  /** Passes that make up one step. */
  passes: number;
  cell: CellRule;
  /** The body of `vec4 next(vec4 c, vec4 n, vec4 s, vec4 e, vec4 w, vec4 mc, vec4 mn, vec4 ms, vec4 me, vec4 mw)`; parameters are P[0]…P[11] and the pass is `pass`. */
  glsl: string;
}

export interface Field {
  nx: number;
  ny: number;
  state: Float32Array;
  material: Float32Array;
  spare: Float32Array;
}
export const newField = (nx: number, ny: number): Field => ({ nx, ny, state: new Float32Array(4 * nx * ny), material: new Float32Array(4 * nx * ny), spare: new Float32Array(4 * nx * ny) });

export function stepField(f: Field, rule: Rule, p: readonly number[], steps = 1): void {
  const { nx, ny } = f;
  const wrap = rule.edge === 'wrap';
  for (let k = 0; k < steps; k++)
    for (let pass = 0; pass < rule.passes; pass++) {
      const { state, material, spare } = f;
      for (let y = 0; y < ny; y++) {
        const up = 4 * nx * (y > 0 ? y - 1 : wrap ? ny - 1 : 0);
        const here = 4 * nx * y;
        const down = 4 * nx * (y < ny - 1 ? y + 1 : wrap ? 0 : ny - 1);
        for (let x = 0; x < nx; x++) {
          const l = 4 * (x > 0 ? x - 1 : wrap ? nx - 1 : 0);
          const r = 4 * (x < nx - 1 ? x + 1 : wrap ? 0 : nx - 1);
          rule.cell(state, material, here + 4 * x, up + 4 * x, down + 4 * x, here + r, here + l, p, pass, spare);
        }
      }
      f.state = spare;
      f.spare = state;
    }
}

/** What a brush does: four numbers for the state and four for the material, each blended in by its own weight. */
export interface Dab {
  /** From here to there, in cells. */
  from: readonly [number, number];
  to: readonly [number, number];
  radius: number;
  state?: readonly [number, number, number, number];
  stateWeight?: readonly [number, number, number, number];
  material?: readonly [number, number, number, number];
  materialWeight?: readonly [number, number, number, number];
  /** Add instead of replacing, with a soft edge. */
  add?: boolean;
}
const NONE = [0, 0, 0, 0] as const;

/** How much of the dab lands on a cell: 1 or 0 for a hard brush, a smooth bump for one that adds. */
function dabWeight(d: Dab, x: number, y: number): number {
  const [ax, ay] = d.from;
  const [bx, by] = d.to;
  const [vx, vy] = [bx - ax, by - ay];
  const len = vx * vx + vy * vy;
  const t = len > 0 ? Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / len)) : 0;
  const q = Math.hypot(x - ax - t * vx, y - ay - t * vy) / d.radius;
  if (d.add) return q < 1 ? (1 - q * q) ** 2 : 0;
  return q <= 1 ? 1 : 0;
}
export function dabField(f: Field, d: Dab): void {
  const r = d.radius + 1;
  const [x0, x1] = [Math.max(0, Math.floor(Math.min(d.from[0], d.to[0]) - r)), Math.min(f.nx - 1, Math.ceil(Math.max(d.from[0], d.to[0]) + r))];
  const [y0, y1] = [Math.max(0, Math.floor(Math.min(d.from[1], d.to[1]) - r)), Math.min(f.ny - 1, Math.ceil(Math.max(d.from[1], d.to[1]) + r))];
  const put = (a: Float32Array, at: number, v: readonly number[] = NONE, weight: readonly number[] = NONE, k: number) => {
    for (let c = 0; c < 4; c++) a[at + c] = d.add ? a[at + c] + k * weight[c] * v[c] : a[at + c] + k * weight[c] * (v[c] - a[at + c]);
  };
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const k = dabWeight(d, x, y);
      if (k === 0) continue;
      const at = 4 * (y * f.nx + x);
      put(f.state, at, d.state, d.stateWeight, k);
      put(f.material, at, d.material, d.materialWeight, k);
    }
}

/** The conductivity between two cells in series: nothing passes if either lets nothing pass. */
const face = (a: number, b: number) => (a + b > 0 ? (2 * a * b) / (a + b) : 0);
const FACE = 'float face(float a, float b) { return a + b > 0.0 ? 2.0 * a * b / (a + b) : 0.0; }';

/**
 * Heat: u_t = ∇·(k ∇u). State x is the temperature. Material x is the conductivity (0 lets no heat through), y is 1 where
 * the temperature is held. P0 = dt/h², at most 1/4; a negative P0 runs time backwards.
 */
export const HEAT: Rule = {
  name: 'heat',
  edge: 'mirror',
  passes: 1,
  cell: (u, m, c, n, s, e, w, p, _pass, out) => {
    const v = u[c];
    const k = m[c];
    out[c] = m[c + 1] > 0.5 ? v : v + p[0] * (face(k, m[n]) * (u[n] - v) + face(k, m[s]) * (u[s] - v) + face(k, m[e]) * (u[e] - v) + face(k, m[w]) * (u[w] - v));
    out[c + 1] = u[c + 1];
    out[c + 2] = u[c + 2];
    out[c + 3] = u[c + 3];
  },
  glsl: `float k = mc.x;
  float v = c.x + P[0] * (face(k, mn.x) * (n.x - c.x) + face(k, ms.x) * (s.x - c.x) + face(k, me.x) * (e.x - c.x) + face(k, mw.x) * (w.x - c.x));
  return vec4(mc.y > 0.5 ? c.x : v, c.yzw);`,
};

/**
 * Waves: u_tt = ∇·(c² ∇u) − damping + push. State x is the height now, y one step ago, z the brightness of a slow average of u².
 * Material x is c² (0 is a wall), y the damping per step, z a source that bobs with height P1. P0 = (dt/h)², at most 1/2.
 */
export const WAVE: Rule = {
  name: 'wave',
  edge: 'mirror',
  passes: 1,
  cell: (u, m, c, n, s, e, w, p, _pass, out) => {
    const v = u[c];
    const k = m[c];
    const d = m[c + 1];
    const pull = face(k, m[n]) * (u[n] - v) + face(k, m[s]) * (u[s] - v) + face(k, m[e]) * (u[e] - v) + face(k, m[w]) * (u[w] - v);
    out[c] = m[c + 2] > 0 ? m[c + 2] * p[1] : (2 * v - (1 - d) * u[c + 1] + p[0] * pull) / (1 + d);
    out[c + 1] = v;
    out[c + 2] = u[c + 2] + 0.01 * (v * v - u[c + 2]);
    out[c + 3] = u[c + 3];
  },
  glsl: `float k = mc.x;
  float pull = face(k, mn.x) * (n.x - c.x) + face(k, ms.x) * (s.x - c.x) + face(k, me.x) * (e.x - c.x) + face(k, mw.x) * (w.x - c.x);
  float v = mc.z > 0.0 ? mc.z * P[1] : (2.0 * c.x - (1.0 - mc.y) * c.y + P[0] * pull) / (1.0 + mc.y);
  return vec4(v, c.x, c.z + 0.01 * (c.x * c.x - c.z), c.w);`,
};

/**
 * Schnakenberg's two chemicals: u_t = Δu + γ(a − u + u²v), v_t = dΔv + γ(b − u²v). P = [dt/h², dt·γ, a, b, d].
 * Material x changes b from place to place (0 leaves it alone).
 */
export const SCHNAKENBERG: Rule = {
  name: 'schnakenberg',
  edge: 'wrap',
  passes: 1,
  cell: (u, m, c, n, s, e, w, p, _pass, out) => {
    const a = u[c];
    const b = u[c + 1];
    const f = a * a * b;
    out[c] = a + p[0] * (u[n] + u[s] + u[e] + u[w] - 4 * a) + p[1] * (p[2] - a + f);
    out[c + 1] = b + p[0] * p[4] * (u[n + 1] + u[s + 1] + u[e + 1] + u[w + 1] - 4 * b) + p[1] * (p[3] + m[c] - f);
    out[c + 2] = u[c + 2];
    out[c + 3] = u[c + 3];
  },
  glsl: `vec4 lap = n + s + e + w - 4.0 * c;
  float f = c.x * c.x * c.y;
  return vec4(c.x + P[0] * lap.x + P[1] * (P[2] - c.x + f), c.y + P[0] * P[4] * lap.y + P[1] * (P[3] + mc.x - f), c.zw);`,
};

/**
 * Gray and Scott's reaction: u_t = D_u Δu − uv² + F(1 − u), v_t = D_v Δv + uv² − (F + k)v. P = [D_u, D_v, F, k, spread of F, spread of k] with
 * steps of 1 in time and space. Material x and y shift F and k over the picture, scaled by P4 and P5, to draw a map of all rules at once.
 */
export const GRAY_SCOTT: Rule = {
  name: 'gray-scott',
  edge: 'mirror',
  passes: 1,
  cell: (u, m, c, n, s, e, w, p, _pass, out) => {
    const a = u[c];
    const b = u[c + 1];
    const f = a * b * b;
    const F = p[2] + p[4] * m[c];
    const k = p[3] + p[5] * m[c + 1];
    out[c] = a + p[0] * (u[n] + u[s] + u[e] + u[w] - 4 * a) - f + F * (1 - a);
    out[c + 1] = b + p[1] * (u[n + 1] + u[s + 1] + u[e + 1] + u[w + 1] - 4 * b) + f - (F + k) * b;
    out[c + 2] = u[c + 2];
    out[c + 3] = u[c + 3];
  },
  glsl: `vec4 lap = n + s + e + w - 4.0 * c;
  float f = c.x * c.y * c.y;
  float F = P[2] + P[4] * mc.x;
  float k = P[3] + P[5] * mc.y;
  return vec4(c.x + P[0] * lap.x - f + F * (1.0 - c.x), c.y + P[1] * lap.y + f - (F + k) * c.y, c.zw);`,
};

/**
 * Fisher's equation as a fire: u_t = ∇·(D∇u) − wind·∇u + r u(1 − u). State x is the part burnt, y the time it passed one half.
 * Material x is how well the ground burns (0 is bare). P = [dt·D/h², dt·r, wind x·dt/h, wind y·dt/h, time]. A trace below P5 is put to nothing.
 */
export const FIRE: Rule = {
  name: 'fire',
  edge: 'mirror',
  passes: 1,
  cell: (u, m, c, n, s, e, w, p, _pass, out) => {
    const v = u[c];
    const k = m[c];
    const pull = face(k, m[n]) * (u[n] - v) + face(k, m[s]) * (u[s] - v) + face(k, m[e]) * (u[e] - v) + face(k, m[w]) * (u[w] - v);
    // Upwind differences, so that the wind cannot make anything negative.
    const blow = k > 0 ? p[2] * (p[2] > 0 ? v - (m[w] > 0 ? u[w] : v) : (m[e] > 0 ? u[e] : v) - v) + p[3] * (p[3] > 0 ? v - (m[n] > 0 ? u[n] : v) : (m[s] > 0 ? u[s] : v) - v) : 0;
    const next = v + p[0] * pull - blow + p[1] * k * v * (1 - v);
    out[c] = next < p[5] ? 0 : next;
    out[c + 1] = u[c + 1] > 0 ? u[c + 1] : next >= 0.5 ? p[4] : 0;
    out[c + 2] = u[c + 2];
    out[c + 3] = u[c + 3];
  },
  glsl: `float k = mc.x;
  float pull = face(k, mn.x) * (n.x - c.x) + face(k, ms.x) * (s.x - c.x) + face(k, me.x) * (e.x - c.x) + face(k, mw.x) * (w.x - c.x);
  float blow = 0.0;
  if (k > 0.0) {
    blow += P[2] * (P[2] > 0.0 ? c.x - (mw.x > 0.0 ? w.x : c.x) : (me.x > 0.0 ? e.x : c.x) - c.x);
    blow += P[3] * (P[3] > 0.0 ? c.x - (mn.x > 0.0 ? n.x : c.x) : (ms.x > 0.0 ? s.x : c.x) - c.x);
  }
  float v = c.x + P[0] * pull - blow + P[1] * k * c.x * (1.0 - c.x);
  if (v < P[5]) v = 0.0;
  return vec4(v, c.y > 0.0 ? c.y : (v >= 0.5 ? P[4] : 0.0), c.zw);`,
};

/**
 * Barkley's model of an excitable sheet: u_t = Δu + u(1 − u)(u − (v + b)/a)/ε, v_t = u − v. P = [dt/h², dt, a, b, ε].
 * Material x is 0 where the tissue is dead.
 */
export const EXCITABLE: Rule = {
  name: 'excitable',
  edge: 'mirror',
  passes: 1,
  cell: (u, m, c, n, s, e, w, p, _pass, out) => {
    const a = u[c];
    const b = u[c + 1];
    const k = m[c];
    const pull = face(k, m[n]) * (u[n] - a) + face(k, m[s]) * (u[s] - a) + face(k, m[e]) * (u[e] - a) + face(k, m[w]) * (u[w] - a);
    out[c] = k > 0 ? a + p[0] * pull + (p[1] / p[4]) * a * (1 - a) * (a - (b + p[3]) / p[2]) : 0;
    out[c + 1] = k > 0 ? b + p[1] * (a - b) : 0;
    out[c + 2] = u[c + 2];
    out[c + 3] = u[c + 3];
  },
  glsl: `float k = mc.x;
  float pull = face(k, mn.x) * (n.x - c.x) + face(k, ms.x) * (s.x - c.x) + face(k, me.x) * (e.x - c.x) + face(k, mw.x) * (w.x - c.x);
  if (k <= 0.0) return vec4(0.0, 0.0, c.zw);
  return vec4(c.x + P[0] * pull + P[1] / P[4] * c.x * (1.0 - c.x) * (c.x - (c.y + P[3]) / P[2]), c.y + P[1] * (c.x - c.y), c.zw);`,
};

/** The turn that one pass gives to the difference of two partners, kept because it is the same for a whole grid. */
const turn = { angle: NaN, a: 0, b: 0 };
/**
 * Schrödinger's equation i ψ_t = −Δψ + Vψ, real part x and imaginary part y. The Laplacian is a sum of bonds between two neighbours. Every pass takes a
 * quarter of the bonds, no two of which share a cell, and solves each pair exactly: the sum of the partners stays, their difference turns. The potential
 * turns every cell by itself in the middle. So each pass is unitary, whatever the step, and the total of |ψ|² changes by rounding only. The order of the
 * passes is the same forwards and backwards, which makes the step accurate to second order.
 * P = [dt/h², dt]. Material x is V, and w is (column mod 2) + 2 (row mod 2); both sides of the grid must be even. In state z stands |ψ|².
 */
export const QUANTUM: Rule = {
  name: 'quantum',
  edge: 'wrap',
  passes: 7,
  cell: (u, m, c, n, s, e, w, p, pass, out) => {
    const across = pass < 2 || pass > 4;
    const odd = pass % 2 === 1;
    const second = (across ? m[c + 3] % 2 : m[c + 3] >> 1) === 1;
    const o = across ? (second === odd ? e : w) : second === odd ? s : n;
    const angle = p[0] * (pass === 3 ? 2 : 1);
    if (turn.angle !== angle) Object.assign(turn, { angle, a: (Math.cos(angle) - 1) / 2, b: -Math.sin(angle) / 2 });
    let [re, im, qr, qi] = [u[c], u[c + 1], u[o], u[o + 1]];
    const v = pass === 3 ? m[c] : 0;
    const v2 = pass === 3 ? m[o] : 0;
    const [cv, sv] = v ? [Math.cos(0.5 * p[1] * v), Math.sin(0.5 * p[1] * v)] : [1, 0];
    if (v) [re, im] = [re * cv + im * sv, im * cv - re * sv];
    if (v2) {
      const [c2, s2] = [Math.cos(0.5 * p[1] * v2), Math.sin(0.5 * p[1] * v2)];
      [qr, qi] = [qr * c2 + qi * s2, qi * c2 - qr * s2];
    }
    const [dr, di] = [re - qr, im - qi];
    re += turn.a * dr - turn.b * di;
    im += turn.a * di + turn.b * dr;
    if (v) [re, im] = [re * cv + im * sv, im * cv - re * sv];
    out[c] = re;
    out[c + 1] = im;
    out[c + 2] = re * re + im * im;
    out[c + 3] = u[c + 3];
  },
  glsl: `bool across = pass < 2 || pass > 4;
  bool odd = pass % 2 == 1;
  int k = int(mc.w + 0.5);
  bool second = (across ? k % 2 : k / 2) == 1;
  bool ahead = second == odd;
  vec4 o = across ? (ahead ? e : w) : (ahead ? s : n);
  float vo = across ? 0.0 : (ahead ? ms.x : mn.x);
  float angle = P[0] * (pass == 3 ? 2.0 : 1.0);
  vec2 f = vec2(cos(angle) - 1.0, -sin(angle)) / 2.0;
  float half1 = pass == 3 ? 0.5 * P[1] * mc.x : 0.0, half2 = pass == 3 ? 0.5 * P[1] * vo : 0.0;
  mat2 t1 = mat2(cos(half1), -sin(half1), sin(half1), cos(half1)), t2 = mat2(cos(half2), -sin(half2), sin(half2), cos(half2));
  vec2 q = t1 * c.xy;
  vec2 d = q - t2 * o.xy;
  q = t1 * (q + vec2(f.x * d.x - f.y * d.y, f.x * d.y + f.y * d.x));
  return vec4(q, dot(q, q), c.w);`,
};

/** Cahn and Hilliard's un-mixing: u_t = Δ(u³ − u − κΔu). State y holds the bracket between the two passes. P = [dt/h², κ/h²]. */
export const UNMIX: Rule = {
  name: 'unmix',
  edge: 'wrap',
  passes: 2,
  cell: (u, _m, c, n, s, e, w, p, pass, out) => {
    const v = u[c];
    out[c] = pass === 0 ? v : v + p[0] * (u[n + 1] + u[s + 1] + u[e + 1] + u[w + 1] - 4 * u[c + 1]);
    out[c + 1] = pass === 0 ? v * v * v - v - p[1] * (u[n] + u[s] + u[e] + u[w] - 4 * v) : u[c + 1];
    out[c + 2] = u[c + 2];
    out[c + 3] = u[c + 3];
  },
  glsl: `vec4 lap = n + s + e + w - 4.0 * c;
  if (pass == 0) return vec4(c.x, c.x * c.x * c.x - c.x - P[1] * lap.x, c.zw);
  return vec4(c.x + P[0] * lap.y, c.yzw);`,
};

/**
 * Kuramoto and Sivashinsky's flame: u_t = −Δu − Δ²u − ½|∇u|². State y holds u + Δu between the passes. P = [dt/h², 1/h², dt/(8h²), keep], and
 * the average is of no interest, so each step pulls u a hair (keep) towards nothing.
 */
export const FLAME: Rule = {
  name: 'flame',
  edge: 'wrap',
  passes: 2,
  cell: (u, _m, c, n, s, e, w, p, pass, out) => {
    const v = u[c];
    if (pass === 0) {
      out[c] = v;
      out[c + 1] = v + p[1] * (u[n] + u[s] + u[e] + u[w] - 4 * v);
    } else {
      const [gx, gy] = [u[e] - u[w], u[s] - u[n]];
      out[c] = p[3] * (v - p[0] * (u[n + 1] + u[s + 1] + u[e + 1] + u[w + 1] - 4 * u[c + 1]) - p[2] * (gx * gx + gy * gy));
      out[c + 1] = u[c + 1];
    }
    out[c + 2] = u[c + 2];
    out[c + 3] = u[c + 3];
  },
  glsl: `vec4 lap = n + s + e + w - 4.0 * c;
  if (pass == 0) return vec4(c.x, c.x + P[1] * lap.x, c.zw);
  vec2 g = vec2(e.x - w.x, s.x - n.x);
  return vec4(P[3] * (c.x - P[0] * lap.y - P[2] * dot(g, g)), c.yzw);`,
};

export const RULES = [HEAT, WAVE, SCHNAKENBERG, GRAY_SCOTT, FIRE, EXCITABLE, QUANTUM, UNMIX, FLAME] as const;
export const GLSL_HELPERS = FACE;

/** Parameters at which a rule is safe, for comparing the two versions of it. */
export const SAFE: Record<string, readonly number[]> = {
  heat: [0.2],
  wave: [0.3, 0.4],
  schnakenberg: [0.01, 0.02, 0.1, 0.9, 10],
  'gray-scott': [0.16, 0.08, 0.035, 0.06, 0.01, 0.01],
  fire: [0.15, 0.05, 0.1, -0.1, 3, 1e-9],
  excitable: [0.1, 0.01, 0.75, 0.02, 0.05],
  quantum: [0.1, 0.05],
  unmix: [0.03, 0.5],
  flame: [0.02, 0.8, 0.0025, 0.999],
};
/** A lively start for that comparison. */
export function sampleField(nx: number, ny: number): Field {
  const f = newField(nx, ny);
  for (let y = 0; y < ny; y++)
    for (let x = 0; x < nx; x++) {
      const at = 4 * (y * nx + x);
      f.state.set([0.5 + 0.4 * Math.sin(0.7 * x + 0.4 * y), 0.3 + 0.2 * Math.cos(0.5 * x - 0.6 * y), 0.1, 0], at);
      f.material.set([x === 5 && y < ny - 4 ? 0 : 1 - 0.5 * ((x + y) % 2), x < 2 ? 0.05 : 0, x === 9 && y === 7 ? 0.5 : 0, (x % 2) + 2 * (y % 2)], at);
    }
  return f;
}
