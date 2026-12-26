import { burning, burnOut, soup } from '@/lib/cellular-automata/census';
import { describe, expect, it } from 'vitest';
import { Ant, HIGHWAY, LONGER, Rounds, TEN_SQUARES } from '@/lib/cellular-automata/ant';
import { brokenWave, litCells, newSheet, stepSheet } from '@/lib/cellular-automata/media';
import { STORED_FLOWS } from '@/lib/cellular-automata/stored-flows';
import { packFlow, readFlow, STORED, TUNNEL, TunnelRunner, type Shape } from '@/lib/cellular-automata/wind-tunnel';

const side = (shape: Shape, speed: number, frames: number): number[] => {
  const t = new TunnelRunner(speed, shape, 3, true);
  return Array.from({ length: frames }, () => {
    const f = t.run(14);
    let v = 0;
    for (let j = 12; j < 28; j++) v += f.vy[j * f.across + 48] / 16;
    return v;
  });
};

describe('the wind tunnel’s stored flows', () => {
  it('come from a long run and have a value for every place', () => {
    for (const f of Object.values(STORED_FLOWS)) {
      expect(f.step).toBe(9800);
      expect(atob(f.bytes)).toHaveLength(STORED.across * STORED.down * 3);
    }
  });
  it('survive packing', () => {
    const t = new TunnelRunner(0.35, 'disc', 1);
    t.run(14);
    const read = readFlow(packFlow(t.t));
    const [ux, uy, dense] = read(TUNNEL.width - 40, 40);
    expect(ux).toBeGreaterThan(0.2);
    expect(ux).toBeLessThan(0.5);
    expect(Math.abs(uy)).toBeLessThan(0.1);
    expect(dense).toBeGreaterThan(0.85);
    expect(dense).toBeLessThan(1.15);
  });
  it('carry on as a swinging wake behind the disc', () => {
    const v = side('disc', 0.35, 110);
    expect(Math.max(...v)).toBeGreaterThan(0.12);
    expect(Math.min(...v)).toBeLessThan(-0.12);
  }, 60_000);
  it('bend the wind downwards behind the wing', () => {
    const v = side('wing', 0.35, 40);
    expect(v.reduce((a, b) => a + b, 0) / v.length).toBeGreaterThan(0.03);
  }, 60_000);
});

describe('Langton’s ant from the ten squares', () => {
  it('makes each round 256 steps longer than the one before last', () => {
    const ant = new Ant(TEN_SQUARES);
    const rounds = new Rounds(ant);
    while (ant.steps < 300_000) {
      ant.step(1);
      rounds.look(ant);
    }
    const s = rounds.steps.slice(10);
    expect(s.length).toBeGreaterThan(30);
    s.slice(2).forEach((n, i) => expect(n - s[i]).toBe(LONGER));
  });
  it('reaches the road when any one of the ten is taken away', () => {
    TEN_SQUARES.forEach((_, out) => {
      const ant = new Ant(TEN_SQUARES.filter((__, i) => i !== out));
      while (ant.steps < 40_000 && ant.matching < HIGHWAY) ant.step(1);
      expect(ant.matching, `without ${out + 1}`).toBeGreaterThanOrEqual(HIGHWAY);
    });
  });
});

it('keeps a broken wave turning at every recovery time on the slider', () => {
  for (let tired = 2; tired <= 20; tired += 3) {
    const s = newSheet(110, 110, { lit: 3, tired, need: 2, reach: 2.3 });
    brokenWave(s);
    for (let k = 0; k < 400; k++) stepSheet(s);
    expect(litCells(s), `${tired} steps`).toBeGreaterThan(500);
  }
});

describe('a random patch run in pieces', () => {
  it('ends as it does in one go, with a pause every 12 generations', () => {
    for (const seed of [0, 3, 7]) {
      const run = burning(soup(16, seed));
      let pauses = 0;
      let r = run.next();
      for (; !r.done; r = run.next()) pauses++;
      const whole = burnOut(soup(16, seed));
      expect(r.value.things).toEqual(whole.things);
      expect(r.value.settled).toBe(whole.settled);
      expect(pauses).toBe(whole.life.generation / 12 - 1);
    }
  });
});
