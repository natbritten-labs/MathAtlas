import { describe, expect, it } from 'vitest';
import {
  add, baryonNumberOf, bendRadius, chargeOf, DENSITY, energyLoss, invariantMass, leptonNumberOf, massOf, momentum, moving, RADIATION_LENGTH, step, strangenessOf,
  type Kind, type Leg, type P4,
} from '@/lib/particle-physics/bubble-chamber';
import { Chamber, KNOCKS, seeded, string, type ChamberEvent, type Track } from '@/lib/particle-physics/chamber-events';
import { checkConservation } from '@/lib/particle-physics/conservation';
import { make, vees, type Type } from '@/components/ParticlePhysics/Room/events';

/** Charge, baryon number, lepton number and mass in GeV, written out from the Particle Data Group's tables */
const TABLE: Record<Kind, [number, number, number, number]> = {
  gamma: [0, 0, 0, 0], 'e-': [-1, 0, 1, 0.000511], 'e+': [1, 0, -1, 0.000511], 'mu-': [-1, 0, 1, 0.10566], 'mu+': [1, 0, -1, 0.10566],
  nu_e: [0, 0, 1, 0], 'anti-nu_e': [0, 0, -1, 0], nu_mu: [0, 0, 1, 0], 'anti-nu_mu': [0, 0, -1, 0],
  'pi+': [1, 0, 0, 0.13957], 'pi-': [-1, 0, 0, 0.13957], pi0: [0, 0, 0, 0.134977], 'K+': [1, 0, 0, 0.493677], K0: [0, 0, 0, 0.497611],
  p: [1, 1, 0, 0.938272], n: [0, 1, 0, 0.939565], Lambda: [0, 1, 0, 1.115683], 'Sigma-': [-1, 1, 0, 1.197449],
};
const TYPES: Type[] = ['electron', 'pair', 'vees', 'spray', 'kink'];
const events = (type: Type, n: number, field = 2) => Array.from({ length: n }, (_, i) => make({ type, at: [-24, -2, 0], seed: 100 + i }, field, 3));
const all = TYPES.flatMap((type) => events(type, 25));
const total = (list: { p: P4 }[]) => list.reduce<P4>((sum, b) => add(sum, b.p), [0, 0, 0, 0]);
const last = (t: Track) => t.legs[t.legs.length - 1];
/** The bodies that came from the decay of a track */
const daughters = (e: ChamberEvent, t: Track) => e.vertices.find((v) => v.before.length === 1 && v.at === last(t).at)?.after ?? [];

describe('the particles', () => {
  it('get the right numbers from the quarks they are made of', () => {
    for (const [kind, [charge, baryon, lepton, mass]] of Object.entries(TABLE) as [Kind, number[]][]) {
      expect([chargeOf(kind), baryonNumberOf(kind), leptonNumberOf(kind)]).toEqual([charge, baryon, lepton]);
      expect(massOf(kind)).toBeCloseTo(mass, 5);
    }
  });
});

describe('every meeting point in the chamber', () => {
  const vertices = all.flatMap((e) => e.vertices);
  it('keeps energy and momentum', () => {
    expect(vertices.length).toBeGreaterThan(1000);
    for (const v of vertices) {
      const [a, b] = [total(v.before), total(v.after)];
      a.forEach((x, i) => expect(Math.abs(x - b[i])).toBeLessThan(1e-9 * Math.max(1, a[0])));
    }
  });
  it('keeps charge, baryon number and lepton number, and strangeness except in weak decays', () => {
    for (const v of vertices) {
      const sum = (list: { kind: Kind }[], i: number) => list.reduce((s, b) => s + TABLE[b.kind][i], 0);
      for (const i of [0, 1, 2]) expect(sum(v.after, i)).toBe(sum(v.before, i));
      const strange = (list: { kind: Kind }[]) => list.reduce((s, b) => s + strangenessOf(b.kind), 0);
      expect(Math.abs(strange(v.after) - strange(v.before))).toBeLessThanOrEqual(v.force === 'weak' ? 1 : 0);
    }
  });
  it('has every particle on its mass shell', () => {
    for (const { kind, p } of vertices.flatMap((v) => [...v.before, ...v.after])) {
      // As a difference of squares, which is what rounding disturbs
      expect(Math.abs(p[0] ** 2 - momentum(p) ** 2 - TABLE[kind][3] ** 2)).toBeLessThan(2e-6 + 1e-9 * p[0] ** 2);
    }
  });
  it('agrees with the checker in the lesson on conservation laws', () => {
    expect(checkConservation(['photon'], ['electron', 'positron']).conserved).toBe(true);
    expect(checkConservation(['muon'], ['electron', 'electron-antineutrino', 'muon-neutrino'], true).conserved).toBe(true);
  });
});

describe('decays', () => {
  it('gives each V the mass of the particle that made it, from its two tracks alone', () => {
    let seen = 0;
    for (const e of events('vees', 120)) {
      for (const t of vees(e)) {
        seen++;
        const from = e.vertices.findIndex((v) => v.at === last(t).at);
        const pair = e.tracks.filter((d) => d.from === from).map((d) => ({ p: d.legs[0].p }));
        expect(pair).toHaveLength(2);
        expect(invariantMass(total(pair))).toBeCloseTo(TABLE[t.kind][3], 5);
      }
    }
    expect(seen).toBeGreaterThan(30);
  });
  it('gives a lambda, a neutral kaon and a sigma their known lifetimes', () => {
    const own: Partial<Record<Kind, number[]>> = {};
    // One at a time, since hundreds of whole events fill the memory
    for (let i = 0; i < 900; i++) {
      const e = make({ type: i < 500 ? 'vees' : 'kink', at: [-24, -2, 0], seed: 100 + (i < 500 ? i : i - 500) }, 2, 3);
      for (const t of e.tracks) if (t.end === 'decayed') (own[t.kind] ??= []).push(last(t).own);
    }
    const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
    // Lifetimes in ns. The mean of n decays is uncertain by one part in the root of n, here about 5%.
    expect(mean(own.Lambda!) / 0.263).toBeGreaterThan(0.84);
    expect(mean(own.Lambda!) / 0.263).toBeLessThan(1.16);
    expect(mean(own.K0!) / 0.0895).toBeGreaterThan(0.8);
    expect(mean(own.K0!) / 0.0895).toBeLessThan(1.2);
    expect(mean(own['Sigma-']!) / 0.148).toBeGreaterThan(0.84);
    expect(mean(own['Sigma-']!) / 0.148).toBeLessThan(1.16);
  }, 30000);
  it('sends a muon from a stopped pion about 1.1 cm, at 29.8 MeV/c, and its electron out with up to 52.8 MeV', () => {
    let muons = 0;
    for (const e of events('spray', 120)) {
      for (const t of e.tracks) {
        const v = e.vertices[t.from];
        if (!t.kind.startsWith('mu') || momentum(v.before[0].p) > 0) continue;
        expect(momentum(t.legs[0].p)).toBeCloseTo(0.02979, 4);
        if (t.end !== 'stopped') continue;
        muons++;
        expect(last(t).s).toBeGreaterThan(0.95);
        expect(last(t).s).toBeLessThan(1.25);
        const [out] = e.vertices.find((w) => w.at === last(t).at)!.after;
        expect(out.p[0]).toBeLessThanOrEqual(0.05284);
      }
    }
    expect(muons).toBeGreaterThan(5);
  }, 30000);
  it('sends out the products of a lambda at rest with 101 MeV/c, and of a neutral kaon with 206', () => {
    for (const e of events('vees', 60)) {
      for (const t of vees(e)) {
        const [a, b] = daughters(e, t);
        // (E₁E₂ − p₁·p₂)² − m₁²m₂² = (p* M)²
        const dot = a.p[0] * b.p[0] - a.p[1] * b.p[1] - a.p[2] * b.p[2] - a.p[3] * b.p[3];
        const p = Math.sqrt(dot ** 2 - (TABLE[a.kind][3] * TABLE[b.kind][3]) ** 2) / TABLE[t.kind][3];
        expect(p).toBeCloseTo(t.kind === 'Lambda' ? 0.1006 : 0.206, 3);
      }
    }
  });
});

describe('a path through the liquid', () => {
  const start = (kind: Kind, p: number): Leg => ({ at: [0, 0, 0], p: moving(massOf(kind), p, [1, 0, 0]), t: 0, own: 0, s: 0 });
  const go = (kind: Kind, p: number, field: number, n: number, longest = 0.5) => {
    const legs = [start(kind, p)];
    for (let i = 0; i < n; i++) legs.push(step(kind, legs[i], field, longest)!);
    return legs;
  };
  it('has the radius p / 0.3B, measured from the track itself', () => {
    for (const [kind, p, field] of [['pi-', 0.6, 2], ['p', 1, 1], ['e+', 0.08, 3], ['mu-', 0.4, 2]] as [Kind, number, number][]) {
      const legs = go(kind, p, field, 40, 0.2);
      const [a, b, c] = [legs[0].at, legs[20].at, legs[40].at];
      const d = (u: readonly number[], v: readonly number[]) => Math.hypot(u[0] - v[0], u[1] - v[1]);
      const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
      const radius = (d(a, b) * d(b, c) * d(a, c)) / (4 * area);
      expect(radius / ((100 * momentum(legs[20].p)) / (0.3 * field))).toBeCloseTo(1, 1);
      expect(radius / bendRadius(momentum(legs[20].p), field)).toBeGreaterThan(0.99);
      expect(radius / bendRadius(momentum(legs[20].p), field)).toBeLessThan(1.01);
      // The field points at the eye: positive clockwise, negative anticlockwise
      expect(Math.sign(c[1])).toBe(kind === 'p' || kind === 'e+' ? -1 : 1);
    }
  });
  it('is straight without a field', () => {
    for (const leg of go('pi-', 0.5, 0, 50)) expect(Math.abs(leg.at[1])).toBeLessThan(1e-9);
  });
  it('ends where it began when run backwards', () => {
    let leg = go('pi+', 0.4, 2, 80)[80];
    for (let i = 0; i < 80; i++) leg = step('pi+', leg, 2, 0.5, -1)!;
    expect(Math.hypot(...leg.at)).toBeLessThan(0.02);
    expect(momentum(leg.p)).toBeCloseTo(0.4, 4);
  });
  it('loses energy as the Particle Data Group tabulates for liquid hydrogen', () => {
    // The least loss for a muon is 4.034 MeV cm²/g
    const least = Math.min(...Array.from({ length: 200 }, (_, i) => energyLoss('mu-', 0.15 + 0.005 * i))) * 1000;
    expect(least).toBeCloseTo(4.034, 1);
    // An electron loses as much by radiation as by collisions near 278 MeV
    const hits = energyLoss('e-', 0.278) - 0.278 / RADIATION_LENGTH;
    expect((hits * RADIATION_LENGTH) / 0.278).toBeGreaterThan(0.85);
    expect((hits * RADIATION_LENGTH) / 0.278).toBeLessThan(1.15);
  });
  it('stops a particle where the energy it lost adds up to all it had', () => {
    for (const [kind, p] of [['p', 0.3], ['pi+', 0.08], ['e-', 0.03]] as [Kind, number][]) {
      let leg: Leg | null = start(kind, p);
      let lost = 0;
      let end = leg;
      while (leg) {
        end = leg;
        leg = step(kind, leg, 2, 0.05);
        if (leg) lost += energyLoss(kind, (momentum(end.p) + momentum(leg.p)) / 2) * DENSITY * (leg.s - end.s);
      }
      expect(lost / (start(kind, p).p[0] - massOf(kind))).toBeCloseTo(1, 1);
    }
  });
});

describe('electrons knocked loose', () => {
  it('come as many times as often as we say, and as 1/T²', () => {
    let length = 0;
    const energies: number[] = [];
    for (let i = 0; i < 400; i++) {
      const tank = new Chamber(2, seeded(900 + i));
      tank.cross('pi-', 6, [0, 0, 0], [1, 0, 0]);
      length += last(tank.tracks[0]).s;
      for (const v of tank.vertices) if (v.before[0].kind === 'pi-' && v.after.length === 2 && v.after[1].kind === 'e-') energies.push(v.after[1].p[0] - 0.000510999);
    }
    // Half of 0.307 MeV cm²/g, times Z/A and the density, over T, for all blows harder than T
    const real = (T: number) => (0.000153538 * 0.992 * DENSITY) / T * length;
    for (const T of [0.0015, 0.004]) {
      const seen = energies.filter((e) => e > T).length / real(T);
      expect(seen / KNOCKS).toBeGreaterThan(0.88);
      expect(seen / KNOCKS).toBeLessThan(1.12);
    }
  });
});

describe('bubbles', () => {
  it('lie more thickly on a slow particle, as 1/β²', () => {
    const track = (kind: Kind, p: number): Track => {
      const legs: Leg[] = [{ at: [0, 0, 0], p: moving(massOf(kind), p, [1, 0, 0]), t: 0, own: 0, s: 0 }];
      for (let s = 1; s <= 400; s++) legs.push({ ...legs[0], s });
      return { kind, legs, end: 'left', from: -1 };
    };
    const slow = string(track('p', 0.6), 2, seeded(1)).length;
    const fast = string(track('pi-', 6), 2, seeded(2)).length;
    const beta = 0.6 / Math.hypot(0.6, 0.938272);
    expect(fast / 800).toBeCloseTo(1, 1);
    expect((slow / fast) * beta ** 2).toBeCloseTo(1, 1);
    expect(string(track('gamma', 1), 2, seeded(3))).toHaveLength(0);
  });
});

describe('the opening', () => {
  it('shows what its words say', () => {
    const first = make({ type: 'electron', at: [-8, -17, 0], seed: 3 }, 2).tracks.find((t) => t.kind === 'e-')!;
    expect(first.end).toBe('stopped');
    expect(vees(make({ type: 'vees', at: [-26, -2, 0], seed: 48 }, 2))).toHaveLength(1);
    const spray = make({ type: 'spray', at: [-24, -2, 0], seed: 51 }, 2).vertices.find((v) => v.after.length > 4)!;
    expect(spray.after.filter((b) => b.kind.startsWith('pi'))).toHaveLength(7);
    expect(spray.after.filter((b) => b.kind === 'pi0')).toHaveLength(2);
  });
});
