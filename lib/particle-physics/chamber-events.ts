/**
 * Whole events in a bubble chamber: what enters, what it hits, what comes out, and what becomes of that.
 * Every particle is followed until it leaves the tank, stops, decays or is absorbed, and every meeting
 * point is written down with all that went in and all that came out.
 */

import { MASSES } from './constants';
import {
  add, atRest, bendRadius, bubbleDensity, boost, chargeOf, DENSITY, hardestBlow, inside, invariantMass, less, LIFETIME, LIGHT_SPEED,
  massOf, momentum, moving, SHORT_KAON, split, splitMomentum, step,
  type Kind, type Leg, type P3, type P4,
} from './bubble-chamber';

export type Rng = () => number;
/** Mulberry32: the same seed always gives the same event */
export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A new stream of chance for each particle, so that one with a different fate does not change the others */
const branch = (rng: Rng) => seeded(rng() * 4294967296);

export interface Body { kind: Kind; p: P4 }
export type Force = 'strong' | 'electromagnetic' | 'weak';
export interface Vertex { at: P3; t: number; force: Force; before: Body[]; after: Body[] }

type End = 'left' | 'stopped' | 'decayed' | 'met';
export interface Track { kind: Kind; legs: Leg[]; end: End; /** The vertex it came from, or −1 if it came in from outside */ from: number }
export interface ChamberEvent { field: number; tracks: Track[]; vertices: Vertex[] }

/** A photon rarely turns into a pair in so little hydrogen. Here this many do, so that there is something to see. */
const PAIRS = 0.55;
/** Blows that hand an electron at least this much leave a curl big enough to draw, GeV */
const KNOCK = 0.0015;
/** Such blows are drawn this many times as often as they happen, for the small curls they leave. Each still keeps energy and momentum. */
export const KNOCKS = 5;
/** A stopped particle may wait microseconds to decay. Nothing moves meanwhile, so the wait is cut to this, ns. */
const PATIENCE = 0.6;
const LONGEST = 0.6;

const anywhere = (rng: Rng): P3 => {
  const z = 2 * rng() - 1;
  const a = 2 * Math.PI * rng();
  const r = Math.sqrt(1 - z * z);
  return [r * Math.cos(a), r * Math.sin(a), z];
};
const unit = (p: P4): P3 => { const m = momentum(p) || 1; return [p[1] / m, p[2] / m, p[3] / m]; };
/** The direction at an angle to `u` whose cosine is c, turned round it at random */
function tilt(u: P3, c: number, rng: Rng): P3 {
  const side: P3 = Math.abs(u[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const v: P3 = [u[1] * side[2] - u[2] * side[1], u[2] * side[0] - u[0] * side[2], u[0] * side[1] - u[1] * side[0]];
  const n = Math.hypot(...v);
  const w: P3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const a = 2 * Math.PI * rng();
  const s = Math.sqrt(Math.max(0, 1 - c * c)) / n;
  return u.map((x, i) => c * x + s * (Math.cos(a) * v[i] + Math.sin(a) * w[i])) as P3;
}

/** Share out the energy of `total` among these masses evenly over all the ways it can be done */
function share(total: P4, masses: number[], rng: Rng): P4[] {
  const m = invariantMass(total);
  const spare = m - masses.reduce((a, b) => a + b, 0);
  if (spare <= 0) throw new Error('Not enough energy');
  // Draw many ways, each a chain of splits in two, and keep one with chance in proportion to its weight
  let best: number[] = [];
  let sum = 0;
  for (let i = 0; i < 60; i++) {
    const cuts = [0, ...masses.slice(2).map(() => rng()).sort((a, b) => a - b), 1];
    let below = masses[0];
    // The mass of the first two together, of the first three, and so on
    const chain = masses.slice(1).map((mass, j) => { below += mass; return below + spare * cuts[j + 1]; });
    const weight = chain.reduce((w, M, j) => w * splitMomentum(M, j ? chain[j - 1] : masses[0], masses[j + 1]), 1);
    sum += weight;
    if (rng() * sum < weight) best = chain;
  }
  const out: P4[] = [];
  let rest = total;
  for (let j = best.length - 1; j >= 0; j--) {
    const [one, others] = split(rest, masses[j + 1], j ? best[j - 1] : masses[0], anywhere(rng));
    out[j + 1] = one;
    rest = others;
  }
  out[0] = rest;
  return out;
}

const body = (kind: Kind, p: P4): Body => ({ kind, p });
const PROTON = atRest(massOf('p'));
const ELECTRON = atRest(MASSES.electron);

/** How a particle ends when its time is up: what it turns into, and by which force */
function decay(kind: Kind, p: P4, rng: Rng): { force: Force; after: Body[] } | null {
  const two = (a: Kind, b: Kind, force: Force = 'weak') => {
    const [x, y] = split(p, massOf(a), massOf(b), anywhere(rng));
    return { force, after: [body(a, x), body(b, y)] };
  };
  switch (kind) {
    case 'pi+': return two('mu+', 'nu_mu');
    case 'pi-': return two('mu-', 'anti-nu_mu');
    case 'pi0': return two('gamma', 'gamma', 'electromagnetic');
    // The two commonest ways of six, in their true proportion
    case 'K+': return rng() < 0.754 ? two('mu+', 'nu_mu') : two('pi+', 'pi0');
    case 'K0': return rng() < 0.692 ? two('pi+', 'pi-') : two('pi0', 'pi0');
    case 'Lambda': return rng() < 0.641 ? two('p', 'pi-') : two('n', 'pi0');
    case 'Sigma-': return two('n', 'pi-');
    case 'mu+': case 'mu-': {
      const m = massOf(kind);
      const e = MASSES.electron;
      const most = (m * m + e * e) / (2 * m);
      // Michel's spectrum, x²(3 − 2x), which favours fast electrons
      let x = 0;
      do { x = rng(); } while (rng() > x * x * (3 - 2 * x) || x * most <= e);
      const [out, pair] = split(p, e, Math.sqrt(Math.max(0, m * m + e * e - 2 * m * x * most)), anywhere(rng));
      const [a, b] = split(pair, 0, 0, anywhere(rng));
      return {
        force: 'weak',
        after: kind === 'mu-'
          ? [body('e-', out), body('anti-nu_e', a), body('nu_mu', b)]
          : [body('e+', out), body('nu_e', a), body('anti-nu_mu', b)],
      };
    }
    default: return null;
  }
}

/** Builds one event, following everything that comes out of every vertex */
export class Chamber implements ChamberEvent {
  tracks: Track[] = [];
  vertices: Vertex[] = [];
  constructor(readonly field: number, private rng: Rng) {}

  private meet(at: P3, t: number, force: Force, before: Body[], after: Body[], rng: Rng) {
    const from = this.vertices.push({ at, t, force, before, after }) - 1;
    for (const b of after) this.follow(b, at, t, from, branch(rng));
  }

  /** Follow a particle until something happens to it, or for `far` cm */
  private follow({ kind, p }: Body, at: P3, t: number, from: number, rng: Rng, far = Infinity): Leg {
    if (!chargeOf(kind)) return this.glide({ kind, p }, at, t, from, rng);
    const mass = massOf(kind);
    const life = LIFETIME[kind] ? -Math.log(1 - rng()) * LIFETIME[kind] : Infinity;
    let leg: Leg = { at, p, t, own: 0, s: 0 };
    const [knocks, ending] = [branch(rng), branch(rng)];
    const track: Track = { kind, legs: [leg], end: 'left', from };
    this.tracks.push(track);
    while (inside(leg.at)) {
      const before = leg;
      const next = step(kind, leg, this.field, Math.min(LONGEST, Math.max(1e-4, far - leg.s)));
      if (!next) {
        track.end = 'stopped';
        this.stop(kind, mass, leg, ending);
        break;
      }
      leg = next;
      track.legs.push(leg);
      if (leg.s >= far - 1e-3) { track.end = 'met'; break; }
      if (leg.own > life) {
        track.end = 'decayed';
        const d = decay(kind, leg.p, ending)!;
        this.meet(leg.at, leg.t, d.force, [body(kind, leg.p)], d.after, ending);
        break;
      }
      // Electrons knock others loose too. Those curls are left out.
      if (mass > MASSES.electron) leg = this.knock(kind, mass, before, leg, track, knocks);
    }
    return leg;
  }

  /** Now and then a particle hits an electron hard enough to give it a track of its own */
  private knock(kind: Kind, mass: number, before: Leg, leg: Leg, track: Track, rng: Rng): Leg {
    const p = momentum(leg.p);
    const most = hardestBlow(mass, p);
    if (most < KNOCK) return leg;
    const beta2 = (p / leg.p[0]) ** 2;
    const rate = ((KNOCKS * 0.307075e-3 * 0.99212 * DENSITY) / (2 * beta2)) * (1 / KNOCK - 1 / most);
    if (rng() > rate * (leg.s - before.s)) return leg;
    // As many as 1/T², cut off near the top
    const T = 1 / (1 / KNOCK - rng() * (1 / KNOCK - 1 / most));
    if (rng() > 1 - (beta2 * T) / most) return leg;
    const e = MASSES.electron;
    const pe = Math.sqrt(T * (T + 2 * e));
    const loose = moving(e, pe, tilt(unit(leg.p), (T * (leg.p[0] + e)) / (p * pe), rng));
    const after = less(add(leg.p, ELECTRON), loose);
    const from = this.vertices.push({
      at: leg.at, t: leg.t, force: 'electromagnetic', before: [body(kind, leg.p), body('e-', ELECTRON)], after: [body(kind, after), body('e-', loose)],
    }) - 1;
    this.follow(body('e-', loose), leg.at, leg.t, from, branch(rng));
    const on = { ...leg, p: after };
    track.legs[track.legs.length - 1] = on;
    return on;
  }

  private stop(kind: Kind, mass: number, leg: Leg, rng: Rng) {
    const rest = body(kind, atRest(mass));
    const t = leg.t + PATIENCE;
    if (kind === 'pi-') {
      // Drawn in by a proton, it turns it into a neutron
      const [n, gamma] = split(add(rest.p, PROTON), massOf('n'), 0, anywhere(rng));
      this.meet(leg.at, t, 'strong', [rest, body('p', PROTON)], [body('n', n), body('gamma', gamma)], rng);
    } else if (kind === 'e+') {
      const [a, b] = split(add(rest.p, ELECTRON), 0, 0, anywhere(rng));
      this.meet(leg.at, leg.t, 'electromagnetic', [rest, body('e-', ELECTRON)], [body('gamma', a), body('gamma', b)], rng);
    } else {
      const d = decay(kind, rest.p, rng);
      if (d) this.meet(leg.at, t, d.force, [rest], d.after, rng);
    }
  }

  /** Without a charge there is no bend and there are no bubbles */
  private glide({ kind, p }: Body, at: P3, t: number, from: number, rng: Rng): Leg {
    const u = unit(p);
    const beta = momentum(p) / p[0];
    const start: Leg = { at, p, t, own: 0, s: 0 };
    const along = (s: number): Leg => ({
      at: [at[0] + u[0] * s, at[1] + u[1] * s, at[2] + u[2] * s], p, t: t + s / (beta * LIGHT_SPEED), own: (s * massOf(kind)) / (Math.max(momentum(p), 1e-12) * LIGHT_SPEED), s,
    });
    // How far to the edge of the liquid
    let edge = 0;
    while (inside(along(edge + 0.5).at)) edge += 0.5;
    const track: Track = { kind, legs: [start], end: 'left', from };
    const life = kind === 'Lambda' ? LIFETIME.Lambda! : kind === 'K0' && rng() < 0.5 ? SHORT_KAON : kind === 'pi0' ? 0 : Infinity;
    const s = life === Infinity ? Infinity : (-Math.log(1 - rng()) * life * LIGHT_SPEED * momentum(p)) / massOf(kind);
    if (s < edge) {
      const leg = along(s);
      track.legs.push(leg);
      track.end = 'decayed';
      if (kind !== 'pi0') this.tracks.push(track);
      const d = decay(kind, p, rng)!;
      this.meet(leg.at, leg.t, d.force, [body(kind, p)], d.after, rng);
      return leg;
    }
    this.tracks.push(track);
    // Only photons that could make a pair with room to curl
    if (kind === 'gamma' && p[0] > 0.012 && edge > 12 && rng() < PAIRS) {
      const leg = along(4 + rng() * Math.min(34, edge - 10));
      track.legs.push(leg);
      track.end = 'met';
      this.pair(p, leg, rng);
      return leg;
    }
    track.legs.push(along(edge));
    return along(edge);
  }

  /** A photon passes a proton and turns into an electron and a positron. The proton takes up what is left over. */
  private pair(p: P4, leg: Leg, rng: Rng, evenly = false) {
    const total = add(p, PROTON);
    const e = MASSES.electron;
    const m = invariantMass(total);
    // Pairs are mostly light: as many as 1/mass²
    const top = Math.min(0.2 * p[0], 0.9 * (m - PROTON[0]));
    const light = 1 / Math.sqrt(1 / (4 * e * e) - rng() * (1 / (4 * e * e) - 1 / (top * top)));
    // The pair goes on the way the photon went
    const back: P4 = [total[0], -total[1], -total[2], -total[3]];
    const [pair, proton] = split(total, light, PROTON[0], unit(boost(p, back)));
    // The energy is split about evenly between them, or in any proportion
    const c = (evenly ? 0.3 : 0.92) * (2 * rng() - 1);
    const [plus, minus] = split(pair, e, e, tilt(unit(p), c, rng));
    this.meet(leg.at, leg.t, 'electromagnetic', [body('gamma', p), body('p', PROTON)], [body('e+', plus), body('e-', minus), body('p', proton)], rng);
  }

  /** Where a particle that passes through `at` along `u` came in from, by running it backwards */
  private entry(kind: Kind, p: number, at: P3, u: P3): Leg {
    let leg: Leg = { at, p: moving(massOf(kind), p, u), t: 0, own: 0, s: 0 };
    let before = leg;
    while (inside(leg.at)) { before = leg; leg = step(kind, leg, this.field, LONGEST, -1)!; }
    return before;
  }

  /** One of the beam goes straight through, by way of `at` */
  cross(kind: Kind, p: number, at: P3, u: P3, t = 0) {
    const from = this.entry(kind, p, at, u);
    this.follow(body(kind, from.p), from.at, t, -1, branch(this.rng));
  }

  /** One of the beam hits a proton at rest at `at`, and these come out */
  collide(kind: Kind, p: number, at: P3, u: P3, out: Kind[], t = 0) {
    const from = this.entry(kind, p, at, u);
    const end = this.follow(body(kind, from.p), from.at, t, -1, branch(this.rng), from.s);
    if (Math.hypot(end.at[0] - at[0], end.at[1] - at[1]) > 1) return; // it decayed on the way
    const shares = share(add(end.p, PROTON), out.map(massOf), this.rng);
    this.meet(end.at, end.t, 'strong', [body(kind, end.p), body('p', PROTON)], out.map((k, i) => body(k, shares[i])), this.rng);
  }

  /** A photon comes in along `u` and turns into a pair at `at` */
  convert(energy: number, at: P3, u: P3) {
    const p = moving(0, energy, u);
    const far = 40;
    const start: Leg = { at: [at[0] - u[0] * far, at[1] - u[1] * far, at[2] - u[2] * far], p, t: 0, own: 0, s: 0 };
    const leg: Leg = { at, p, t: far / LIGHT_SPEED, own: 0, s: far };
    this.tracks.push({ kind: 'gamma', legs: [start, leg], end: 'met', from: -1 });
    this.pair(p, leg, this.rng, true);
  }

  /** A photon comes in along `u` and knocks an electron loose at `at` (Compton scattering) */
  strike(energy: number, at: P3, u: P3, t = 0, cosine?: number) {
    const rng = this.rng;
    const e = MASSES.electron;
    let c = cosine ?? 0;
    if (cosine === undefined) {
      // Klein and Nishina's law for the angle
      for (;;) {
        c = 2 * rng() - 1;
        const f = 1 / (1 + (energy / e) * (1 - c));
        if (rng() * 2 < f * f * (f + 1 / f - 1 + c * c)) break;
      }
    }
    const gamma = moving(0, energy, u);
    const after = moving(0, energy / (1 + (energy / e) * (1 - c)), tilt(u, c, rng));
    this.meet(at, t, 'electromagnetic', [body('gamma', gamma), body('e-', ELECTRON)], [body('gamma', after), body('e-', less(add(gamma, ELECTRON), after))], rng);
  }
}

/** The state of a track `s` cm along it */
export function legAt({ legs }: Track, s: number): Leg {
  let [a, b] = [0, legs.length - 1];
  while (b - a > 1) { const m = (a + b) >> 1; if (legs[m].s <= s) a = m; else b = m; }
  return legs[a];
}

/**
 * Where bubbles form along a track, as distances from its start: more densely where the particle is slow.
 * The gaps vary, though less than by pure chance, so that a thread can be followed by eye.
 */
export function string(track: Track, perCm: number, rng: Rng): number[] {
  if (!chargeOf(track.kind)) return [];
  const gap = () => -Math.log((1 - rng()) * (1 - rng()) * (1 - rng())) / 3;
  const out: number[] = [];
  let due = gap();
  for (let i = 1; i < track.legs.length; i++) {
    const [a, b] = [track.legs[i - 1], track.legs[i]];
    const rate = perCm * bubbleDensity(momentum(a.p) / a.p[0]);
    let left = (b.s - a.s) * rate;
    let s = a.s;
    while (due < left) { left -= due; s += due / rate; out.push(s); due = gap(); }
    due -= left;
  }
  return out;
}

/** Radius of the bend at one point of a track, cm */
export const radiusAt = (leg: Leg, field: number) => bendRadius(Math.hypot(leg.p[1], leg.p[2]), field);
