import { describe, expect, it } from 'vitest';
import { binomialTail, bscCapacity, bscLimit, estimate, flipBits, noisyVoltages, qFunction, shannonEbN0, sigmaFor, uncodedBer } from '@/lib/codes/channel';
import { makeRng, randomBits, sample, shuffle } from '@/lib/codes/random';
import { decodePixel, encodePixel, hadamardStages } from '@/lib/codes/hadamard';
import { NASA_CODE, SMALL_CODE, convEncode, hardValues, transition, viterbi } from '@/lib/codes/convolutional';
import { rscParity, turboDecode, turboEncode } from '@/lib/codes/turbo';
import { beliefRound, cubeGraph, decide, decodeLdpc, failingChecks, gallagerGraph, startBeliefs, tanner } from '@/lib/codes/ldpc';
import { frozenSet, polarDecode, polarTransform, polarise } from '@/lib/codes/polar';
import { BITS_PER_FRAME, FRAME, SPAN, burstLoad, chordUnderHole, circDecode, circEncode, framesToSamples, interleaveOrder, samplesToFrames, scratchDisc } from '@/lib/codes/interleave';
import { MARS, MARS_HEIGHT, MARS_WIDTH } from '@/lib/codes/mars';

const count = (a: readonly number[], b: readonly number[]) => a.reduce((n, v, i) => n + (v !== b[i] ? 1 : 0), 0);

describe('channel arithmetic', () => {
  it('matches known values', () => {
    expect(qFunction(0)).toBeCloseTo(0.5, 6);
    expect(qFunction(1.96)).toBeCloseTo(0.0249979, 6);
    expect(uncodedBer(9.6) / 1e-5).toBeCloseTo(1, 1);
    expect(bscCapacity(0.11)).toBeCloseTo(0.5001, 3);
    expect(bscLimit(0.5)).toBeCloseTo(0.110028, 5);
    expect(shannonEbN0(0)).toBeCloseTo(-1.5917, 3);
    expect(shannonEbN0(1)).toBeCloseTo(0, 10);
    expect(binomialTail(3, 0.1, 1)).toBeCloseTo(0.028, 12);
    expect(binomialTail(5, 0, 2)).toBe(0);
    expect(binomialTail(255, 0.01, 16)).toBeGreaterThan(0);
  });

  it('simulates the uncoded channel at the predicted rate', () => {
    const rng = makeRng(8);
    const bits = randomBits(200_000, rng);
    const seen = estimate(count(noisyVoltages(bits, sigmaFor(4, 1), rng).map((v) => (v < 0 ? 1 : 0)), bits), bits.length);
    expect(seen.low).toBeLessThan(uncodedBer(4) * 1.02);
    expect(seen.high).toBeGreaterThan(uncodedBer(4) * 0.98);
    const flips = count(flipBits(bits, 0.1, rng), bits) / bits.length;
    expect(flips).toBeCloseTo(0.1, 2);
  });

  it('never reports zero errors as certainty', () => {
    const e = estimate(0, 1000);
    expect(e.rate).toBe(0);
    expect(e.high).toBeGreaterThan(0.002);
    expect(estimate(0, 0).high).toBe(1);
  });
});

describe('Mariner’s code', () => {
  it('has 64 words, every two 16 or 32 apart', () => {
    const words = Array.from({ length: 64 }, (_, v) => encodePixel(v));
    for (let a = 0; a < 64; a++) for (let b = 0; b < a; b++) expect([16, 32]).toContain(count(words[a], words[b]));
  });

  it('corrects any 7 flips, and the fast transform equals 32 separate correlations', () => {
    const rng = makeRng(6);
    for (let v = 0; v < 64; v++) for (let t = 0; t < 20; t++) {
      const w = encodePixel(v);
      for (const i of sample(32, 7, rng)) w[i] ^= 1;
      const { value, correlations } = decodePixel(w.map((b) => 1 - 2 * b));
      expect(value).toBe(v);
      const direct = Array.from({ length: 32 }, (_, a) => w.reduce((s, b, j) => s + (1 - 2 * b) * (1 - 2 * encodePixel(a)[j]), 0));
      expect(correlations).toEqual(direct);
    }
    expect(hadamardStages(new Array(32).fill(1))).toHaveLength(6);
  });

  it('bundles a full six-bit picture', () => {
    expect(MARS).toHaveLength(MARS_WIDTH * MARS_HEIGHT);
    expect(Math.min(...MARS)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...MARS)).toBe(63);
  });
});

describe('Viterbi', () => {
  /** Distance of the best path that leaves state 0 and returns, by Dijkstra over output weights. */
  const freeDistance = (code: typeof SMALL_CODE) => {
    const start = transition(code, 0, 1);
    const best = new Map<number, number>([[start.next, start.out[0] + start.out[1]]]);
    const done = new Set<number>();
    for (;;) {
      const [s, w] = [...best].filter(([k]) => !done.has(k)).sort((a, b) => a[1] - b[1])[0];
      if (s === 0) return w;
      done.add(s);
      for (const b of [0, 1]) {
        const t = transition(code, s, b);
        const c = w + t.out[0] + t.out[1];
        if (c < (best.get(t.next) ?? Infinity)) best.set(t.next, c);
      }
    }
  };

  it('has the published free distances, 5 and 10', () => {
    expect(freeDistance(SMALL_CODE)).toBe(5);
    expect(freeDistance(NASA_CODE)).toBe(10);
  });

  it('finds a message as close as brute force does', () => {
    const rng = makeRng(7);
    const all = Array.from({ length: 256 }, (_, v) => Array.from({ length: 8 }, (_, i) => (v >> i) & 1));
    for (let t = 0; t < 40; t++) {
      const got = randomBits(20, rng);
      const best = Math.min(...all.map((m) => count(convEncode(SMALL_CODE, m), got)));
      expect(count(convEncode(SMALL_CODE, viterbi(SMALL_CODE, got.map((b) => 1 - 2 * b))), got)).toBe(best);
    }
  });

  it('gains from soft decisions', () => {
    const rng = makeRng(9);
    let soft = 0;
    let hard = 0;
    for (let t = 0; t < 40; t++) {
      const m = randomBits(200, rng);
      const v = noisyVoltages(convEncode(NASA_CODE, m), sigmaFor(2.5, 0.5), rng);
      soft += count(viterbi(NASA_CODE, v), m);
      hard += count(viterbi(NASA_CODE, hardValues(v)), m);
    }
    expect(soft * 5).toBeLessThan(hard);
  });
});

describe('iterative decoders', () => {
  it('turbo: the two decoders improve on each other', () => {
    const rng = makeRng(10);
    const n = 1000;
    let first = 0;
    let last = 0;
    for (let t = 0; t < 4; t++) {
      const order = shuffle(n, rng);
      const m = randomBits(n, rng);
      const w = turboEncode(m, order);
      const sigma = sigmaFor(1.5, 1 / 3);
      const llr = (bits: number[]) => noisyVoltages(bits, sigma, rng).map((v) => (2 * v) / (sigma * sigma));
      const rounds = turboDecode({ message: llr(w.message), first: llr(w.first), second: llr(w.second) }, order, 16);
      first += count(decide(rounds[0].opinion), m);
      last += count(decide(rounds[15].opinion), m);
    }
    expect(first).toBeGreaterThan(100);
    expect(last).toBeLessThan(first / 50);
    expect(rscParity([1, 0, 0, 0, 0, 0, 0])).toEqual([1, 1, 1, 0, 1, 1, 0]);
  });

  it('LDPC: on a tree, belief propagation gives the exact answer', () => {
    // Two checks sharing one bit: exact posteriors by listing the codewords.
    const g = tanner(5, [[0, 1, 2], [2, 3, 4]]);
    const llr = [0.8, -0.3, 0.5, 1.1, -0.9];
    let s = startBeliefs(g, llr);
    for (let i = 0; i < 6; i++) s = beliefRound(g, llr, s);
    for (let bit = 0; bit < 5; bit++) {
      const mass = [0, 0];
      for (let w = 0; w < 32; w++) {
        const word = Array.from({ length: 5 }, (_, i) => (w >> i) & 1);
        if (failingChecks(g, word).length) continue;
        mass[word[bit]] += Math.exp(word.reduce((a, b, i) => a + (b ? -llr[i] : llr[i]) / 2, 0));
      }
      expect(s.belief[bit]).toBeCloseTo(Math.log(mass[0] / mass[1]), 9);
    }
  });

  it('LDPC: graphs have the advertised shape, and decoding works below the threshold only', () => {
    const rng = makeRng(13);
    const g = gallagerGraph(1200, 3, 6, rng);
    expect(g.checks).toHaveLength(600);
    expect(g.bits.every((b) => new Set(b).size === 3)).toBe(true);
    const pairs = new Set<string>();
    let repeats = 0;
    for (const c of g.checks) for (const a of c) for (const b of c) if (a < b) {
      const k = `${a},${b}`;
      if (pairs.has(k)) repeats++;
      pairs.add(k);
    }
    expect(repeats).toBe(0);
    const run = (p: number) => {
      const channel = flipBits(new Array(1200).fill(0), p, rng).map((b) => (1 - 2 * b) * Math.log((1 - p) / p));
      return decodeLdpc(g, channel);
    };
    let good = 0;
    let bad = 0;
    for (let t = 0; t < 10; t++) {
      if (run(0.06).word.every((b) => b === 0)) good++;
      if (run(0.11).ok) bad++;
    }
    expect(good).toBeGreaterThanOrEqual(9);
    expect(bad).toBeLessThanOrEqual(1);
    const cube = cubeGraph();
    expect(cube.checks.every((c) => c.length === 3) && cube.bits.every((b) => b.length === 2)).toBe(true);
  });

  it('beliefs stay finite under impossible certainty', () => {
    const g = cubeGraph();
    const channel = [1000, -1000, 1000, 0, 0, 0, 0, 0, 0, 0, 0, -1000];
    let s = startBeliefs(g, channel);
    for (let i = 0; i < 200; i++) s = beliefRound(g, channel, s);
    expect(s.belief.every(Number.isFinite)).toBe(true);
  });

  it('polar: erasure rates are conserved, split, and match the decoder', () => {
    const z = polarise(0.4, 10);
    expect(z.reduce((a, b) => a + b, 0) / z.length).toBeCloseTo(0.4, 12);
    const settled = (e: number, s: number) => polarise(e, s).filter((v) => v < 0.001 || v > 0.999).length / 2 ** s;
    expect(settled(0.4, 14)).toBeGreaterThan(settled(0.4, 7));
    const u = randomBits(16, makeRng(2));
    expect(polarTransform(polarTransform(u))).toEqual(u);
    // With earlier inputs known, input i is lost at the predicted rate.
    const rng = makeRng(14);
    const exact = polarise(0.5, 3);
    const frozen = frozenSet(0.5, 3, 4);
    expect(frozen.filter((f) => !f)).toHaveLength(4);
    let failures = 0;
    for (let t = 0; t < 4000; t++) {
      const y = polarTransform(new Array(8).fill(0)).map((b) => (rng() < 0.5 ? null : b));
      const got = polarDecode(y, frozen);
      if (got.some((v) => v === null)) failures++;
      expect(got.every((v) => v === null || v === 0)).toBe(true);
    }
    const good = exact.filter((_, i) => !frozen[i]);
    expect(failures / 4000).toBeGreaterThanOrEqual(Math.max(...good) - 0.03);
    expect(failures / 4000).toBeLessThanOrEqual(good.reduce((a, b) => a + b, 0) + 0.03);
  });
});

describe('interleaving and the compact disc', () => {
  it('spreads a burst evenly', () => {
    expect(new Set(interleaveOrder(5, 7, true).map((p) => p.row * 7 + p.col)).size).toBe(35);
    expect(Math.max(...burstLoad(8, 15, true, 13, 16))).toBe(2);
    expect(Math.max(...burstLoad(8, 15, false, 13, 16))).toBe(14);
  });

  it('CIRC repairs any 16-frame scratch and bridges about 48', () => {
    const rng = makeRng(15);
    const tone = Array.from({ length: 6 * 200 }, (_, i) => Math.round(12000 * Math.sin(i / 7)));
    const frames = samplesToFrames(tone);
    const disc = circEncode(frames);
    expect(disc).toHaveLength(frames.length + SPAN);
    const clean = circDecode(disc);
    expect(clean.flagged).toBe(0);
    expect(framesToSamples(clean, tone.length).samples).toEqual(tone);
    for (const from of [0, 37, 90, 150]) {
      const r = circDecode(scratchDisc(disc, from, 16, rng));
      expect(r.lost.flat().some(Boolean)).toBe(false);
      expect(r.frames).toEqual(frames);
      const longer = framesToSamples(circDecode(scratchDisc(disc, from + 20, 48, rng)), tone.length);
      expect(longer.state.includes('bridged')).toBe(true);
      expect(longer.state.includes('muted')).toBe(false);
    }
    expect(circDecode(scratchDisc(disc, 100, 17, rng)).lost.flat().some(Boolean)).toBe(true);
    expect(framesToSamples(circDecode(scratchDisc(disc, 100, 90, rng)), tone.length).state.includes('muted')).toBe(true);
    // Published: up to 12,300 bits, 48 frames, can be bridged, and about 4000 bits, 16 frames,
    // repaired outright, counting 256 bits to a frame.
    expect((16 * BITS_PER_FRAME * 32) / FRAME).toBe(4096);
  });

  it('measures a hole’s arc', () => {
    expect(chordUnderHole(40, 40, 1)).toBeCloseTo(2, 2);
    expect(chordUnderHole(42, 40, 1)).toBe(0);
  });
});
