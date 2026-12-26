import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { readWeights } from '@/lib/language-models/weights';
import { runJob } from '@/lib/language-models/jobs';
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
  const r = makeRandom(11);
  const pick = () => words[Math.floor(r() * words.length)];
  const run = Array.from({ length: 10 }, pick);
  const gap = Array.from({ length: 3 }, pick);
  const h = runJob(lm, { kind: 'heads', run, gap }) as { first: number; second: number; secondOff: Float32Array; firstOff: Float32Array };

  it('finds the repeat far easier than the first run', () => {
    expect(h.first).toBeGreaterThan(Math.log(words.length) - 0.3);
    expect(h.second).toBeLessThan(h.first / 2);
  });

  it('has a head whose removal undoes the copying, and one whose removal barely matters', () => {
    const worst = Math.max(...h.secondOff);
    const least = Math.min(...h.secondOff);
    expect(worst - h.second).toBeGreaterThan(0.8 * (h.first - h.second));
    expect(Math.abs(least - h.second)).toBeLessThan(0.25 * (h.first - h.second));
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
