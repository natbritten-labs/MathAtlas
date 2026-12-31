import { Chamber, seeded, type ChamberEvent, type Rng } from '@/lib/particle-physics/chamber-events';
import { chargeOf, TANK, type Kind, type P3 } from '@/lib/particle-physics/bubble-chamber';

export type Type = 'electron' | 'pair' | 'vees' | 'spray' | 'kink';
/** Everything needed to make an event again, perhaps in another field */
export interface Spec { type: Type; at: P3; seed: number }

const ALONG: P3 = [1, 0, 0];
/** What comes out when a pion of this momentum (GeV/c) meets a proton */
const REACTIONS: Record<'vees' | 'spray' | 'kink', [number, Kind[]]> = {
  spray: [6, ['p', 'pi-', 'pi-', 'pi-', 'pi+', 'pi+', 'pi0', 'pi0']],
  vees: [1.6, ['K0', 'Lambda']],
  kink: [1.9, ['K+', 'Sigma-']],
};

const between = (rng: Rng, a: number, b: number) => a + (b - a) * rng();

/** The event itself. For the wide views, `beam` more pions pass by and stray photons knock a few electrons loose. */
export function make({ type, at, seed }: Spec, field: number, beam = 0): ChamberEvent {
  const chamber = new Chamber(field, seeded(seed));
  if (type === 'electron') chamber.strike(0.105, at, ALONG, 0, -1);
  else if (type === 'pair') chamber.convert(0.11, at, ALONG);
  else chamber.collide('pi-', REACTIONS[type][0], at, ALONG, REACTIONS[type][1]);
  const rng = seeded(seed + 77);
  for (let i = 0; i < beam; i++) {
    // Spread across the tank, clear of the one that hits
    const side = i % 2 ? 1 : -1;
    const y = at[1] + side * between(rng, 3 + 9 * (i >> 1), 12 + 9 * (i >> 1));
    const slant = between(rng, -0.045, 0.045);
    if (Math.abs(y) < 0.7 * TANK.radius) chamber.cross('pi-', type === 'spray' ? 6 : 1.9, [0, y, between(rng, -27, 25)], [Math.cos(slant), Math.sin(slant), 0], between(rng, 0, 3));
  }
  for (let i = 0; i < beam - 1; i++) {
    const a = between(rng, 0, 2 * Math.PI);
    const r = TANK.radius * Math.sqrt(between(rng, 0.05, 0.8));
    const d = between(rng, 0, 2 * Math.PI);
    chamber.strike(0.012 + 0.03 * rng() ** 2, [r * Math.cos(a), r * Math.sin(a), between(rng, -24, 20)], [Math.cos(d), Math.sin(d), 0], between(rng, 0, 5));
  }
  return chamber;
}

/** How much there is to see: long tracks count, up to a point */
const worth = (e: ChamberEvent) => e.tracks.reduce((sum, t) => sum + (chargeOf(t.kind) ? Math.min(160, t.legs[t.legs.length - 1].s) : 0), 0);

/** Neutral particles that crossed a gap and then left two tracks */
export const vees = (e: ChamberEvent) => e.tracks.filter((t) => (t.kind === 'Lambda' || t.kind === 'K0') && t.end === 'decayed'
  && t.legs[1].s > 2.5 && e.vertices.some((v) => v.before.length === 1 && v.before[0].p === t.legs[1].p && v.after.every((b) => chargeOf(b.kind))));

/** A sigma that went far enough for its kink to show */
const kinked = (e: ChamberEvent) => e.tracks.some((t) => t.kind === 'Sigma-' && t.end === 'decayed' && t.legs[t.legs.length - 1].s > 3);

/** The richest of a few throws of the dice */
export function choose(type: Type, at: P3, rng: Rng, field: number): Spec {
  let best: Spec = { type, at, seed: 1 };
  let most = -1;
  for (let i = 0; i < (type === 'vees' || type === 'kink' ? 14 : 6); i++) {
    const spec = { type, at, seed: Math.floor(rng() * 1e9) };
    const e = make(spec, field);
    const value = worth(e) + (type === 'vees' ? 1000 * vees(e).length : 0) + (type === 'kink' && kinked(e) ? 1000 : 0);
    if (value > most) { most = value; best = spec; }
  }
  return best;
}
