import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { readWeights, quantize, quantizedCopy } from '@/lib/language-models/weights';
import { Session } from '@/lib/language-models/model';
import { ALPHABET } from '@/lib/language-models/tokenizer';

const root = path.resolve(__dirname, '../..');
const load = (name: string) => {
  const b = fs.readFileSync(path.join(root, 'public/models', name));
  return readWeights(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const fixture = (name: string) => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', name), 'utf8'));

describe('the bundled story model', () => {
  const { model, tokenizer, header } = load('story.bin');
  const fx = fixture('story.json');

  it('tokenises exactly as the training script did', () => {
    for (const c of fx.encode) {
      expect(tokenizer.encode(c.text), c.text).toEqual(c.ids);
      expect(tokenizer.decode(c.ids).length).toBeGreaterThan(0);
    }
  });

  it('gives the same logits as the training script (an independent implementation in MLX)', () => {
    for (const c of fx.logits) {
      const { logits } = model.forward(c.ids);
      const V = header.config.vocab;
      const last = (c.ids.length - 1) * V;
      for (const [id, value] of c.top) expect(Math.abs(logits[last + id] - value), `token ${id}`).toBeLessThan(2e-3);
      // And the same order at the top.
      let best = 0;
      for (let v = 1; v < V; v++) if (logits[last + v] > logits[last + best]) best = v;
      expect(best).toBe(c.top[0][0]);
    }
  });

  it('agrees with its key–value cache on real text', () => {
    const ids = tokenizer.encode('Once upon a time a king had three daughters');
    const full = model.forward(ids).logits;
    const s = new Session(model);
    let step = new Float64Array(0);
    for (const id of ids) step = s.step(id);
    const V = header.config.vocab;
    for (let v = 0; v < V; v += 37) expect(step[v]).toBeCloseTo(full[(ids.length - 1) * V + v], 3);
  });

  it('has a vocabulary of single characters plus merges, each merge spelling a new token', () => {
    expect(tokenizer.size).toBe(header.config.vocab);
    expect(tokenizer.vocab.tokens.slice(0, ALPHABET.length).join('')).toBe(ALPHABET);
    expect(new Set(tokenizer.vocab.tokens).size).toBe(tokenizer.size);
  });
});

describe('quantisation', () => {
  it('rounds each row to within half a step of its own scale', () => {
    const v = Float32Array.from({ length: 40 }, (_, i) => Math.sin(i * 1.7) * (i < 20 ? 1 : 0.01));
    for (const bits of [8, 4, 2]) {
      const q = quantize(v, 2, bits);
      const levels = 2 ** (bits - 1) - 1;
      for (let i = 0; i < 40; i++) {
        const rowMax = i < 20 ? Math.max(...Array.from(v.slice(0, 20), Math.abs)) : Math.max(...Array.from(v.slice(20), Math.abs));
        expect(Math.abs(q.values[i] - v[i])).toBeLessThanOrEqual(rowMax / levels / 2 + 1e-7);
      }
      expect(q.bytes).toBe(Math.ceil((40 * bits) / 8) + 8);
    }
  });

  it('costs more loss the fewer bits are kept', () => {
    const { model, tokenizer } = load('story.bin');
    const ids = Int32Array.from(tokenizer.encode('The little girl walked into the dark wood, and there she met a wolf who asked her where she was going.'));
    const base = model.loss([ids]);
    const eight = quantizedCopy(model, 8).model.loss([ids]);
    const three = quantizedCopy(model, 3);
    expect(Math.abs(eight - base)).toBeLessThan(0.05);
    expect(three.model.loss([ids])).toBeGreaterThan(base);
    expect(three.bytes).toBeLessThan(quantizedCopy(model, 8).bytes);
  });
});

describe('the bundled facts model', () => {
  const { model, header } = load('facts.bin');
  it('gives the same logits as the training script, and reads one character per token', () => {
    expect(header.config.vocab).toBe(ALPHABET.length);
    for (const c of fixture('facts.json').logits) {
      const { logits } = model.forward(c.ids);
      const V = header.config.vocab;
      const last = (c.ids.length - 1) * V;
      for (const [id, value] of c.top) expect(Math.abs(logits[last + id] - value), `token ${id}`).toBeLessThan(2e-3);
    }
  });
});

describe('the bundled copying model', () => {
  const { model, header } = load('copy.bin');
  it('gives the same logits as the training script', () => {
    for (const c of fixture('copy.json').logits) {
      const { logits } = model.forward(c.ids);
      const V = header.config.vocab;
      const last = (c.ids.length - 1) * V;
      for (const [id, value] of c.top) expect(Math.abs(logits[last + id] - value), `token ${id}`).toBeLessThan(2e-3);
    }
  });
});

describe('the bundled tool model', () => {
  const { model, header } = load('tool.bin');
  it('gives the same logits as the training script', () => {
    for (const c of fixture('tool.json').logits) {
      const { logits } = model.forward(c.ids);
      const V = header.config.vocab;
      const last = (c.ids.length - 1) * V;
      for (const [id, value] of c.top) expect(Math.abs(logits[last + id] - value), `token ${id}`).toBeLessThan(2e-3);
    }
  });
});
