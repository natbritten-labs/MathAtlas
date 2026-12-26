import { describe, expect, it } from 'vitest';
import { Model, Session, gelu, parameterCount, softmax, type ModelConfig } from '@/lib/language-models/model';
import { Trainer } from '@/lib/language-models/train';
import { makeRandom } from '@/lib/quantum-mechanics/random';

const tiny: ModelConfig = { vocab: 11, context: 8, width: 8, layers: 2, heads: 2, hidden: 12 };

function tinyModel(seed = 1, precision: 32 | 64 = 64) {
  const data = precision === 64 ? new Float64Array(parameterCount(tiny)) : new Float32Array(parameterCount(tiny));
  const m = new Model(tiny, data).initialise(makeRandom(seed));
  // Larger random weights than a fresh model, so every path carries signal, and norms away from 1.
  const r = makeRandom(seed + 99);
  for (let i = 0; i < m.data.length; i++) m.data[i] += (r() - 0.5) * 0.6;
  return m;
}

describe('the transformer', () => {
  it('counts parameters the standard way', () => {
    // V·d + C·d + L·(4d² + 2·d·h + 4d) + 2d
    const { vocab: V, context: C, width: d, layers: L, hidden: h } = tiny;
    expect(parameterCount(tiny)).toBe(V * d + C * d + L * (4 * d * d + 2 * d * h + 4 * d) + 2 * d);
  });

  it('is causal: later tokens never change earlier logits', () => {
    const m = tinyModel();
    const a = m.forward([1, 2, 3, 4, 5]).logits;
    const b = m.forward([1, 2, 3, 9, 0]).logits;
    for (let i = 0; i < 3 * tiny.vocab; i++) expect(b[i]).toBeCloseTo(a[i], 12);
    expect(Math.abs(b[3 * tiny.vocab] - a[3 * tiny.vocab])).toBeGreaterThan(1e-6);
  });

  it('has attention rows that are probability distributions over the past', () => {
    const m = tinyModel();
    const { trace } = m.forward([3, 1, 4, 1, 5, 9], { trace: true });
    for (const layer of trace!.attention)
      for (const P of layer)
        for (let t = 0; t < 6; t++) {
          let s = 0;
          for (let u = 0; u < 6; u++) {
            if (u > t) expect(P[t * 6 + u]).toBe(0);
            s += P[t * 6 + u];
          }
          expect(s).toBeCloseTo(1, 12);
        }
  });

  it('matches its gradient against finite differences for every kind of parameter', () => {
    const m = tinyModel(3);
    const seqs = [Int32Array.from([1, 4, 2, 7, 3, 3, 9]), Int32Array.from([0, 10, 5, 5, 2])];
    const masks = [Float64Array.from([1, 1, 0, 1, 1, 1]), Float64Array.from([1, 0, 1, 1])];
    const grad = new Float64Array(m.data.length);
    m.lossAndGradient(seqs, grad, { masks });
    const r = makeRandom(5);
    const names = ['wte', 'wpe', 'h0.ln1.g', 'h0.ln1.b', 'h0.wq', 'h0.wk', 'h0.wv', 'h0.wo', 'h1.ln2.g', 'h1.ln2.b', 'h1.w1', 'h1.w2', 'lnf.g', 'lnf.b'];
    for (const name of names) {
      const v = m.view(name);
      const base = v.byteOffset / 8 - m.data.byteOffset / 8;
      for (let trial = 0; trial < 4; trial++) {
        const i = base + Math.floor(r() * v.length);
        const keep = m.data[i];
        const h = 1e-5;
        m.data[i] = keep + h;
        const up = m.loss(seqs, masks);
        m.data[i] = keep - h;
        const down = m.loss(seqs, masks);
        m.data[i] = keep;
        const numeric = (up - down) / (2 * h);
        expect(Math.abs(grad[i] - numeric), `${name}[${i - base}]`).toBeLessThan(1e-7 + 1e-5 * Math.abs(numeric));
      }
    }
  });

  it('freezes the layers below trainFrom', () => {
    const m = tinyModel(4);
    const grad = new Float64Array(m.data.length);
    m.lossAndGradient([Int32Array.from([1, 2, 3, 4, 5])], grad, { trainFrom: 1 });
    const zero = (name: string) => m.view(name).every((_, i) => grad[m.view(name).byteOffset / 8 - m.data.byteOffset / 8 + i] === 0);
    expect(zero('wte')).toBe(true);
    expect(zero('h0.wq')).toBe(true);
    expect(zero('h1.wq')).toBe(false);
  });

  it('gives the same logits with a key–value cache as with a full pass', () => {
    const m = tinyModel(6, 32);
    const tokens = [2, 7, 1, 8, 2, 8, 1, 8];
    const full = m.forward(tokens).logits;
    const s = new Session(m);
    tokens.forEach((tok, t) => {
      const step = s.step(tok);
      for (let v = 0; v < tiny.vocab; v++) expect(step[v]).toBeCloseTo(full[t * tiny.vocab + v], 4);
    });
    expect(s.full).toBe(true);
    expect(() => s.step(1)).toThrow();
  });

  it('decomposes the final logit exactly into the pieces written to the residual stream', () => {
    const m = tinyModel(8);
    const tokens = [5, 3, 9, 1, 2];
    const { logits, trace } = m.forward(tokens, { trace: true });
    const t = 4;
    const d = tiny.width;
    const rstd = trace!.finalRstd[t];
    for (const tok of [0, 7]) {
      const at = (a: ArrayLike<number>) => Array.from({ length: d }, (_, j) => a[t * d + j]);
      let sum = m.directLogit(at(trace!.residual[0]), rstd, tok) + m.biasLogit(tok);
      for (let l = 0; l < tiny.layers; l++) {
        for (const w of trace!.headWrite[l]) sum += m.directLogit(at(w), rstd, tok);
        sum += m.directLogit(at(trace!.mlpWrite[l]), rstd, tok);
      }
      expect(sum).toBeCloseTo(logits[t * tiny.vocab + tok], 9);
    }
    // The logit lens on the final stream is the model's own output.
    const lens = m.unembed(Array.from({ length: d }, (_, j) => trace!.residual[tiny.layers][t * d + j]));
    expect(lens[3]).toBeCloseTo(logits[t * tiny.vocab + 3], 9);
  });

  it('changes nothing when a head is switched off and then patched back with its own output', () => {
    const m = tinyModel(9);
    const tokens = [1, 2, 3, 4, 5, 6];
    const clean = m.forward(tokens, { trace: true });
    const head = 1 * tiny.heads + 0;
    const off = m.forward(tokens, { ablate: new Set([head]) }).logits;
    const back = m.forward(tokens, { ablate: new Set([head]), headPatch: new Map([[head, clean.trace!.headOut[1][0]]]) }).logits;
    let moved = 0;
    for (let i = 0; i < clean.logits.length; i++) {
      moved = Math.max(moved, Math.abs(off[i] - clean.logits[i]));
      expect(back[i]).toBeCloseTo(clean.logits[i], 9);
    }
    expect(moved).toBeGreaterThan(1e-4);
  });

  it('rejects tokens outside the vocabulary and sequences longer than the context', () => {
    const m = tinyModel();
    expect(() => m.forward([1, 99])).toThrow();
    expect(() => m.forward(new Array(9).fill(1))).toThrow();
  });

  it('learns a repeating pattern with AdamW', () => {
    const m = new Model(tiny, new Float32Array(parameterCount(tiny))).initialise(makeRandom(2));
    const stream = Array.from({ length: 400 }, (_, i) => [1, 2, 3, 4, 5][i % 5]);
    const t = new Trainer(m, stream, makeRandom(3), 4);
    const first = t.step({ learningRate: 0.02 }).loss;
    let last = first;
    for (let i = 0; i < 150; i++) last = t.step({ learningRate: 0.02, clip: 1 }).loss;
    expect(first).toBeGreaterThan(2);
    expect(last).toBeLessThan(0.2);
  });

  it('has a smooth GELU with the known values', () => {
    expect(gelu(0)).toBe(0);
    expect(gelu(10)).toBeCloseTo(10, 9);
    expect(gelu(-10)).toBeCloseTo(0, 9);
    expect(gelu(1)).toBeCloseTo(0.841192, 5);
    const p = softmax([1, 2, 3], 1);
    expect(p[2]).toBeCloseTo(Math.exp(3) / (Math.exp(1) + Math.exp(2) + Math.exp(3)), 12);
  });
});
