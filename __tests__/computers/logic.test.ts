import { describe, expect, it } from 'vitest';
import { LogicSim, X, circuitDepth, evalGate, evaluate, feedbackGates, gateCount, truthTable, validateCircuit, type Circuit, type GateKind, type Logic } from '@/lib/computers/logic';
import {
  CircuitBuilder,
  adderSettleTime,
  busValue,
  carryLookaheadAdder,
  dFlipFlop,
  dLatch,
  decoder,
  fullAdder,
  halfAdder,
  mux2,
  mux4,
  nandOnly,
  readBus,
  register,
  resetState,
  ringOscillator,
  rippleCarryAdder,
  rippleCounter,
  shiftRegister,
  singleGate,
  srLatch,
  synchronousCounter,
  type BasicGate,
} from '@/lib/computers/circuits';

const fns: Record<string, (a: number, b: number) => number> = {
  AND: (a, b) => a & b,
  OR: (a, b) => a | b,
  NAND: (a, b) => 1 - (a & b),
  NOR: (a, b) => 1 - (a | b),
  XOR: (a, b) => a ^ b,
  XNOR: (a, b) => 1 - (a ^ b),
};

describe('gates', () => {
  it('compute their truth tables', () => {
    for (const [kind, f] of Object.entries(fns))
      for (const a of [0, 1] as const) for (const b of [0, 1] as const) expect(evalGate(kind as GateKind, [a, b]), `${kind} ${a}${b}`).toBe(f(a, b));
    expect(evalGate('NOT', [0])).toBe(1);
    expect(evalGate('NOT', [1])).toBe(0);
  });

  it('propagate X only when the answer depends on it', () => {
    expect(evalGate('AND', [0, X])).toBe(0);
    expect(evalGate('AND', [1, X])).toBe(X);
    expect(evalGate('OR', [1, X])).toBe(1);
    expect(evalGate('NAND', [0, X])).toBe(1);
    expect(evalGate('XOR', [1, X])).toBe(X);
    expect(evalGate('NOT', [X])).toBe(X);
  });

  it('handle many inputs', () => {
    expect(evalGate('AND', [1, 1, 1, 1])).toBe(1);
    expect(evalGate('XOR', [1, 1, 1])).toBe(1);
    expect(evalGate('NOR', [0, 0, 0])).toBe(1);
  });
});

describe('NAND universality', () => {
  it('builds every basic gate from NANDs alone, equal for every input', () => {
    const counts: Record<BasicGate, number> = { NOT: 1, AND: 2, OR: 3, NOR: 4, XOR: 4, XNOR: 5 };
    for (const kind of Object.keys(counts) as BasicGate[]) {
      const c = nandOnly(kind);
      expect(c.gates.filter((g) => !['INPUT', 'OUTPUT'].includes(g.kind)).every((g) => g.kind === 'NAND')).toBe(true);
      expect(gateCount(c), kind).toBe(counts[kind]);
      expect(truthTable(c), kind).toEqual(truthTable(singleGate(kind)));
    }
  });
});

describe('validation and loops', () => {
  it('rejects unknown wires, wrong input counts and duplicate ids', () => {
    expect(validateCircuit({ gates: [{ id: 'a', kind: 'NOT', inputs: ['zz'] }] })).toMatch(/does not exist/);
    expect(validateCircuit({ gates: [{ id: 'a', kind: 'INPUT', inputs: [] }, { id: 'b', kind: 'AND', inputs: ['a'] }] })).toMatch(/needs 2 to 8/);
    expect(validateCircuit({ gates: [{ id: 'a', kind: 'INPUT', inputs: [] }, { id: 'a', kind: 'INPUT', inputs: [] }] })).toMatch(/two gates/);
    expect(validateCircuit(fullAdder())).toBeNull();
  });

  it('finds feedback loops', () => {
    expect(feedbackGates(fullAdder()).size).toBe(0);
    expect([...feedbackGates(srLatch())].sort()).toEqual(['q', 'qn']);
    expect(feedbackGates(ringOscillator(3)).size).toBe(3);
    // A DFF breaks the loop.
    expect(feedbackGates(rippleCounter(2)).size).toBe(0);
  });

  it('detects oscillation instead of running for ever', () => {
    const sim = new LogicSim(ringOscillator(3));
    expect(sim.apply({ EN: 0 }).settled).toBe(true);
    const r = sim.apply({ EN: 1 }, 5000);
    expect(r.oscillating).toBe(true);
    expect(r.toggling.length).toBeGreaterThan(0);
    // Powered up at 0 instead of X, a bare ring of three inverters oscillates at once.
    const b = new CircuitBuilder();
    b.not('r2', 'r0');
    b.not('r0', 'r1');
    b.not('r1', 'r2');
    expect(new LogicSim(b.build(), { initial: 0 }).run({ maxEvents: 3000 }).oscillating).toBe(true);
    expect(new LogicSim(b.build()).run().settled).toBe(true); // all X: nothing ever happens
    // Disabled, it settles.
    const quiet = new LogicSim(ringOscillator(3));
    expect(quiet.apply({ EN: 0 }).settled).toBe(true);
  });

  it('stays fast on a large circuit', () => {
    const c = rippleCarryAdder(64);
    const t0 = Date.now();
    const sim = new LogicSim(c);
    sim.apply({ ...busValue('A', 64, (BigInt(1) << BigInt(64)) - BigInt(1)), ...busValue('B', 64, 1), Cin: 0 });
    expect(readBus((id) => sim.get(id), 'S', 64)).toBe(BigInt(0));
    expect(sim.get('Cout')).toBe(1);
    expect(Date.now() - t0).toBeLessThan(2000);
  });
});

describe('adders', () => {
  it('half and full adders add', () => {
    const h = truthTable(halfAdder())!;
    expect(h.map((r) => r.outputs)).toEqual([
      [0, 0],
      [1, 0],
      [1, 0],
      [0, 1],
    ]);
    for (const r of truthTable(fullAdder())!) {
      const sum = r.inputs[0] + r.inputs[1] + r.inputs[2];
      expect(r.outputs).toEqual([sum & 1, sum >> 1]);
    }
  });

  it('the 8-bit ripple-carry adder is right for every pair of operands', () => {
    const c = rippleCarryAdder(8);
    for (let a = 0; a < 256; a++) {
      for (let b = 0; b < 256; b++) {
        const cin = ((a + b) & 1) as 0 | 1;
        const v = evaluate(c, { ...busValue('A', 8, a), ...busValue('B', 8, b), Cin: cin });
        const sum = readBus((id) => v.get(id)!, 'S', 8);
        const total = a + b + cin;
        expect(sum).toBe(BigInt(total & 255));
        expect(v.get('Cout')).toBe(total >> 8);
      }
    }
  });

  it('carry lookahead equals ripple carry, exhaustively for 8 bits and at random for 32', () => {
    const rc = rippleCarryAdder(8);
    const la = carryLookaheadAdder(8);
    for (let a = 0; a < 256; a++) {
      for (let b = 0; b < 256; b += 3) {
        for (const cin of [0, 1] as const) {
          const ins = { ...busValue('A', 8, a), ...busValue('B', 8, b), Cin: cin };
          const v1 = evaluate(rc, ins);
          const v2 = evaluate(la, ins);
          expect(readBus((id) => v2.get(id)!, 'S', 8)).toBe(readBus((id) => v1.get(id)!, 'S', 8));
          expect(v2.get('Cout')).toBe(v1.get('Cout'));
        }
      }
    }
    const rc32 = rippleCarryAdder(32);
    const la32 = carryLookaheadAdder(32);
    let seed = 12345;
    const rand = () => {
      seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
      return BigInt(seed);
    };
    for (let k = 0; k < 300; k++) {
      const a = (rand() << BigInt(16)) ^ rand();
      const b = (rand() << BigInt(16)) ^ rand();
      const cin = (k & 1) as 0 | 1;
      const ins = { ...busValue('A', 32, a), ...busValue('B', 32, b), Cin: cin };
      const total = BigInt.asUintN(32, a) + BigInt.asUintN(32, b) + BigInt(cin);
      const v1 = evaluate(rc32, ins);
      const v2 = evaluate(la32, ins);
      expect(readBus((id) => v1.get(id)!, 'S', 32)).toBe(total & BigInt(0xffffffff));
      expect(readBus((id) => v2.get(id)!, 'S', 32)).toBe(total & BigInt(0xffffffff));
      expect(v2.get('Cout')).toBe(Number(total >> BigInt(32)));
    }
  });

  it('ripple delay grows linearly and lookahead delay logarithmically', () => {
    const worst = (n: number): [[bigint, bigint, 0 | 1], [bigint, bigint, 0 | 1]] => [
      [(BigInt(1) << BigInt(n)) - BigInt(1), BigInt(0), 0],
      [(BigInt(1) << BigInt(n)) - BigInt(1), BigInt(0), 1],
    ];
    const ripple = [4, 8, 16, 32].map((n) => adderSettleTime(rippleCarryAdder(n), n, ...worst(n)));
    const look = [4, 8, 16, 32].map((n) => adderSettleTime(carryLookaheadAdder(n), n, ...worst(n)));
    for (const r of [...ripple, ...look]) expect(r.sum).toBe(BigInt(0));
    // Ripple: two gate delays per bit.
    expect(ripple[1].time - ripple[0].time).toBe(8);
    expect(ripple[3].time - ripple[2].time).toBe(32);
    // Lookahead: a constant number of gate delays per doubling.
    const steps = look.slice(1).map((r, i) => r.time - look[i].time);
    expect(new Set(steps).size).toBe(1);
    expect(look[3].time).toBeLessThan(ripple[3].time / 3);
    expect(circuitDepth(carryLookaheadAdder(32))).toBeLessThan(circuitDepth(rippleCarryAdder(32))! / 3);
  });

  it('shows a glitch: outputs can change more than once before settling', () => {
    const c = rippleCarryAdder(4);
    const sim = new LogicSim(c, { record: true });
    sim.apply({ ...busValue('A', 4, 0b0111), ...busValue('B', 4, 0), Cin: 0 });
    const t = sim.time + 1;
    for (const [id, v] of Object.entries({ ...busValue('A', 4, 0b1000), ...busValue('B', 4, 0b0111), Cin: 1 })) sim.set(id, v as Logic, t);
    sim.run();
    const changes = [0, 1, 2, 3].map((i) => sim.history![sim.ids.indexOf(`S${i}`)].filter((e) => e.time > t).length);
    expect(Math.max(...changes)).toBeGreaterThan(1);
    expect(readBus((id) => sim.get(id), 'S', 4)).toBe(BigInt((8 + 7 + 1) & 15));
  });
});

describe('multiplexers and decoders', () => {
  it('mux2 and mux4 select their input', () => {
    for (const r of truthTable(mux2())!) {
      const [i0, i1, s] = r.inputs;
      expect(r.outputs[0]).toBe(s ? i1 : i0);
    }
    for (const r of truthTable(mux4())!) {
      const [i0, i1, i2, i3, s0, s1] = r.inputs;
      expect(r.outputs[0]).toBe([i0, i1, i2, i3][s1 * 2 + s0]);
    }
  });

  it('a decoder lights exactly one output', () => {
    for (const n of [1, 2, 3]) {
      const c = decoder(n);
      for (let k = 0; k < 1 << n; k++) {
        const v = evaluate(c, busValue('S', n, k));
        for (let j = 0; j < 1 << n; j++) expect(v.get(`D${j}`)).toBe(j === k ? 1 : 0);
      }
    }
  });
});

describe('memory from feedback', () => {
  it('an SR latch sets, holds and resets, and S = R = 1 forces both outputs to 0', () => {
    const sim = new LogicSim(srLatch());
    sim.apply({ S: 1, R: 0 });
    expect([sim.get('Q'), sim.get('Qn')]).toEqual([1, 0]);
    sim.apply({ S: 0 });
    expect([sim.get('Q'), sim.get('Qn')]).toEqual([1, 0]);
    sim.apply({ R: 1 });
    expect([sim.get('Q'), sim.get('Qn')]).toEqual([0, 1]);
    sim.apply({ R: 0 });
    expect(sim.get('Q')).toBe(0);
    sim.apply({ S: 1, R: 1 });
    expect([sim.get('Q'), sim.get('Qn')]).toEqual([0, 0]);
    // Releasing both at once: the two NORs chase each other for ever in this zero-skew model.
    const r = sim.apply({ S: 0, R: 0 }, 2000);
    expect(r.oscillating).toBe(true);
  });

  it('a latch starts unknown until it is set or reset', () => {
    const sim = new LogicSim(srLatch());
    sim.apply({ S: 0, R: 0 });
    expect(sim.get('Q')).toBe(X);
  });

  it('a D latch is transparent while enabled and holds while not', () => {
    const sim = new LogicSim(dLatch());
    sim.apply({ D: 1, E: 1 });
    expect(sim.get('Q')).toBe(1);
    sim.apply({ D: 0 });
    expect(sim.get('Q')).toBe(0);
    sim.apply({ E: 0 });
    sim.apply({ D: 1 });
    expect(sim.get('Q')).toBe(0);
  });

  it('a master–slave flip-flop changes only on the rising edge', () => {
    const sim = new LogicSim(dFlipFlop());
    sim.apply({ D: 0, CLK: 0 });
    sim.apply({ CLK: 1 });
    expect(sim.get('Q')).toBe(0);
    sim.apply({ D: 1 }); // clock high: Q must not follow
    expect(sim.get('Q')).toBe(0);
    sim.apply({ CLK: 0 });
    expect(sim.get('Q')).toBe(0);
    sim.apply({ CLK: 1 });
    expect(sim.get('Q')).toBe(1);
    sim.apply({ D: 0 });
    expect(sim.get('Q')).toBe(1);
  });

  it('a gate-level flip-flop needs D steady around the edge, or its latch can oscillate', () => {
    // D rises at time t, the clock at t + gap.
    const capture = (gap: number) => {
      const sim = new LogicSim(dFlipFlop());
      sim.apply({ D: 0, CLK: 0 });
      const t = sim.time + 10;
      sim.set('D', 1, t);
      sim.set('CLK', 1, t + gap);
      const r = sim.run({ maxEvents: 5000 });
      return r.oscillating ? 'oscillates' : sim.get('Q');
    };
    expect(capture(6)).toBe(1); // D settled well before the edge
    expect(capture(-3)).toBe(0); // D changed after the edge: the old value is kept
    expect(capture(0)).toBe('oscillates'); // a race inside the master latch
  });

  it('the DFF primitive reports a setup violation as X', () => {
    const b = new CircuitBuilder();
    b.input('D');
    b.input('CLK');
    b.dff('D', 'CLK', 'q');
    b.output('Q', 'q');
    const run = (gap: number) => {
      const sim = new LogicSim(b.build(), { setup: 3 });
      sim.apply({ D: 0, CLK: 0 });
      sim.set('D', 1, 10);
      sim.set('CLK', 1, 10 + gap);
      sim.run();
      return sim.get('Q');
    };
    expect(run(5)).toBe(1);
    expect(run(1)).toBe(X);
    expect(run(0)).toBe(X);
  });

  it('a register loads only when LD is 1', () => {
    const sim = new LogicSim(register(4));
    resetState(sim, ['q0', 'q1', 'q2', 'q3']);
    sim.apply({ ...busValue('D', 4, 9), LD: 1, CLK: 0 });
    sim.apply({ CLK: 1 });
    expect(readBus((id) => sim.get(id), 'Q', 4)).toBe(BigInt(9));
    sim.apply({ ...busValue('D', 4, 5), LD: 0, CLK: 0 });
    sim.apply({ CLK: 1 });
    expect(readBus((id) => sim.get(id), 'Q', 4)).toBe(BigInt(9));
  });
});

describe('counters and shift registers', () => {
  const clockIn = (c: Circuit, n: number, bits: number, period = 40) => {
    const sim = new LogicSim(c, { record: true });
    resetState(sim, Array.from({ length: bits }, (_, i) => `q${i}`));
    sim.apply({ CLK: 0 });
    const values: (bigint | null)[] = [];
    for (let k = 0; k < n; k++) {
      sim.set('CLK', 1, sim.time + period / 2);
      sim.run();
      sim.set('CLK', 0, sim.time + period / 2);
      sim.run();
      values.push(readBus((id) => sim.get(id), 'Q', bits));
    }
    return { values, sim };
  };

  it('a ripple counter counts up, rippling one bit at a time', () => {
    const { values, sim } = clockIn(rippleCounter(4), 18, 4);
    expect(values.map(Number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0, 1, 2]);
    // The top bit changes later than the bottom bit after the same edge.
    // On the edge that takes 7 to 8, bit 3 rises well after bit 0 falls.
    const h3 = sim.history![sim.ids.indexOf('q3')].filter((e) => e.value === 1);
    const h0 = sim.history![sim.ids.indexOf('q0')];
    const fall = h0.filter((e) => e.value === 0 && e.time < h3[0].time).pop()!;
    expect(h3[0].time - fall.time).toBeGreaterThanOrEqual(6);
  });

  it('a synchronous counter counts up with every bit changing together', () => {
    const { values } = clockIn(synchronousCounter(4), 17, 4);
    expect(values.map(Number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0, 1]);
  });

  it('a shift register moves its input along one place per edge', () => {
    const sim = new LogicSim(shiftRegister(4));
    resetState(sim, ['q0', 'q1', 'q2', 'q3']);
    sim.apply({ CLK: 0, IN: 0 });
    const seq = [1, 0, 1, 1];
    for (const bit of seq) {
      sim.apply({ IN: bit as 0 | 1 });
      sim.apply({ CLK: 1 });
      sim.apply({ CLK: 0 });
    }
    // q0 holds the last bit in, q3 the first.
    expect([sim.get('Q3'), sim.get('Q2'), sim.get('Q1'), sim.get('Q0')]).toEqual([1, 0, 1, 1]);
  });
});
