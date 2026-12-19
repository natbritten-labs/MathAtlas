import { describe, expect, it } from 'vitest';
import { COUNTING_MODELS, DEVICES, DICE_EVENTS, countOutcomes, largestGap, normalise, rollInto } from '@/lib/probability/chance';
import {
  lazyHostSwitchGivenOpened,
  montyExact,
  playMonty,
  randomFamily,
  twoChildrenExact,
  type HostKind,
  type Protocol,
} from '@/lib/probability/conditional';
import { mulberry32 } from '@/lib/probability/random';

describe('frequencies and sample spaces', () => {
  it('frequencies settle on the probabilities', () => {
    const rng = mulberry32(3);
    for (const d of DEVICES) {
      const counts = new Array(d.faces.length).fill(0);
      rollInto(rng, d.probs, counts, 200);
      const early = largestGap(counts, d.probs);
      rollInto(rng, d.probs, counts, 100_000);
      expect(largestGap(counts, d.probs), d.id).toBeLessThan(0.01);
      expect(early).toBeGreaterThan(0);
    }
  });

  it('counts two-dice events', () => {
    const count = (id: string) => countOutcomes(DICE_EVENTS.find((e) => e.id === id)!.test);
    expect(count('sum7')).toBe(6);
    expect(count('doubles')).toBe(6);
    expect(count('six')).toBe(11);
    expect(count('sum10')).toBe(6);
    expect(count('gap')).toBe(20);
  });

  it('normalises weights, falling back to uniform', () => {
    expect(normalise([1, 3])).toEqual([0.25, 0.75]);
    expect(normalise([0, -2, NaN])).toEqual([1 / 3, 1 / 3, 1 / 3]);
  });

  it('the equally likely model matches simulation and the naive one does not', () => {
    const rng = mulberry32(11);
    for (const m of COUNTING_MODELS) {
      let hits = 0;
      for (let i = 0; i < 40_000; i++) if (m.trial(rng)) hits++;
      const freq = hits / 40_000;
      expect(Math.abs(freq - m.correct.favourable / m.correct.outcomes.length), m.id).toBeLessThan(0.01);
      expect(Math.abs(freq - m.naive.favourable / m.naive.outcomes.length), m.id).toBeGreaterThan(0.05);
    }
  });
});

describe('Monty Hall', () => {
  const simulate = (kind: HostKind, doors: number, opens: number, games = 60_000) => {
    const rng = mulberry32(doors * 10 + opens);
    let counted = 0;
    let stay = 0;
    let swap = 0;
    for (let i = 0; i < games; i++) {
      const g = playMonty(rng, kind, doors, opens);
      if (g.void || !g.offered) continue;
      counted++;
      if (g.pick === g.car) stay++;
      if (g.switchTo === g.car) swap++;
    }
    return { stay: stay / counted, swap: swap / counted };
  };

  it('switching wins 2/3 with the classic host', () => {
    expect(montyExact('knows')).toEqual({ stay: 1 / 3, swap: 2 / 3 });
    const s = simulate('knows', 3, 1);
    expect(Math.abs(s.swap - 2 / 3)).toBeLessThan(0.01);
  });

  it('an ignorant host makes it 1/2, a hostile host 0', () => {
    expect(montyExact('ignorant')).toEqual({ stay: 0.5, swap: 0.5 });
    expect(Math.abs(simulate('ignorant', 3, 1).swap - 0.5)).toBeLessThan(0.012);
    expect(simulate('hostile', 3, 1).swap).toBe(0);
  });

  it('matches the exact values for more doors', () => {
    for (const kind of ['knows', 'lazy', 'ignorant'] as HostKind[])
      for (const [doors, opens] of [
        [5, 1],
        [5, 3],
        [10, 8],
      ]) {
        const e = montyExact(kind, doors, opens);
        const s = simulate(kind, doors, opens);
        expect(Math.abs(s.swap - e.swap), `${kind} ${doors} ${opens}`).toBeLessThan(0.015);
        expect(Math.abs(s.stay - e.stay), `${kind} ${doors} ${opens}`).toBeLessThan(0.015);
      }
  });

  it('the lazy host gives information through which door he opens', () => {
    expect(lazyHostSwitchGivenOpened(0, 1)).toBeCloseTo(0.5, 12);
    expect(lazyHostSwitchGivenOpened(0, 2)).toBe(1);
    const rng = mulberry32(9);
    let n = 0;
    let wins = 0;
    for (let i = 0; i < 60_000; i++) {
      const g = playMonty(rng, 'lazy', 3, 1, 0);
      if (g.opened[0] !== 1) continue;
      n++;
      if (g.switchTo === g.car) wins++;
    }
    expect(Math.abs(wins / n - 0.5)).toBeLessThan(0.015);
  });
});

describe('two children', () => {
  it('gives 1/3, 1/2, 1/2 and 13/27', () => {
    expect(twoChildrenExact('any-boy').probability).toBeCloseTo(1 / 3, 12);
    expect(twoChildrenExact('older-boy').probability).toBeCloseTo(1 / 2, 12);
    expect(twoChildrenExact('met-one').probability).toBeCloseTo(1 / 2, 12);
    expect(twoChildrenExact('tuesday-boy').probability).toBeCloseTo(13 / 27, 12);
  });

  it('agrees with simulated families', () => {
    for (const protocol of ['any-boy', 'met-one', 'tuesday-boy'] as Protocol[]) {
      const rng = mulberry32(protocol.length);
      let passed = 0;
      let both = 0;
      for (let i = 0; i < 200_000; i++) {
        const f = randomFamily(rng, protocol);
        if (!f.passes) continue;
        passed++;
        if (f.family[0].boy && f.family[1].boy) both++;
      }
      expect(Math.abs(both / passed - twoChildrenExact(protocol).probability), protocol).toBeLessThan(0.015);
    }
  });
});
