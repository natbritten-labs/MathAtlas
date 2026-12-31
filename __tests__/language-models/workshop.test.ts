import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { Session, softmax } from '@/lib/language-models/model';
import { reshape, sample, topIndices } from '@/lib/language-models/sampling';
import { readWeights } from '@/lib/language-models/weights';
import { FAINT, mostLookedAt, packLooks, unpackLooks, weigh } from '@/lib/language-models/workshop';
import { RECORDED } from '@/lib/language-models/workshop-run';
import { makeRandom } from '@/lib/quantum-mechanics/random';

const file = fs.readFileSync(path.resolve(__dirname, '../../public/models/story.bin'));
const story = readWeights(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
const { model, tokenizer } = story;
const HEADS = model.config.layers * model.config.heads;
const sum = (xs: Iterable<number>) => Array.from(xs).reduce((a, b) => a + b, 0);

describe('weighing the next piece', () => {
  const ids = tokenizer.encode('The princess was so beautiful that the prince fell in');
  const { logits, looks } = weigh(story, ids, 0, 0);

  it('gives chances that add up to 1, the same as the key–value cache finds', () => {
    expect(sum(reshape(logits, { temperature: 1 }))).toBeCloseTo(1, 10);
    const session = new Session(model);
    const cached = ids.map((id) => session.step(id)).at(-1)!;
    const [p, q] = [reshape(logits, { temperature: 1 }), softmax(cached)];
    for (let i = 0; i < p.length; i++) expect(Math.abs(p[i] - q[i])).toBeLessThan(1e-4);
    expect(tokenizer.text(topIndices(p, 1)[0])).toBe(' love');
  });

  it('spreads each head’s attention over the text so far, adding up to 1 and never looking ahead', () => {
    expect(looks).toHaveLength(ids.length);
    looks.forEach((list, t) => {
      expect(Math.max(...list.map((l) => l.at))).toBe(t);
      for (let h = 0; h < HEADS; h++) expect(sum(list.filter((l) => l.head === h).map((l) => l.weight))).toBeCloseTo(1, 4);
      expect(sum(mostLookedAt(list, HEADS).map((m) => m.share))).toBeCloseTo(1, 4);
    });
  });

  it('reads the same attention as the model’s own trace', () => {
    const { trace } = model.forward(ids, { trace: true });
    const T = ids.length;
    for (const { head, at, weight } of looks[T - 1])
      expect(weight).toBeCloseTo(trace!.attention[Math.floor(head / model.config.heads)][head % model.config.heads][(T - 1) * T + at], 6);
  });

  it('sees nothing of what comes later', () => {
    const early = weigh(story, ids.slice(0, 5), 0, 0).looks;
    early.forEach((list, t) => list.forEach((l, i) => expect(l.weight).toBeCloseTo(looks[t][i].weight, 5)));
  });
});

describe('temperature', () => {
  it('divides the scores before the softmax, so ratios of chances are raised to the power 1/T', () => {
    const { logits } = weigh(story, RECORDED.ids.slice(0, RECORDED.given));
    const own = reshape(logits, { temperature: 1 });
    const [a, b, c] = topIndices(own, 3);
    for (const temperature of [0.1, 0.6, 1.5, 2]) {
      const p = reshape(logits, { temperature });
      expect(sum(p)).toBeCloseTo(1, 10);
      expect(topIndices(p, 3)).toEqual([a, b, c]);
      expect(Math.log(p[a] / p[c]) * temperature).toBeCloseTo(Math.log(own[a] / own[c]), 6);
    }
  });
});

describe('the recorded run', () => {
  const { ids, given, likely, looks, temperature, seed, texts } = RECORDED;

  it('begins as the room says, and spells every piece as the tokenizer does', () => {
    expect(ids.slice(0, given)).toEqual(tokenizer.encode('Once upon a time there was a'));
    for (const [id, text] of texts) expect(text).toBe(tokenizer.text(id));
    for (const id of [...ids, ...likely.flatMap((row) => row.filter((_, i) => i % 2 === 0))]) expect(texts.has(id)).toBe(true);
  });

  it('is what the model does with that seed: the same chances, threads and choices', () => {
    const random = makeRandom(seed);
    expect(likely).toHaveLength(ids.length - given);
    expect(looks).toHaveLength(ids.length - 1);
    // One pass over the finished text gives every step, because the model cannot look ahead
    const all = weigh(story, ids, 0).looks;
    const { logits } = model.forward(ids);
    const V = model.config.vocab;
    for (let k = given; k < ids.length; k++) {
      const p = reshape(logits.subarray((k - 1) * V, k * V), { temperature });
      expect(sample(p, random)).toBe(ids[k]);
      const row = likely[k - given];
      for (let i = 0; i < row.length; i += 2) expect(Math.abs(row[i + 1] / 1e6 - p[row[i]])).toBeLessThan(2e-6);
      const shown = row.filter((_, i) => i % 2 === 0);
      expect(shown.slice(0, 7)).toEqual(topIndices(p, 7));
      expect(shown).toContain(ids[k]);
    }
    looks.forEach((packed, t) => {
      const kept = unpackLooks(packed);
      // A weight on the very edge of being drawn may fall either way
      const clear = all[t].filter((l) => l.weight > FAINT + 1e-4);
      for (const l of clear) expect(kept.find((m) => m.head === l.head && m.at === l.at)!.weight).toBeCloseTo(l.weight, 1);
      expect(kept.length).toBeGreaterThanOrEqual(clear.length);
      for (const m of kept) expect(m.at).toBeLessThanOrEqual(t);
    });
  });

  it('packs threads without losing more than the last digit', () => {
    const list = weigh(story, ids).looks[0];
    unpackLooks(packLooks(list)).forEach((l, i) => {
      expect([l.head, l.at]).toEqual([list[i].head, list[i].at]);
      expect(Math.abs(l.weight - list[i].weight)).toBeLessThan(1 / 170);
    });
  });
});
