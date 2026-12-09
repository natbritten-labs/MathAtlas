/**
 * Knots and links as curves in space: torus knots, braid closures, pretzel knots, satellites (cables
 * and Whitehead doubles), the classic links, and any diagram lifted off the page.
 */
import type { BraidWord } from './braids';
import { strandsOf } from './braids';
import type { Diagram } from './diagram';
import { type Drawing, drawDiagram } from './layout';
import { type Vec3, gaussLinking } from './project';
import { resample } from './relax';

const TAU = 2 * Math.PI;

/** The torus knot or link T(p, q) on a torus of radii R (core) and r (tube): one curve per component. */
export function torusCurve(p: number, q: number, samples = 240, R = 2, r = 0.9): Vec3[][] {
  const g = gcd(Math.abs(p), Math.abs(q)) || 1;
  const pp = p / g, qq = q / g;
  const per = Math.max(48, Math.round(samples / g));
  return Array.from({ length: g }, (_, k) => {
    // The g components are the level sets q'·α − p'·β = 2πk/g of the torus angles: disjoint parallel curves.
    const shift = qq !== 0 ? (TAU * k) / (g * qq) : (TAU * k) / g;
    return Array.from({ length: per }, (_, i) => {
      const t = (TAU * i) / per;
      const a = pp * t + (qq !== 0 ? shift : 0);
      const b = qq * t + (qq !== 0 ? 0 : shift);
      // The minus sign makes T(p, q) with p, q > 0 right-handed (all crossings positive).
      return [(R + r * Math.cos(b)) * Math.cos(a), (R + r * Math.cos(b)) * Math.sin(a), -r * Math.sin(b)] as Vec3;
    });
  });
}

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}

const smoothstep = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/**
 * The closure of a braid as a curve: strands run round a circle (angle = time), the strand at
 * position i sitting at radius R + (i − centre)·w, and each letter swaps two neighbours with the
 * over-strand lifted. Positions grow to the right and time runs counterclockwise, matching the
 * convention of braidClosure (σᵢ: the left strand crosses over).
 */
export function braidCurve(w: BraidWord, strands = strandsOf(w), R = 2.2, width = 0.55, lift = 0.35): Vec3[][] {
  const L = Math.max(w.length, 1);
  const steps = 14;
  // track[s] = list of (angle, radius offset index as float, height) for strand s
  const posOf = Array.from({ length: strands }, (_, i) => i); // position -> strand
  const tracks: Vec3[][] = Array.from({ length: strands }, () => []);
  const point = (theta: number, pos: number, z: number): Vec3 => {
    const rad = R + (pos - (strands - 1) / 2) * width;
    return [rad * Math.cos(theta), rad * Math.sin(theta), z];
  };
  for (let k = 0; k < L; k++) {
    const g = w[k] ?? 0;
    const i = Math.abs(g) - 1;
    for (let s = 0; s < steps; s++) {
      const u = s / steps;
      const theta = (TAU * (k + u)) / L;
      for (let pos = 0; pos < strands; pos++) {
        const strand = posOf[pos];
        if (g !== 0 && (pos === i || pos === i + 1)) {
          const e = smoothstep(u);
          const fromLeft = pos === i;
          const p = fromLeft ? i + e : i + 1 - e;
          const bump = Math.sin(Math.PI * u) * lift;
          const over = g > 0 ? fromLeft : !fromLeft;
          tracks[strand].push(point(theta, p, over ? bump : -bump));
        } else tracks[strand].push(point(theta, pos, 0));
      }
    }
    if (g !== 0) [posOf[i], posOf[i + 1]] = [posOf[i + 1], posOf[i]];
  }
  // Chain strands into components: the strand ending at position p continues as the strand starting at p.
  const endPos = new Array(strands);
  posOf.forEach((strand, pos) => (endPos[strand] = pos));
  const used = new Array(strands).fill(false);
  const out: Vec3[][] = [];
  for (let s0 = 0; s0 < strands; s0++) {
    if (used[s0]) continue;
    const comp: Vec3[] = [];
    let s = s0;
    while (!used[s]) {
      used[s] = true;
      comp.push(...tracks[s]);
      s = endPos[s]; // starting strand at that position is strand number = position
    }
    out.push(comp);
  }
  return out;
}

/**
 * Lifts a flat drawing into space: each over-pass is raised and each under-pass lowered by a smooth
 * bump, so looking straight down recovers exactly the drawing and its crossings.
 */
export function liftDrawing(dr: Drawing, height = 0.12, scale = 2.2): Vec3[][] {
  return dr.strands.map((s, comp) => {
    const n = s.length;
    const z = new Array(n).fill(0);
    const width = Math.max(2, n / Math.max(8, 4 * dr.crossings.length)); // in samples
    for (const c of dr.crossings) {
      for (const [pass, sgn] of [
        [c.over, 1],
        [c.under, -1],
      ] as const) {
        if (pass[0] !== comp) continue;
        for (let i = 0; i < n; i++) {
          let dd = Math.abs(i - pass[1]);
          dd = Math.min(dd, n - dd);
          if (dd < 3 * width) z[i] += sgn * height * Math.exp(-((dd / width) ** 2));
        }
      }
    }
    return s.map(([x, y], i) => [x * scale, y * scale, z[i] * scale] as Vec3);
  });
}

// ---------------------------------------------------------------------------
// Frames along a closed curve, and satellites
// ---------------------------------------------------------------------------

interface Frame {
  p: Vec3[];
  t: Vec3[];
  n: Vec3[];
  b: Vec3[];
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
function rotate(v: Vec3, axis: Vec3, ang: number): Vec3 {
  const c = Math.cos(ang), s = Math.sin(ang);
  const k = axis;
  const kv = cross(k, v);
  const kd = dot(k, v);
  return [v[0] * c + kv[0] * s + k[0] * kd * (1 - c), v[1] * c + kv[1] * s + k[1] * kd * (1 - c), v[2] * c + kv[2] * s + k[2] * kd * (1 - c)];
}

/**
 * A closed frame by parallel transport, with the leftover rotation (holonomy) spread evenly, plus
 * `extraTurns` full turns, so it joins up smoothly.
 */
function closedFrame(curve: readonly Vec3[], extraTurns = 0): Frame {
  const n = curve.length;
  const p = curve.slice();
  const t = p.map((_, i) => unit(sub(p[(i + 1) % n], p[(i - 1 + n) % n])));
  const nn: Vec3[] = [];
  const helper: Vec3 = Math.abs(t[0][0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  nn.push(unit(sub(helper, t[0].map((v) => v * dot(helper, t[0])) as Vec3)));
  const transport = (v: Vec3, a: Vec3, b: Vec3): Vec3 => {
    const ax = cross(a, b);
    const s = Math.hypot(ax[0], ax[1], ax[2]);
    let out = v;
    if (s > 1e-12) out = rotate(v, [ax[0] / s, ax[1] / s, ax[2] / s], Math.atan2(s, dot(a, b)));
    return unit(sub(out, b.map((x) => x * dot(out, b)) as Vec3));
  };
  for (let i = 1; i < n; i++) nn.push(transport(nn[i - 1], t[i - 1], t[i]));
  const back = transport(nn[n - 1], t[n - 1], t[0]);
  const b0 = cross(t[0], nn[0]);
  const hol = Math.atan2(dot(back, b0), dot(back, nn[0]));
  const N = nn.map((v, i) => rotate(v, t[i], (-hol * i) / n + (TAU * extraTurns * i) / n));
  const B = N.map((v, i) => cross(t[i], v));
  return { p, t, n: N, b: B };
}

/** Linking number of the curve with its push-off along the frame normal: the frame's framing. */
function framing(f: Frame, eps: number): number {
  const push = f.p.map((q, i) => [q[0] + eps * f.n[i][0], q[1] + eps * f.n[i][1], q[2] + eps * f.n[i][2]] as Vec3);
  return Math.round(gaussLinking(f.p, push));
}

/** A frame whose push-off has linking number 0 with the curve (the Seifert framing). */
function zeroFrame(companion: readonly Vec3[], samples: number): Frame {
  const c = resample(companion, samples);
  const f0 = closedFrame(c);
  const k = framing(f0, 0.02 * spanOf(c));
  return k === 0 ? f0 : closedFrame(c, -k);
}

function spanOf(c: readonly Vec3[]): number {
  let m = 0;
  for (const p of c) m = Math.max(m, Math.hypot(p[0], p[1], p[2]));
  return m || 1;
}

/** Point at fraction σ (any real, wrapped) of the frame, offset by (y, z) in the normal plane. */
function framePoint(f: Frame, sigma: number, y: number, z: number): Vec3 {
  const n = f.p.length;
  const u = (((sigma % 1) + 1) % 1) * n;
  const i = Math.floor(u) % n;
  const j = (i + 1) % n;
  const w = u - Math.floor(u);
  const lerp = (a: Vec3, b: Vec3): Vec3 => [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w];
  const P = lerp(f.p[i], f.p[j]);
  const N = lerp(f.n[i], f.n[j]);
  const B = lerp(f.b[i], f.b[j]);
  return [P[0] + y * N[0] + z * B[0], P[1] + y * N[1] + z * B[1], P[2] + y * N[2] + z * B[2]];
}

/**
 * The (p, q) cable of a knot: a curve in a thin tube round the companion that runs p times along it
 * and q times round it, measured against the Seifert framing.
 */
export function cableCurve(companion: readonly Vec3[], p: number, q: number, radius = 0.22, samples = 600): Vec3[][] {
  const f = zeroFrame(companion, 300);
  const g = gcd(Math.abs(p), Math.abs(q)) || 1;
  const pp = p / g, qq = q / g;
  return Array.from({ length: g }, (_, k) => {
    const per = Math.round(samples / g);
    return Array.from({ length: per }, (_, i) => {
      const u = (pp * i) / per; // laps along the companion
      const ang = (TAU * qq * u) / pp + (TAU * k) / (g * pp);
      return framePoint(f, u, radius * Math.cos(ang), radius * Math.sin(ang));
    });
  });
}

/**
 * The Whitehead double of a knot: two parallel strands following it (with `twists` full twists
 * relative to the Seifert framing), joined at one place by a clasp of the given sign. Its
 * untwisted version has Alexander polynomial 1.
 */
export function whiteheadDouble(companion: readonly Vec3[], twists = 0, clasp: 1 | -1 = 1, a = 0.12, samples = 700): Vec3[] {
  const f = zeroFrame(companion, 400);
  const span = spanOf(f.p);
  const len = f.p.reduce((s, q, i) => s + Math.hypot(...sub(f.p[(i + 1) % f.p.length], q)), 0);
  const D = (2.2 * a) / len; // clasp half-length as a fraction of the companion
  const cap = (1.0 * a) / len; // how far a cap bulges, as a fraction
  const h = 0.6 * a * clasp;
  void span;
  const pts: Vec3[] = [];
  const twist = (sigma: number) => {
    // Twisting happens away from the clasp: over σ ∈ [3D, 1 − 3D] (σ measured from the clasp centre).
    const s = ((sigma % 1) + 1) % 1;
    return TAU * twists * smoothstep((s - 3 * D) / (1 - 6 * D));
  };
  const place = (sigma: number, y: number, z: number) => {
    const ang = twist(sigma);
    const c = Math.cos(ang), s = Math.sin(ang);
    pts.push(framePoint(f, sigma, c * y - s * z, s * y + c * z));
  };
  const N = Math.round(samples / 2);
  const bump = (x: number, at: number, width: number) => Math.exp(-(((x - at) / width) ** 2));
  // Upper strand: from U1's cap (σ = D) leftwards a full lap to U2's cap (σ = −D − 1 ≡ −D).
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const sigma = D - u * (1 + 2 * D) + 0; // D → −D−1
    // y: U1's upper arm (a) near the start, U2's upper arm (2a) near the end.
    const y = a + a * smoothstep((u - 0.3) / 0.4);
    // U2's cap passes under U1's upper arm near σ = −D (end of this strand): dip there.
    const z = -h * bump(sigma, -D - 1, 0.6 * D);
    place(sigma, y, z);
  }
  // U2's cap: a half circle from (−D, 2a) round to (−D, 0), bulging towards smaller σ.
  for (let i = 1; i < 12; i++) {
    const th = (Math.PI * i) / 12;
    place(-D - cap * Math.sin(th), a + a * Math.cos(th), -h);
  }
  // Lower strand: from U2's cap (σ = −D) rightwards a full lap to U1's cap (σ = D + 1 ≡ D).
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const sigma = -D + u * (1 + 2 * D);
    const y = -a * smoothstep((u - 0.3) / 0.4);
    // U2's lower arm (y = 0) passes over U1's cap near σ = D.
    const z = h * bump(sigma, D + cap * 0.6, 0.6 * D) - h * bump(sigma, -D, 0.5 * D);
    place(sigma, y, z);
  }
  // U1's cap: from (D, −a) round to (D, a), bulging towards larger σ.
  for (let i = 1; i < 12; i++) {
    const th = (Math.PI * i) / 12;
    place(D + cap * Math.sin(th), -a * Math.cos(th), 0);
  }
  return pts;
}

// ---------------------------------------------------------------------------
// Classic curves and links
// ---------------------------------------------------------------------------

function sample(f: (t: number) => Vec3, n: number): Vec3[] {
  return Array.from({ length: n }, (_, i) => f((TAU * i) / n));
}

/** A round circle in the xy plane. */
export const circleCurve = (r = 2, n = 96): Vec3[] => sample((t) => [r * Math.cos(t), r * Math.sin(t), 0], n);

/** The trefoil as the classic (sin t + 2 sin 2t, cos t − 2 cos 2t, −sin 3t). */
export const trefoilCurve = (n = 180): Vec3[] =>
  sample((t) => [Math.sin(t) + 2 * Math.sin(2 * t), Math.cos(t) - 2 * Math.cos(2 * t), -Math.sin(3 * t)], n);

/** The figure-eight knot as a Lissajous-style curve. */
export const figureEightCurve = (n = 200): Vec3[] =>
  sample((t) => [(2 + Math.cos(2 * t)) * Math.cos(3 * t), (2 + Math.cos(2 * t)) * Math.sin(3 * t), Math.sin(4 * t)], n);

/** The Hopf link: two round circles, each through the other. */
export const hopfLink = (n = 96): Vec3[][] => [
  sample((t) => [1.4 * Math.cos(t) - 0.7, 1.4 * Math.sin(t), 0], n),
  sample((t) => [1.4 * Math.cos(t) + 0.7, 0, 1.4 * Math.sin(t)], n),
];

/** The Borromean rings: three mutually perpendicular ellipses. No two are linked; all three are. */
export const borromeanRings = (n = 120): Vec3[][] => [
  sample((t) => [2 * Math.cos(t), Math.sin(t), 0], n),
  sample((t) => [0, 2 * Math.cos(t), Math.sin(t)], n),
  sample((t) => [Math.sin(t), 0, 2 * Math.cos(t)], n),
];

/**
 * The Whitehead link: an untwisted clasped band round a circle, and a small circle round the band.
 * Their linking number is 0, but they cannot be pulled apart.
 */
export function whiteheadLink(): Vec3[][] {
  const core = circleCurve(1.6, 200);
  const band = whiteheadDouble(core, 0, 1, 0.32, 500);
  // A meridian circle round the core, opposite the clasp, wide enough to enclose both strands.
  const f = closedFrame(resample(core, 200));
  const ring = sample((t) => framePoint(f, 0.5, 0.75 * Math.cos(t), 0.75 * Math.sin(t)), 72);
  return [band, ring];
}

/** Moves curves so their centre is at the origin and their largest extent is `size`. */
export function fitCurves(curves: readonly (readonly Vec3[])[], size = 2.4): Vec3[][] {
  const all = curves.flat();
  if (!all.length) return [];
  const c = [0, 1, 2].map((a) => all.reduce((s, p) => s + p[a], 0) / all.length);
  const r = Math.max(...all.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]))) || 1;
  return curves.map((cv) => cv.map((p) => [((p[0] - c[0]) * size) / r, ((p[1] - c[1]) * size) / r, ((p[2] - c[2]) * size) / r] as Vec3));
}

/** A diagram lifted into space from its circle-packed drawing, ready to relax. */
export function diagramCurves(d: Diagram, size = 2.4): Vec3[][] {
  return fitCurves(liftDrawing(drawDiagram(d)), size);
}
