/**
 * Neckpinches, surgery, and the cigar soliton — built on the rotationally symmetric Ricci flow solver in
 * `ricci.ts` (which this file only calls).
 *
 * ## Dumbbells and chains
 *
 * A surface of revolution is smooth exactly when the square of its radius, q = r², is a smooth function
 * of the position x along the axis with simple zeros at the two poles (a round sphere of radius R has
 * q = R² − (x − c)²). So a chain of bulbs is built in q, from the top pole down. Bulb k is the quadratic
 * of a round sphere of radius Rₖ; neck j is the hyperboloid of one sheet qⱼ = wⱼ² + a(x − mⱼ)², of waist
 * radius wⱼ, with flare a = 0.4. Each neck touches the spheres beside it tangentially (equal q and q′),
 * which fixes the layout: a hyperboloid of waist w touches a sphere of radius R at distance
 * d = √((R² − w²)/(a + a²)) from its waist, a·d from the sphere's centre. Between two tangency points q
 * is one of the pieces; across each tangency point it blends from one to the next with a quintic smooth
 * step over a short window. The convex hyperboloid lies above the concave sphere near where they touch,
 * so the blend stays between them, and q is twice continuously differentiable.
 *
 * The flare matters: on the 3-sphere a hyperboloid neck has scalar curvature R with
 * R r²(1 + r′²)² = 2 − 4a + 6r′² (r′ = dr/dx), positive for a < ½, and the bulbs are round, so these
 * dumbbells have positive scalar curvature, like Angenent and Knopf's neckpinch examples (the tests
 * check it). The same chain is used as a 2-sphere (n = 1) and as a 3-sphere whose slices are round
 * 2-spheres (n = 2); for the 3-sphere it is a meridian picture.
 *
 * ## Necks and the cylinder
 *
 * A neck is an interior local minimum of the slice radius ψ with something bigger on both sides. Near a
 * neckpinch the neck looks more and more like a round cylinder Sⁿ × ℝ. The exact cylinder: on Sⁿ of
 * radius ψ the Ricci curvature is (n − 1)/ψ² times the metric and the line direction is flat, so Ricci
 * flow gives d(ψ²)/dt = −2(n − 1): ψ(t)² = ψ₀² − 2(n − 1)t (for the 3-manifold S² × ℝ, ψ² falls at rate
 * 2; the surface S¹ × ℝ is flat and never changes). A neck pinching at time T is therefore compared with
 * the cylinder that vanishes at T, of radius √(2(n − 1)(T − t)) (Angenent and Knopf proved this is the
 * leading behaviour of rotationally symmetric neckpinches, 2004). A second, local test needs no T: on a
 * cylinder the curvature of planes along the axis, K_rad = −ψ_ss/ψ, is zero while planes in the slice
 * have K_tan = 1/ψ², so K_rad/K_tan at the neck tends to 0 as it becomes cylindrical.
 *
 * ## Surgery (the cap construction)
 *
 * When a neck's radius falls to the threshold h (its curvature K_tan ≈ 1/h²), cut along the slice at the
 * neck, at arclength s_c where ψ = ψ_c and the slope is σ = ψ_s (≈ 0 at a minimum), and close each side
 * with a round cap whose radius and slope match: on the top piece, continuing past the cut by arclength u,
 *
 *     ψ(u) = ρ cos(α + u/ρ),   α = arcsin(−σ),   ρ = ψ_c / cos α,     0 ≤ u ≤ ρ(π/2 − α),
 *
 * so ψ and ψ_s are continuous across the cut and the cap ends in a smooth pole (ψ_s = −1 there). The
 * bottom piece is capped the same way by reflection. With σ = 0 this is exactly a round hemisphere of
 * radius ψ_c: Hamilton’s "cut the neck and glue in two caps". Each piece is resampled with `fromProfile`
 * (finely, regridded to crowd nodes into the small cap, then thinned to the original node count) and
 * keeps the flow time of the moment of surgery.
 *
 * A rotationally symmetric piece always has two poles, so topologically every piece is a 3-sphere; the
 * flow then shows each one becoming round as it shrinks away. Gluing pieces back is the connected sum,
 * and S³ # S³ = S³, so the original was a 3-sphere.
 *
 * ## The cigar
 *
 * Hamilton’s cigar is the plane with metric (dx² + dy²)/(1 + x² + y²). With r = |(x, y)| the distance
 * from the tip is s = asinh r and the circle of radius r has length 2π tanh s, so as a surface of
 * revolution ψ(s) = tanh s, with Gaussian curvature K = −ψ_ss/ψ = 2 sech² s = 2/(1 + r²). Under Ricci
 * flow the metric at time t is (dx² + dy²)/(e^{4t} + x² + y²): the same surface, pulled back by the
 * shrinking map (x, y) ↦ e^{−2t}(x, y). So the shape ψ(s) never changes (a steady soliton), while a
 * point at fixed coordinate r slides to arclength asinh(r e^{−2t}) from the tip. `cigarFlow` solves the
 * flow numerically to show this.
 */

import {
  advance,
  curvatureRatio,
  fromProfile,
  profile,
  regrid,
  type RicciState,
} from './ricci';

// ---------------------------------------------------------------------------------------------------
// Chains of bulbs

export interface ChainSpec {
  /** Radii of the bulbs, in order along the axis (each a round sphere's radius). */
  bulbs: readonly number[];
  /** Radius of each neck (one fewer than the bulbs), at most 0.5 × the smaller bulb beside it. */
  necks: readonly number[];
}

/** Each neck is the hyperboloid r² = w² + FLARE·(x − m)²; below ½ its scalar curvature is positive. */
const FLARE = 0.4;
/** The thickest neck allowed, as a fraction of the smaller bulb. */
export const MAX_NECK = 0.5;

/** Whether a chain makes sense: positive finite radii, each neck thinner than the bulbs beside it. */
export function validChain(spec: ChainSpec): boolean {
  const { bulbs, necks } = spec;
  if (bulbs.length < 1 || bulbs.length > 8 || necks.length !== bulbs.length - 1) return false;
  if (!bulbs.every((b) => Number.isFinite(b) && b > 0)) return false;
  return necks.every((w, j) => Number.isFinite(w) && w > 0 && w <= MAX_NECK * Math.min(bulbs[j], bulbs[j + 1]) + 1e-12);
}

/**
 * The meridian of a chain of bulbs (see the header): arclength s, radius r and height z along it, from
 * the top pole (beside bulb 0) to the bottom one (z falling). Null if the chain is not valid.
 */
export function chainProfile(spec: ChainSpec, samples = 3000): { s: number[]; r: number[]; z: number[] } | null {
  if (!validChain(spec) || !Number.isInteger(samples) || samples < 50) return null;
  const { bulbs, necks } = spec;
  // Pieces of q along the axis, with the tangency points between them.
  const pieces: ((x: number) => number)[] = [];
  const breaks: number[] = [];
  const touch = (R: number, w: number) => Math.sqrt((R * R - w * w) / (FLARE + FLARE * FLARE));
  let c = bulbs[0];
  for (let k = 0; ; k++) {
    const R = bulbs[k];
    const centre = c;
    pieces.push((x) => R * R - (x - centre) ** 2);
    if (k === bulbs.length - 1) break;
    const w = necks[k];
    const d1 = touch(R, w);
    const t1 = centre + FLARE * d1;
    const m = t1 + d1;
    pieces.push((x) => w * w + FLARE * (x - m) ** 2);
    const d2 = touch(bulbs[k + 1], w);
    const t2 = m + d2;
    breaks.push(t1, t2);
    c = t2 + FLARE * d2;
  }
  const end = c + bulbs[bulbs.length - 1];
  // Blend windows: a fifth of the shortest stretch between tangency points (or to a pole).
  const marks = [0, ...breaks, end];
  let shortest = Infinity;
  for (let k = 1; k < marks.length; k++) shortest = Math.min(shortest, marks[k] - marks[k - 1]);
  const delta = 0.2 * shortest;
  const smooth = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (10 + u * (-15 + 6 * u)));
  const q = (x: number): number => {
    let k = 0;
    while (k < breaks.length && x > breaks[k] + delta) k++;
    if (k < breaks.length && x > breaks[k] - delta) {
      const sigma = smooth((x - breaks[k] + delta) / (2 * delta));
      return (1 - sigma) * pieces[k](x) + sigma * pieces[k + 1](x);
    }
    return pieces[k](x);
  };
  // Samples crowded towards the poles, where r = √q has a square-root edge.
  const s = [0];
  const r = [0];
  const x = [0];
  for (let j = 1; j <= samples; j++) {
    const xx = end * (1 - Math.cos((Math.PI * j) / samples)) * 0.5;
    const rr = j === samples ? 0 : Math.sqrt(Math.max(0, q(xx)));
    s.push(s[j - 1] + Math.hypot(rr - r[j - 1], xx - x[j - 1]));
    r.push(rr);
    x.push(xx);
  }
  for (let j = 1; j < samples; j++) if (!(r[j] > 0)) return null;
  return { s, r, z: x.map((v) => end / 2 - v) };
}

/** A chain of bulbs as a Ricci-flow state on Sⁿ⁺¹ with N edges. Null for an invalid chain. */
export function chainState(n: number, spec: ChainSpec, N = 80): RicciState | null {
  const p = chainProfile(spec);
  return p ? fromProfile(n, p.s, p.r, N) : null;
}

// ---------------------------------------------------------------------------------------------------
// Necks

export interface Neck {
  /** Node index of the neck. */
  index: number;
  /** Arclength of the neck from the first pole (true metric). */
  s: number;
  /** Slice radius at the neck (true metric). */
  radius: number;
  /** The largest radius on each side (true metric). */
  bulbs: [number, number];
  /** radius ÷ the smaller bulb: small means a deep neck. */
  depth: number;
  /** Sectional curvature of planes inside the slice, (1 − ψ_s²)/ψ² ≈ 1/radius² (true metric). */
  kTan: number;
  /** Sectional curvature of planes along the meridian, −ψ_ss/ψ (true metric; negative at a neck). */
  kRad: number;
}

/**
 * Every neck, in order from the first pole: interior local minima of ψ, at least two nodes from either
 * pole, with a larger radius on both sides. Empty for a single bump.
 */
export function findNecks(state: RicciState): Neck[] {
  const { psi } = state;
  const N = psi.length - 1;
  const sc = state.scale;
  const left = new Float64Array(N + 1);
  const right = new Float64Array(N + 1);
  for (let i = 1; i <= N; i++) left[i] = Math.max(left[i - 1], psi[i]);
  for (let i = N - 1; i >= 0; i--) right[i] = Math.max(right[i + 1], psi[i]);
  let p: ReturnType<typeof profile> | null = null;
  const out: Neck[] = [];
  for (let i = 2; i < N - 1; i++) {
    if (!(psi[i] <= psi[i - 1] && psi[i] < psi[i + 1])) continue;
    if (!(left[i] > psi[i] * (1 + 1e-9) && right[i] > psi[i] * (1 + 1e-9))) continue;
    p ??= profile(state);
    const bulbs: [number, number] = [left[i] / sc, right[i] / sc];
    out.push({
      index: i,
      s: p.s[i] / sc,
      radius: psi[i] / sc,
      bulbs,
      depth: psi[i] / Math.min(left[i], right[i]),
      kTan: p.kTan[i] * sc * sc,
      kRad: p.kRad[i] * sc * sc,
    });
  }
  return out;
}

/** The deepest neck (smallest radius ÷ smaller bulb), or null. */
export function deepestNeck(state: RicciState): Neck | null {
  let best: Neck | null = null;
  for (const neck of findNecks(state)) if (!best || neck.depth < best.depth) best = neck;
  return best;
}

/**
 * Radius of the round cylinder Sⁿ × ℝ after Ricci flow for time t, starting from radius r0:
 * √(r0² − 2(n − 1)t). Null once it has pinched (and for bad input). For n = 1 the cylinder is flat and
 * keeps its radius.
 */
export function cylinderRadius(n: number, r0: number, t: number): number | null {
  if (!Number.isInteger(n) || n < 1 || !(r0 > 0) || !Number.isFinite(r0) || !Number.isFinite(t)) return null;
  const sq = r0 * r0 - 2 * (n - 1) * t;
  return sq > 0 ? Math.sqrt(sq) : null;
}

/**
 * The pinch time and rate read from the last two points (t, radius) of a neck's history, assuming the
 * neck shrinks like a cylinder from now on: ψ² falls at the measured rate, reaching 0 at T. Null if
 * there are not two increasing times or the neck is not shrinking.
 */
export function pinchEstimate(history: readonly (readonly [number, number])[]): { T: number; rate: number } | null {
  const k = history.length - 1;
  if (k < 1) return null;
  const [t1, r1] = history[k - 1];
  const [t2, r2] = history[k];
  if (!(t2 > t1) || !(r1 > 0) || !(r2 > 0)) return null;
  const rate = (r1 * r1 - r2 * r2) / (t2 - t1);
  if (!(rate > 0) || !Number.isFinite(rate)) return null;
  return { T: t2 + (r2 * r2) / rate, rate };
}

/**
 * The neck's radius ÷ the radius of the round cylinder Sⁿ × ℝ that pinches at the same time T:
 * radius / √(2(n − 1)(T − t)). Tends to 1 as a neckpinch forms. Null if t ≥ T or n < 2.
 */
export function cylinderRatio(n: number, radius: number, t: number, T: number): number | null {
  if (!(n >= 2) || !(T > t) || !(radius > 0) || !Number.isFinite(radius)) return null;
  return radius / Math.sqrt(2 * (n - 1) * (T - t));
}

// ---------------------------------------------------------------------------------------------------
// Surgery

/** Append a cap to a profile at its last point (slope σ there), as in the header. Returns new arrays. */
function capEnd(s: number[], r: number[], slope: number, samples = 48): { s: number[]; r: number[]; capStart: number } {
  const psiC = r[r.length - 1];
  const s0 = s[s.length - 1];
  const alpha = Math.asin(-slope);
  const rho = psiC / Math.cos(alpha);
  const uEnd = rho * (Math.PI / 2 - alpha);
  const outS = s.slice();
  const outR = r.slice();
  for (let k = 1; k <= samples; k++) {
    const u = (uEnd * k) / samples;
    outS.push(s0 + u);
    outR.push(k === samples ? 0 : rho * Math.cos(alpha + u / rho));
  }
  return { s: outS, r: outR, capStart: s0 };
}

/**
 * A state from a profile with nodes crowded where the curvature is large (a small cap would otherwise
 * fall between two nodes): resample finely, regrid, then keep every fourth node.
 */
function adaptedState(n: number, s: number[], r: number[], N: number): RicciState | null {
  const F = 4;
  const fine = fromProfile(n, s, r, N * F);
  if (!fine) return null;
  regrid(fine, 1);
  const psi = new Float64Array(N + 1);
  const len = new Float64Array(N);
  for (let j = 0; j <= N; j++) psi[j] = fine.psi[j * F];
  for (let j = 0; j < N; j++) {
    let l = 0;
    for (let k = 0; k < F; k++) l += fine.len[j * F + k];
    len[j] = l;
  }
  psi[0] = 0;
  psi[N] = 0;
  let max = 0;
  for (let j = 0; j <= N; j++) max = Math.max(max, psi[j]);
  for (let j = 1; j < N; j++) if (!(psi[j] > 0) || !Number.isFinite(psi[j])) return null;
  return { n, psi, len, t: 0, scale: 1, size0: max, steps: 0 };
}

export interface SurgeryResult {
  /** The piece containing the first (top) pole, then the piece containing the last pole. True metric, scale 1. */
  pieces: [RicciState, RicciState];
  /** Where the cut was, in the true metric of the state before surgery. */
  cut: { s: number; radius: number };
  /** Arclength in each piece at which its cap begins (the top piece's cap is at its end, the bottom's at its start). */
  capAt: [number, number];
}

/**
 * Cut the state along the slice at node `index` (normally a neck) and cap both sides (see the header).
 * The pieces keep the flow time and are in the true (unrescaled) metric. Null if the node is too near a
 * pole, the slope there is steep (|ψ_s| > 0.5: not a neck), or a piece cannot be built.
 */
export function surgery(state: RicciState, index: number, N = state.len.length): SurgeryResult | null {
  const total = state.len.length;
  if (!Number.isInteger(index) || index < 2 || index > total - 2) return null;
  const p = profile(state);
  const sc = state.scale;
  const slope = p.psiS[index];
  if (!(Math.abs(slope) <= 0.5)) return null;
  const s = Array.from(p.s, (v) => v / sc);
  const r = Array.from(state.psi, (v) => v / sc);
  // Top piece: nodes 0 … index, then a cap.
  const top = capEnd(s.slice(0, index + 1), r.slice(0, index + 1), slope);
  // Bottom piece: reverse nodes index … N (arclength from the far pole), cap, and reverse back.
  const L = s[total];
  const revS = [];
  const revR = [];
  for (let i = total; i >= index; i--) {
    revS.push(L - s[i]);
    revR.push(r[i]);
  }
  const bottomRev = capEnd(revS, revR, -slope);
  const Lb = bottomRev.s[bottomRev.s.length - 1];
  const bS = bottomRev.s.map((v) => Lb - v).reverse();
  const bR = bottomRev.r.slice().reverse();
  const a = adaptedState(state.n, top.s, top.r, N);
  const b = adaptedState(state.n, bS, bR, N);
  if (!a || !b) return null;
  a.t = state.t;
  b.t = state.t;
  return { pieces: [a, b], cut: { s: s[index], radius: r[index] }, capAt: [top.capStart, Lb - bottomRev.capStart] };
}

// ---------------------------------------------------------------------------------------------------
// Flow with surgery

export interface Piece {
  id: number;
  /** The piece it was cut from (null for the original). */
  parent: number | null;
  /** The two pieces it was cut into, once it has been cut. */
  children: [number, number] | null;
  state: RicciState;
  born: number;
  /** When it was cut or vanished (null while alive). */
  ended: number | null;
  status: 'alive' | 'cut' | 'vanished' | 'failed';
  /** Largest ÷ smallest sectional curvature when it vanished (1 is perfectly round). */
  roundness: number | null;
  /** Which end carries a surgery cap: the top end, the bottom end, both, or none (the original). */
  caps: { top: boolean; bottom: boolean };
  /** The meridian when the piece was born (true metric), for drawing. */
  birth: { s: number[]; r: number[] };
  /** The cap added by the surgery that made this piece: at its top or bottom end, starting at arclength `at` from the top pole. */
  newCap: { end: 'top' | 'bottom'; at: number } | null;
}

type SurgeryEventKind = 'surgery' | 'vanished' | 'failed';

export interface SurgeryEvent {
  time: number;
  kind: SurgeryEventKind;
  piece: number;
  /** For a surgery: the two new pieces and the neck radius at the cut. */
  children?: [number, number];
  radius?: number;
  /** For a vanishing: largest ÷ smallest sectional curvature at the end. */
  roundness?: number | null;
}

export interface SurgeryRun {
  pieces: Piece[];
  events: SurgeryEvent[];
  /** Surgery threshold: cut a neck when its radius falls to h. */
  h: number;
  /** A piece has vanished when its largest radius falls below this fraction of its size at birth. */
  extinctRatio: number;
  /** Solver steps taken so far, over all pieces. */
  steps: number;
  done: boolean;
}

/** Surgery happens only at a genuine neck: its radius at most this fraction of the smaller bulb beside it. */
const NECK_DEPTH = 0.5;
/** A vanished piece counts as round when its curvature ratio is below this. */
export const ROUND_RATIO = 1.25;

function birthProfile(state: RicciState): { s: number[]; r: number[] } {
  const p = profile(state);
  return { s: Array.from(p.s, (v) => v / state.scale), r: Array.from(state.psi, (v) => v / state.scale) };
}

/** Start a flow with surgery at threshold h from a state (copied). Null for a bad threshold. */
export function startSurgeryRun(initial: RicciState, h: number, extinctRatio = 0.03): SurgeryRun | null {
  if (!(h > 0) || !Number.isFinite(h) || !(extinctRatio > 0 && extinctRatio < 1)) return null;
  const state = { ...initial, psi: new Float64Array(initial.psi), len: new Float64Array(initial.len) };
  return {
    pieces: [
      {
        id: 0,
        parent: null,
        children: null,
        state,
        born: state.t,
        ended: null,
        status: 'alive',
        roundness: null,
        caps: { top: false, bottom: false },
        birth: birthProfile(state),
        newCap: null,
      },
    ],
    events: [],
    h,
    extinctRatio,
    steps: 0,
    done: false,
  };
}

/** The flow time shown for a run: the earliest clock among the pieces still alive (or the last event). */
export function runTime(run: SurgeryRun): number {
  let t = Infinity;
  for (const p of run.pieces) if (p.status === 'alive') t = Math.min(t, p.state.t);
  if (Number.isFinite(t)) return t;
  return run.events.length ? run.events[run.events.length - 1].time : 0;
}

/**
 * Advance a run by up to `budget` solver steps, always moving the piece that is furthest behind so all
 * clocks stay together, and stopping once every live piece has reached flow time `until`. A piece whose
 * neck has thinned to h is cut and capped; a piece that has shrunk away is recorded as vanished, with
 * its roundness. Returns the events that happened during the call.
 */
export function stepSurgeryRun(run: SurgeryRun, budget: number, until = Infinity): SurgeryEvent[] {
  const happened: SurgeryEvent[] = [];
  let used = 0;
  while (used < budget && !run.done) {
    let piece: Piece | null = null;
    for (const p of run.pieces) if (p.status === 'alive' && (!piece || p.state.t < piece.state.t)) piece = p;
    if (!piece) {
      run.done = true;
      break;
    }
    if (piece.state.t >= until) break;
    const s = piece.state;
    // A neck at the threshold: cut it.
    let target: Neck | null = null;
    let thinnest = Infinity;
    for (const neck of findNecks(s)) {
      thinnest = Math.min(thinnest, neck.radius);
      if (neck.radius <= run.h && neck.depth <= NECK_DEPTH && (!target || neck.radius < target.radius)) target = neck;
    }
    if (target) {
      const cut = surgery(s, target.index);
      const event: SurgeryEvent = cut
        ? { time: s.t, kind: 'surgery', piece: piece.id, children: [run.pieces.length, run.pieces.length + 1], radius: target.radius }
        : { time: s.t, kind: 'failed', piece: piece.id };
      piece.ended = s.t;
      if (cut) {
        piece.status = 'cut';
        piece.children = [run.pieces.length, run.pieces.length + 1];
        cut.pieces.forEach((state, k) =>
          run.pieces.push({
            id: run.pieces.length,
            parent: piece.id,
            children: null,
            state,
            born: s.t,
            ended: null,
            status: 'alive',
            roundness: null,
            caps: k === 0 ? { top: piece.caps.top, bottom: true } : { top: true, bottom: piece.caps.bottom },
            birth: birthProfile(state),
            newCap: k === 0 ? { end: 'bottom', at: cut.capAt[0] } : { end: 'top', at: cut.capAt[1] },
          })
        );
      } else piece.status = 'failed';
      run.events.push(event);
      happened.push(event);
      continue;
    }
    // Small chunks near the threshold, so the cut happens close to radius h.
    const chunk = thinnest < 3 * run.h ? 1 : 4;
    const before = s.steps;
    const status = advance(s, { maxSteps: chunk, neckRatio: 0, extinctRatio: run.extinctRatio });
    used += Math.max(1, s.steps - before);
    run.steps += Math.max(1, s.steps - before);
    if (status === 'extinct' || status === 'failed') {
      piece.ended = s.t;
      piece.status = status === 'extinct' ? 'vanished' : 'failed';
      const roundness = status === 'extinct' ? curvatureRatio(s) : null;
      piece.roundness = roundness;
      const event: SurgeryEvent =
        status === 'extinct' ? { time: s.t, kind: 'vanished', piece: piece.id, roundness } : { time: s.t, kind: 'failed', piece: piece.id };
      run.events.push(event);
      happened.push(event);
    }
  }
  if (!run.pieces.some((p) => p.status === 'alive')) run.done = true;
  return happened;
}

/** Run the flow with surgery to the end (or `maxSteps` in total). */
export function runWithSurgery(initial: RicciState, h: number, maxSteps = 400_000, extinctRatio = 0.03): SurgeryRun | null {
  const run = startSurgeryRun(initial, h, extinctRatio);
  if (!run) return null;
  while (!run.done && run.steps < maxSteps) stepSurgeryRun(run, 5000);
  return run;
}

/** What the run says about the original: the leaves, whether all vanished round, and the connected sum. */
export function runSummary(run: SurgeryRun): {
  surgeries: number;
  leaves: number[];
  allRound: boolean;
  finished: boolean;
  extinction: number | null;
} {
  const leaves = run.pieces.filter((p) => p.children === null).map((p) => p.id);
  const finished = run.done && run.pieces.every((p) => p.status === 'cut' || p.status === 'vanished');
  const allRound = finished && leaves.every((id) => {
    const r = run.pieces[id].roundness;
    return r !== null && r < ROUND_RATIO;
  });
  let extinction: number | null = null;
  if (finished) for (const id of leaves) extinction = Math.max(extinction ?? 0, run.pieces[id].ended ?? 0);
  return { surgeries: run.events.filter((e) => e.kind === 'surgery').length, leaves, allRound, finished, extinction };
}

// ---------------------------------------------------------------------------------------------------
// The cigar soliton

/** Radius of the cigar's circle at distance s from the tip: tanh s. */
export function cigarRadius(s: number): number {
  return Math.tanh(s);
}

/** Gaussian curvature of the cigar at distance s from the tip: 2 sech² s (= 2/(1 + r²)). */
export function cigarCurvature(s: number): number {
  const c = Math.cosh(s);
  return Number.isFinite(c) ? 2 / (c * c) : 0;
}

/**
 * Area of the disc of radius ρ about the cigar's tip: 2π ∫₀^ρ tanh s ds = 2π log cosh ρ. For large ρ it
 * grows like 2πρ, as on a cylinder, not like πρ² as in the plane: the cigar is collapsed at large
 * scales, the reason it cannot appear as a blow-up limit once Perelman's no-local-collapsing holds.
 */
export function cigarDiscArea(rho: number): number {
  if (!(rho >= 0) || !Number.isFinite(rho)) return NaN;
  // log cosh ρ = ρ + log((1 + e^{−2ρ})/2), stable for large ρ.
  return 2 * Math.PI * (rho + Math.log1p(Math.exp(-2 * rho)) - Math.LN2);
}

/** Exact distance from the tip, at time t, of the point at fixed coordinate radius r: asinh(r e^{−2t}). */
export function cigarMarker(r: number, t: number): number {
  return Math.asinh(r * Math.exp(-2 * t));
}

export interface CigarSnapshot {
  t: number;
  /** Fixed coordinate radius r of each node. */
  r: Float64Array;
  /** Distance from the tip of each node at this time (numerical). */
  s: Float64Array;
  /** Circle radius ψ at each node (numerical). */
  psi: Float64Array;
  /** Gaussian curvature −ψ_ss/ψ at each node (numerical; the tip from the odd fit). */
  k: Float64Array;
}

/**
 * Ricci flow of the cigar, solved numerically on the coordinate disc r ≤ R with N + 1 nodes at fixed
 * coordinates rᵢ = iR/N: ψ_t = ψ_ss and ℓ_t = (ψ_ss/ψ)ℓ for the circle radii ψ and edge lengths ℓ (the
 * n = 1 case of the equations in `ricci.ts`), Heun steps at a fifth of the diffusion limit, the tip a
 * smooth pole and the outer circle held at the exact solution. Snapshots at the requested times
 * (increasing, ≥ 0). Null for bad input.
 */
export function cigarFlow(times: readonly number[], R = 10, N = 80): CigarSnapshot[] | null {
  if (!(R > 0) || !Number.isInteger(N) || N < 8 || N > 2000) return null;
  for (let k = 0; k < times.length; k++) if (!(times[k] >= 0) || !Number.isFinite(times[k]) || (k > 0 && times[k] < times[k - 1])) return null;
  if (times.length && times[times.length - 1] > 5) return null;
  const r = new Float64Array(N + 1);
  for (let i = 0; i <= N; i++) r[i] = (R * i) / N;
  let psi = new Float64Array(N + 1);
  let len = new Float64Array(N);
  for (let i = 0; i <= N; i++) psi[i] = r[i] / Math.sqrt(1 + r[i] * r[i]);
  for (let i = 0; i < N; i++) len[i] = Math.asinh(r[i + 1]) - Math.asinh(r[i]);
  const exactPsi = (t: number) => R / Math.sqrt(Math.exp(4 * t) + R * R);
  // At time t the cigar is the unit cigar in the coordinate r e^{−2t}, so K = 2/(1 + r² e^{−4t}) and ψ_ss/ψ = −K.
  const exactRatio = (t: number) => -2 / (1 + R * R * Math.exp(-4 * t));

  const ratioAt = (p: Float64Array, l: Float64Array, t: number): Float64Array => {
    const out = new Float64Array(N + 1);
    for (let i = 1; i < N; i++) {
      const hm = l[i - 1];
      const hp = l[i];
      const pss = (2 * ((p[i + 1] - p[i]) / hp - (p[i] - p[i - 1]) / hm)) / (hm + hp);
      out[i] = pss / p[i];
    }
    // Tip: odd fit ψ ≈ a₁s + a₃s³ through the two nearest nodes; ψ_ss/ψ → 6a₃/a₁.
    const s1 = l[0];
    const s2 = l[0] + l[1];
    const a3 = (p[2] / s2 - p[1] / s1) / (s2 * s2 - s1 * s1);
    const a1 = p[1] / s1 - a3 * s1 * s1;
    out[0] = (6 * a3) / a1;
    out[N] = exactRatio(t);
    return out;
  };
  const rates = (p: Float64Array, l: Float64Array, t: number) => {
    const ratio = ratioAt(p, l, t);
    const dp = new Float64Array(N + 1);
    for (let i = 1; i < N; i++) dp[i] = ratio[i] * p[i];
    const dl = new Float64Array(N);
    for (let i = 0; i < N; i++) dl[i] = l[i] * 0.5 * (ratio[i] + ratio[i + 1]);
    return { dp, dl, ratio };
  };
  const snapshot = (t: number): CigarSnapshot => {
    const s = new Float64Array(N + 1);
    for (let i = 0; i < N; i++) s[i + 1] = s[i] + len[i];
    const ratio = ratioAt(psi, len, t);
    return { t, r: new Float64Array(r), s, psi: new Float64Array(psi), k: Float64Array.from(ratio, (v) => -v) };
  };

  const out: CigarSnapshot[] = [];
  let t = 0;
  for (const target of times) {
    while (t < target - 1e-12) {
      let minLen = Infinity;
      for (let i = 0; i < N; i++) minLen = Math.min(minLen, len[i]);
      const dt = Math.min(0.2 * minLen * minLen, target - t);
      const k1 = rates(psi, len, t);
      const p1 = psi.map((v, i) => v + dt * k1.dp[i]);
      const l1 = len.map((v, i) => v + dt * k1.dl[i]);
      p1[N] = exactPsi(t + dt);
      const k2 = rates(p1, l1, t + dt);
      const p2 = psi.map((v, i) => v + 0.5 * dt * (k1.dp[i] + k2.dp[i]));
      const l2 = len.map((v, i) => v + 0.5 * dt * (k1.dl[i] + k2.dl[i]));
      p2[0] = 0;
      p2[N] = exactPsi(t + dt);
      psi = p2;
      len = l2;
      t += dt;
      if (!psi.every(Number.isFinite) || !len.every((v) => v > 0 && Number.isFinite(v))) return null;
    }
    out.push(snapshot(t));
  }
  return out;
}
