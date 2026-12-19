import { describe, expect, it } from 'vitest';
import { SkipGram, analogy, buildVocab, cosine, encodeTokens, nearestWords, ppmiEmbeddings, tokenizeWords, toyCorpus } from '@/lib/machine-learning/embeddings';
import { GPT2_SMALL, attention, layerNorm, pronounHead, sinusoidalPositions, softmaxRow, transformerBlock, transformerParameters, wordFeatures, matmul } from '@/lib/machine-learning/attention';
import { bpeVocabulary, decodeBpe, encodeBpe, preTokenize, trainBpe } from '@/lib/machine-learning/bpe';
import { NGramModel, NeuralCharModel, alphabetOf, bitsPerChar, entropyBits, generate, reshape } from '@/lib/machine-learning/charlm';
import { BESIROGLU_2024, HOFFMANN_2022, computeOptimal, scalingLoss } from '@/lib/machine-learning/scaling';
import { ALICE } from '@/lib/machine-learning/data/alice';
import { mulberry32 } from '@/lib/rl/random';

describe('word embeddings', () => {
  const tokens = tokenizeWords(toyCorpus(3000, 1));
  const vocab = buildVocab(tokens);
  const ids = encodeTokens(tokens, vocab);
  const id = (w: string) => vocab.index.get(w)!;

  it('skip-gram training lowers its loss and groups words used alike', () => {
    const sg = new SkipGram(ids, vocab.words.length, 16, 2, 5, 3, vocab.counts);
    const first = sg.train(200, 0.05);
    for (let i = 0; i < 60; i++) sg.train(500, 0.05);
    expect(sg.loss).toBeLessThan(first);
    const sim = (a: string, b: string) => cosine(sg.input[id(a)], sg.input[id(b)]);
    expect(sim('cat', 'dog')).toBeGreaterThan(sim('cat', 'queen'));
    expect(sim('king', 'queen')).toBeGreaterThan(sim('king', 'cheese'));
  });

  it('PPMI embeddings solve king − man + woman on the constructed corpus, and show why inputs are excluded', () => {
    const vecs = ppmiEmbeddings(ids, vocab.words.length, 2, 12);
    const top = analogy(vecs, id('man'), id('king'), id('woman'), true);
    expect(vocab.words[top[0].id]).toBe('queen');
    const honest = analogy(vecs, id('man'), id('king'), id('woman'), false);
    expect(['king', 'queen', 'woman']).toContain(vocab.words[honest[0].id]);
    expect(nearestWords(vecs, vecs[id('king')], 3, [id('king')]).length).toBe(3);
  });

  it('tokenises words and drops unknown ones', () => {
    expect(tokenizeWords("Alice's cat, the CAT.")).toEqual(["alice's", 'cat', 'the', 'cat']);
    const v = buildVocab(['a', 'b', 'a'], 2);
    expect(v.words).toEqual(['a']);
    expect(encodeTokens(['a', 'b'], v)).toEqual([0]);
  });
});

describe('attention', () => {
  it('matches a hand computation', () => {
    const Q = [[1, 0]];
    const K = [[1, 0], [0, 1]];
    const V = [[10, 0], [0, 10]];
    const { weights, output } = attention(Q, K, V);
    const w0 = Math.exp(1 / Math.SQRT2) / (Math.exp(1 / Math.SQRT2) + 1);
    expect(weights[0][0]).toBeCloseTo(w0, 12);
    expect(output[0][0]).toBeCloseTo(10 * w0, 12);
    expect(output[0][1]).toBeCloseTo(10 * (1 - w0), 12);
  });

  it('a causal mask hides the future and rows sum to one', () => {
    const X = [[1, 2], [0, 1], [3, -1]];
    const { weights } = attention(X, X, X, true);
    expect(weights[0][1]).toBe(0);
    expect(weights[1][2]).toBe(0);
    weights.forEach((r) => expect(r.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12));
    expect(softmaxRow([-Infinity, -Infinity])).toEqual([0.5, 0.5]);
  });

  it('without positions, permuting the tokens permutes the outputs', () => {
    const words = ['the', 'cat', 'chased', 'mice', 'because', 'it', 'was', 'hungry'];
    const { WQ, WK } = pronounHead(4);
    const run = (ws: string[]) => {
      const X = ws.map(wordFeatures);
      return attention(matmul(X, WQ), matmul(X, WK), X).output;
    };
    const perm = [7, 2, 5, 0, 1, 6, 3, 4];
    const a = run(words);
    const b = run(perm.map((i) => words[i]));
    perm.forEach((src, k) => b[k].forEach((v, c) => expect(v).toBeCloseTo(a[src][c], 12)));
  });

  it('the pronoun head sends "it" to the singular noun', () => {
    const words = ['the', 'cat', 'chased', 'the', 'mice', 'because', 'it', 'was', 'hungry'];
    const X = words.map(wordFeatures);
    const { WQ, WK } = pronounHead(4);
    const { weights } = attention(matmul(X, WQ), matmul(X, WK), X);
    const row = weights[6];
    expect(row.indexOf(Math.max(...row))).toBe(1);
  });

  it('sinusoidal positions: first entries sin 0 = 0, cos 0 = 1, and every vector has norm √(d/2)', () => {
    const P = sinusoidalPositions(20, 8);
    expect(P[0][0]).toBe(0);
    expect(P[0][1]).toBe(1);
    P.forEach((r) => expect(Math.hypot(...r)).toBeCloseTo(2, 10));
  });

  it('counts GPT-2 small parameters as 124,439,808', () => {
    expect(transformerParameters(GPT2_SMALL).total).toBe(124439808);
  });

  it('a transformer block keeps shapes and layer norm standardises', () => {
    const x = [[1, 2, 3, 4], [0, 1, 0, 1], [2, 2, 2, 3]];
    const t = transformerBlock(x, 2, 1);
    expect(t.afterMlp.length).toBe(3);
    expect(t.afterMlp[0].length).toBe(4);
    expect(t.weights[0][0][1]).toBe(0);
    const ln = layerNorm([1, 2, 3, 4]);
    expect(ln.reduce((a, b) => a + b, 0)).toBeCloseTo(0, 12);
  });
});

describe('byte-pair encoding', () => {
  it('round-trips any text, including text unseen in training', () => {
    const merges = trainBpe(ALICE.slice(0, 3000), 80);
    for (const t of [ALICE.slice(5000, 5600), 'zebra quokka!  spaced  ', '']) expect(decodeBpe(encodeBpe(t, merges))).toBe(t);
  });

  it('merges the most frequent pair first and shortens the text', () => {
    const merges = trainBpe('aaab aaab aaab', 2);
    expect(merges[0]).toMatchObject({ left: 'a', right: 'a', count: 6 });
    const text = ALICE.slice(0, 4000);
    const m = trainBpe(text, 150);
    expect(encodeBpe(text, m).length).toBeLessThan(0.6 * text.length);
    expect(bpeVocabulary(text, m).length).toBe(new Set(text).size + m.length);
    expect(preTokenize('the cat')).toEqual(['the', ' cat']);
  });
});

describe('character language models', () => {
  const split = Math.floor(ALICE.length * 0.9);
  const train = ALICE.slice(0, split);
  const test = ALICE.slice(split);
  const alphabet = alphabetOf(ALICE);

  it('n-gram probabilities sum to one and longer contexts help, up to a point', () => {
    const models = [1, 2, 3, 4, 6].map((n) => new NGramModel(train, n, alphabet));
    for (const m of models) expect(m.probs('alic').reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    const bits = models.map((m) => bitsPerChar(m, test, 5));
    expect(bits[1]).toBeLessThan(bits[0]);
    expect(bits[2]).toBeLessThan(bits[1]);
    expect(bits[0]).toBeLessThan(Math.log2(alphabet.length));
    const trainBits6 = bitsPerChar(models[4], train.slice(0, 4000), 5);
    expect(bits[4] - trainBits6).toBeGreaterThan(1);
  });

  it('the neural model trains to beat the unigram baseline', () => {
    const m = new NeuralCharModel(alphabet, 5, 8, 48, 1);
    const rng = mulberry32(2);
    const before = bitsPerChar(m, test, 5, 1500);
    for (let i = 0; i < 1500; i++) m.trainStep(train, 32, 0.01, rng);
    const after = bitsPerChar(m, test, 5, 1500);
    expect(after).toBeLessThan(before - 1);
    expect(after).toBeLessThan(bitsPerChar(new NGramModel(train, 1, alphabet), test, 5, 1500));
    expect(m.probs('alice').reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
  });

  it('sampling: temperature 1 and no truncation leaves p unchanged; temperature 0 is greedy; top-k and top-p truncate', () => {
    const p = [0.5, 0.3, 0.15, 0.05];
    reshape(p, { temperature: 1, topK: 4, topP: 1 }).forEach((v, i) => expect(v).toBeCloseTo(p[i], 12));
    expect(Array.from(reshape(p, { temperature: 0, topK: 4, topP: 1 }))).toEqual([1, 0, 0, 0]);
    const k2 = reshape(p, { temperature: 1, topK: 2, topP: 1 });
    expect(k2[0]).toBeCloseTo(0.625, 12);
    expect(k2[2]).toBe(0);
    const nucleus = reshape(p, { temperature: 1, topK: 4, topP: 0.8 });
    expect(nucleus[2]).toBe(0);
    expect(nucleus[1]).toBeCloseTo(0.375, 12);
    const hot = reshape(p, { temperature: 3, topK: 4, topP: 1 });
    expect(entropyBits(hot)).toBeGreaterThan(entropyBits(p));
    const rng = mulberry32(1);
    const counts = [0, 0, 0, 0];
    const model = { alphabet: 'abcd', probs: () => Float64Array.from(p) };
    for (const c of generate(model, '', 2000, { temperature: 1, topK: 4, topP: 1 }, rng)) counts['abcd'.indexOf(c)]++;
    counts.forEach((c, i) => expect(c / 2000).toBeCloseTo(p[i], 1));
  });
});

describe('scaling laws', () => {
  it('reproduces the Chinchilla fit and the compute-optimal split', () => {
    // Chinchilla: 70B parameters, 1.4T tokens.
    expect(scalingLoss(HOFFMANN_2022, 70e9, 1.4e12)).toBeCloseTo(1.69 + 406.4 / 70e9 ** 0.34 + 410.7 / 1.4e12 ** 0.28, 12);
    for (const fit of [HOFFMANN_2022, BESIROGLU_2024]) {
      const C = 6 * 70e9 * 1.4e12;
      const opt = computeOptimal(fit, C);
      expect(6 * opt.N * opt.D).toBeCloseTo(C, -10);
      for (const f of [0.5, 2]) expect(scalingLoss(fit, opt.N * f, opt.D / f)).toBeGreaterThan(opt.loss);
    }
    const ratio = (f: typeof HOFFMANN_2022) => {
      const o = computeOptimal(f, 6 * 70e9 * 1.4e12);
      return o.D / o.N;
    };
    // Besiroglu et al. find about 20 tokens per parameter, close to Chinchilla's own choice.
    expect(ratio(BESIROGLU_2024)).toBeGreaterThan(15);
    expect(ratio(BESIROGLU_2024)).toBeLessThan(30);
  });
});
