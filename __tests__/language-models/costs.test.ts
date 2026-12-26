import { describe, expect, it } from 'vitest';
import { PUBLISHED, cacheBytes, cacheNumbersPerToken, denseParameters, operationsPerToken, trainingCompute } from '@/lib/language-models/costs';
import { bestOfNKl } from '@/lib/language-models/reward';

const model = (id: string) => PUBLISHED.find((m) => m.id === id)!;
const near = (a: number, b: number, rel: number) => expect(Math.abs(a - b) / b).toBeLessThan(rel);

describe('published model arithmetic', () => {
  it('recovers the published parameter counts from the published shapes', () => {
    near(denseParameters({ layers: 96, width: 12288, heads: 96, headSize: 128, ffn: 4 * 12288, gated: false, vocab: 50257, context: 2048, tied: true }), model('gpt3').parameters, 0.01);
    near(denseParameters({ layers: 48, width: 1600, heads: 25, headSize: 64, ffn: 6400, gated: false, vocab: 50257, context: 1024, tied: true }), model('gpt2').parameters, 0.02);
    near(denseParameters({ layers: 126, width: 16384, heads: 128, kvHeads: 8, headSize: 128, ffn: 53248, gated: true, vocab: 128256, tied: false }), model('llama3').parameters, 0.01);
  });

  it('matches the published training compute with 6ND', () => {
    near(trainingCompute(model('gpt3')), model('gpt3').reportedCompute!, 0.01);
    near(trainingCompute(model('llama3')), model('llama3').reportedCompute!, 0.01);
  });

  it('sizes the key-value caches', () => {
    expect(cacheNumbersPerToken(model('deepseek3'))).toBe(61 * 576);
    expect(cacheNumbersPerToken(model('llama3'))).toBe(2 * 126 * 8 * 128);
    // Llama 3 405B at its full 128K context, 16-bit: about 63 GiB for one sequence.
    near(cacheBytes(model('llama3'), 131072) / 2 ** 30, 63, 0.01);
    expect(operationsPerToken(model('gpt3'), 0)).toBe(2 * 175e9);
  });

  it('gives the best-of-n drift', () => {
    expect(bestOfNKl(1)).toBe(0);
    expect(bestOfNKl(2)).toBeCloseTo(Math.log(2) - 0.5, 12);
  });
});
