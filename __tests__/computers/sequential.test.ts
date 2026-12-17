import { describe, expect, it } from 'vitest';
import {
  CLOCK_TO_Q,
  SETUP,
  clockPulse,
  minimumPeriod,
  receivedByte,
  runAccumulator,
  runCounter,
  runLatchFlipFlop,
  serialBits,
  settleTimes,
  shiftBits,
  shiftIn,
  shiftSim,
  trafficLamps,
  trafficNext,
  trafficSim,
  trafficState,
} from '@/lib/computers/sequential';
import { LogicSim } from '@/lib/computers/logic';
import { srLatch } from '@/lib/computers/circuits';

describe('SR latch behaviour used by the lesson', () => {
  it('starts unknown, sets, holds, resets, and oscillates when S and R are released together', () => {
    const sim = new LogicSim(srLatch());
    sim.apply({ S: 0, R: 0 });
    expect([sim.get('q'), sim.get('qn')]).toEqual([2, 2]);
    sim.apply({ S: 1 });
    expect([sim.get('q'), sim.get('qn')]).toEqual([1, 0]);
    sim.apply({ S: 0 });
    expect([sim.get('q'), sim.get('qn')]).toEqual([1, 0]);
    sim.apply({ R: 1 });
    sim.apply({ R: 0 });
    expect([sim.get('q'), sim.get('qn')]).toEqual([0, 1]);
    sim.apply({ S: 1, R: 1 });
    expect([sim.get('q'), sim.get('qn')]).toEqual([0, 0]);
    expect(sim.apply({ S: 0, R: 0 }, 200).oscillating).toBe(true);
  });
});

describe('latch against flip-flop', () => {
  it('the flip-flop holds the value D had just before each rising edge', () => {
    const slots = [0, 1, 1, 0, 1, 0, 0, 1, 1, 1, 0, 1, 0, 0, 1, 0] as const;
    const run = runLatchFlipFlop([...slots]);
    expect(run.edges.length).toBe(4);
    for (const c of run.captured) expect(c.q).toBe(c.d);
    // The latch follows D while the clock is high, so it changes at least as often.
    expect(run.latchChanges.length).toBeGreaterThan(run.flopChanges.length);
    expect(run.flopChanges.every((t) => run.edges.some((e) => t > e && t <= e + 8))).toBe(true);
  });
});

describe('accumulator timing', () => {
  it('counts correctly with a slow clock', () => {
    const r = runAccumulator({ addend: 37, period: 40, cycles: 10 });
    expect(r.values).toEqual(r.expected);
    expect(r.expected.slice(0, 3)).toEqual([37, 74, 111]);
    expect(r.firstWrong).toBeNull();
  });

  it('the minimum period from measured settle times is exactly the boundary', () => {
    const settle = settleTimes(8, 85, 12);
    const min = minimumPeriod(settle);
    expect(min).toBe(Math.max(...settle) + SETUP);
    expect(Math.min(...settle.slice(1))).toBeGreaterThanOrEqual(CLOCK_TO_Q);
    expect(runAccumulator({ addend: 85, period: min, cycles: 12 }).firstWrong).toBeNull();
    const fast = runAccumulator({ addend: 85, period: min - 1, cycles: 12 });
    expect(fast.firstX).not.toBeNull();
    expect(fast.values.slice(fast.firstX! - 1).every((v) => v === null)).toBe(true);
  });

  it('without a setup check a fast clock captures wrong numbers silently', () => {
    const r = runAccumulator({ addend: 85, period: 14, cycles: 12, setup: 0 });
    expect(r.firstX).toBeNull();
    expect(r.firstWrong).not.toBeNull();
    expect(r.values[r.firstWrong! - 1]).not.toBe(r.expected[r.firstWrong! - 1]);
  });
});

describe('counters', () => {
  it('the ripple counter passes through wrong counts from 7 to 8; the synchronous one does not', () => {
    const ripple = runCounter('ripple', 4, 16);
    expect(ripple.transients[7]).toEqual([7, 6, 4, 0, 8]);
    const sync = runCounter('synchronous', 4, 16);
    expect(sync.transients[7]).toEqual([7, 8]);
    for (let k = 0; k < 16; k++) {
      expect(ripple.transients[k].at(-1)).toBe((k + 1) % 16);
      expect(sync.transients[k].at(-1)).toBe((k + 1) % 16);
      expect(sync.transients[k].length).toBeLessThanOrEqual(2);
    }
    expect(Math.max(...ripple.settle)).toBeGreaterThan(Math.max(...sync.settle));
  });
});

describe('traffic-light controller', () => {
  it('the gate circuit agrees with the next-state function in every state', () => {
    for (let s = 0; s < 4; s++)
      for (const car of [0, 1] as const) {
        const sim = trafficSim();
        // Walk to state s with the car sensor on, then apply the input under test.
        let guard = 0;
        sim.apply({ C: 1 });
        while (trafficState(sim) !== s && guard++ < 8) clockPulse(sim);
        sim.apply({ C: car });
        clockPulse(sim);
        expect(trafficState(sim)).toBe(trafficNext(s, car));
      }
  });

  it('main green holds until a car waits, and the lamps never show green both ways', () => {
    expect(trafficNext(0, 0)).toBe(0);
    const cycle = [0];
    for (let k = 0; k < 4; k++) cycle.push(trafficNext(cycle[k], 1));
    expect(cycle).toEqual([0, 1, 3, 2, 0]);
    expect(trafficNext(1, 0)).toBe(3);
    for (let s = 0; s < 4; s++) {
      const l = trafficLamps(s);
      expect(l.main === 'red' || l.side === 'red').toBe(true);
    }
  });
});

describe('shift register', () => {
  it('receives a byte sent least significant bit first', () => {
    const sim = shiftSim(8);
    for (const b of serialBits(0x41)) shiftIn(sim, b);
    expect(receivedByte(shiftBits(sim, 8))).toBe(0x41);
    expect(receivedByte([0, 0, 2, 0, 0, 0, 0, 0])).toBeNull();
  });
});
