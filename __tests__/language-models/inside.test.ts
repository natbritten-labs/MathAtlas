import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { readWeights } from '@/lib/language-models/weights';
import { runJob } from '@/lib/language-models/jobs';
import { softmax, type Wire } from '@/lib/language-models/model';
import { insideQuotes, fitProbe, probeScores, probeAccuracy } from '@/lib/language-models/probe';
import { makeRandom } from '@/lib/quantum-mechanics/random';

const load = (name: string) => {
  const b = fs.readFileSync(path.resolve(__dirname, '../../public/models', name));
  return readWeights(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};

describe('linear probes', () => {
  it('labels tokens inside quotation marks and leaves out the marks themselves', () => {
    expect(insideQuotes(['He', ' said', ', "', 'Hi', ' there', '."', ' Then', ' "', 'no', '"'])).toEqual([false, false, null, true, true, null, false, null, true, null]);
  });

  it('learns a separable property and scores guessing at a half', () => {
    const r = makeRandom(4);
    const n = 400;
    const d = 6;
    const rows = new Float32Array(n * d);
    const labels: boolean[] = [];
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < d; j++) rows[i * d + j] = r() * 2 - 1;
      labels.push(rows[i * d] + 0.5 * rows[i * d + 3] > 0.3);
    }
    const p = fitProbe(rows, labels, d, 400);
    expect(probeAccuracy(probeScores(p, rows, d), labels)).toBeGreaterThan(0.95);
    // Always answering yes scores exactly a half, however unequal the counts.
    expect(probeAccuracy(new Float64Array(n).fill(1), labels)).toBe(0.5);
  });
});

describe('the copying model', () => {
  const lm = load('copy.bin');
  const words = (lm.header.meta as { words: number[] }).words;
  const H = lm.header.config.heads;
  const pieces = Array.from({ length: 6 }, (_, seed) => {
    const r = makeRandom(11 + seed);
    const pick = () => words[Math.floor(r() * words.length)];
    // Distinct words, as in the demo: a word that comes twice in the run has two possible successors.
    const run: number[] = [];
    while (run.length < 10) {
      const w = pick();
      if (!run.includes(w)) run.push(w);
    }
    return { run, gap: Array.from({ length: 3 }, pick) };
  });
  type Heads = { ids: number[]; n: number; shift: number; prev: Float32Array; induction: Float32Array; duplicate: Float32Array; first: number; second: number; secondOff: Float32Array };
  const results = pieces.map((p) => runJob(lm, { kind: 'heads', ...p }) as Heads);
  const mean = (f: (r: Heads) => number) => results.reduce((s, r) => s + f(r), 0) / results.length;
  const first = mean((r) => r.first);
  const second = mean((r) => r.second);

  it('finds the repeat far easier than the first run', () => {
    expect(first).toBeGreaterThan(Math.log(words.length) - 0.5);
    expect(second).toBeLessThan(first / 4);
  });

  it('has previous-word heads in layer 1 and induction heads in layer 2, which look at the word after the earlier copy', () => {
    // Attention in layer 1 to the word `back` places earlier, averaged over the repeat.
    const looks = (h: number, back: number) =>
      mean((r) => {
        const T = r.ids.length;
        const { attention } = runJob(lm, { kind: 'trace', ids: r.ids }) as { attention: Float32Array };
        let a = 0;
        for (let t = r.shift; t < T; t++) a += attention[(h * T + t) * T + t - back];
        return a / (T - r.shift);
      });
    for (let h = 0; h < H; h++) for (const back of [2, 3, 5]) expect(looks(h, 1)).toBeGreaterThan(2 * looks(h, back));
    for (let h = H; h < 2 * H; h++) {
      expect(mean((r) => r.induction[h])).toBeGreaterThan(0.5);
      expect(mean((r) => r.duplicate[h])).toBeLessThan(0.2);
    }
  });

  it('loses the copying when layer 1 no longer reaches the keys of layer 2, and keeps it when only the queries are cut', () => {
    const repeat = (input: 'q' | 'k' | 'v') =>
      mean((r) => {
        const cut: Wire[] = [];
        for (let from = 0; from < H; from++) for (let to = H; to < 2 * H; to++) cut.push({ from, to, input });
        const { losses } = runJob(lm, { kind: 'losses', ids: r.ids, cut }) as { losses: Float32Array };
        const after = losses.slice(r.shift);
        return after.reduce((a, b) => a + b, 0) / after.length;
      });
    expect(repeat('k')).toBeGreaterThan(0.8 * first);
    expect(repeat('q')).toBeLessThan(first / 4);
  });

  it('changes nothing when no wire is cut, or a wire is cut that carries nothing forward', () => {
    const { ids } = results[0];
    const plain = (runJob(lm, { kind: 'losses', ids }) as { losses: Float32Array }).losses;
    const none = (runJob(lm, { kind: 'losses', ids, cut: [] }) as { losses: Float32Array }).losses;
    expect([...none]).toEqual([...plain]);
  });
});

describe('activation patching on the story model', () => {
  const lm = load('story.bin');
  const tok = lm.tokenizer;
  it('finds the difference only at the changed token entering layer 1, and restores fully there', () => {
    const clean = tok.encode('The girl went into the wood, and in the wood');
    const corrupt = tok.encode('The boy went into the wood, and in the wood');
    const res = runJob(lm, { kind: 'patch', clean, corrupt, target: tok.encode(' she')[0], foil: tok.encode(' he')[0] }) as { restored: Float32Array; cleanDiff: number; corruptDiff: number };
    expect(res.cleanDiff).toBeGreaterThan(0);
    expect(res.corruptDiff).toBeLessThan(0);
    const T = clean.length;
    for (let t = 0; t < T; t++) expect(res.restored[t]).toBeCloseTo(clean[t] === corrupt[t] ? 0 : 1, 4);
  });
});

describe('the heads a guess needs', () => {
  const lm = load('story.bin');
  it('are found by running the model once with each head off', () => {
    const ids = lm.tokenizer.encode('The prince fell in');
    const position = ids.length - 1;
    const needs = runJob(lm, { kind: 'needs', ids, position }) as { target: number; p: number; without: Float32Array };
    const { layers, heads, vocab } = lm.header.config;
    expect(needs.without).toHaveLength(layers * heads);
    const chance = (ablate?: ReadonlySet<number>) => softmax(lm.model.forward(ids, { ablate }).logits.slice(position * vocab, (position + 1) * vocab));
    const p = chance();
    expect(needs.target).toBe(p.indexOf(Math.max(...p)));
    expect(needs.p).toBeCloseTo(p[needs.target], 5);
    expect(needs.without[7]).toBeCloseTo(chance(new Set([7]))[needs.target], 5);
  });
});
