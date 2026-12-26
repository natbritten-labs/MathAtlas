/**
 * What a language model costs in memory and arithmetic, worked out from its configuration.
 *
 * Counting conventions: a multiply–add is two operations; a forward pass uses about 2 operations per weight per token,
 * and training (forward plus backward) about 6 (Kaplan and others, 2020), plus attention over the context. Memory for
 * weights is parameters × bytes per parameter; the key–value cache holds keys and values for every layer and every
 * token of context.
 */
import type { ModelConfig } from './model';

/** Work per token and per character for one of our own models, with a vocabulary of `cfg.vocab` tokens. */
export function vocabularyCost(cfg: ModelConfig, charactersPerToken: number): { perToken: number; perCharacter: number; table: number } {
  const body = cfg.layers * (4 * cfg.width * cfg.width + 2 * cfg.width * cfg.hidden);
  // The input table is a lookup (no arithmetic); the output layer multiplies by every row of it.
  const perToken = 2 * body + 2 * cfg.vocab * cfg.width;
  return { perToken, perCharacter: perToken / Math.max(1e-9, charactersPerToken), table: cfg.vocab * cfg.width };
}

export interface PublishedModel {
  id: string;
  name: string;
  year: number;
  /** Parameters as published. */
  parameters: number;
  /** Parameters used for each token, when that differs (mixture of experts). */
  active?: number;
  layers: number;
  width: number;
  heads: number;
  /** Key–value heads, when fewer than query heads (grouped-query attention). */
  kvHeads?: number;
  headSize: number;
  /** Numbers cached per token per layer, when the cache is compressed (multi-head latent attention). */
  cachePerLayer?: number;
  vocab: number;
  context: number;
  /** Training tokens as published. */
  trainingTokens: number;
  /** Training compute as published, in operations, if it was. */
  reportedCompute?: number;
  /** Anything else published about the training run. */
  reportedNote?: string;
  source: string;
}

/**
 * Configurations exactly as their makers published them. Retrieved 2026-12-25.
 * - GPT-2: Radford and others, "Language Models are Unsupervised Multitask Learners" (2019), table 2, and the released
 *   configuration (context 1,024, vocabulary 50,257).
 * - GPT-3: Brown and others, "Language Models are Few-Shot Learners" (2020), table 2.1 and appendix D.
 * - Llama 3 405B: Llama Team, Meta, "The Llama 3 Herd of Models" (2024), table 3 and section 3.
 * - DeepSeek-V3: DeepSeek-AI, "DeepSeek-V3 Technical Report" (arXiv 2412.19437, December 2024), sections 2 and 4 and
 *   table 1; the cache is 512 compressed numbers plus 64 for rotary positions per token per layer.
 */
export const PUBLISHED: readonly PublishedModel[] = [
  {
    id: 'gpt2',
    name: 'GPT-2 (largest)',
    year: 2019,
    parameters: 1.542e9,
    layers: 48,
    width: 1600,
    heads: 25,
    headSize: 64,
    vocab: 50257,
    context: 1024,
    trainingTokens: NaN,
    source: 'Radford and others, 2019',
  },
  {
    id: 'gpt3',
    name: 'GPT-3',
    year: 2020,
    parameters: 175e9,
    layers: 96,
    width: 12288,
    heads: 96,
    headSize: 128,
    vocab: 50257,
    context: 2048,
    trainingTokens: 300e9,
    reportedCompute: 3.14e23,
    source: 'Brown and others, 2020',
  },
  {
    id: 'llama3',
    name: 'Llama 3 405B',
    year: 2024,
    parameters: 405e9,
    layers: 126,
    width: 16384,
    heads: 128,
    kvHeads: 8,
    headSize: 128,
    vocab: 128000,
    context: 131072,
    trainingTokens: 15.6e12,
    reportedCompute: 3.8e25,
    source: 'Llama Team, Meta, 2024',
  },
  {
    id: 'deepseek3',
    name: 'DeepSeek-V3',
    year: 2024,
    parameters: 671e9,
    active: 37e9,
    layers: 61,
    width: 7168,
    heads: 128,
    headSize: 128,
    cachePerLayer: 576,
    vocab: 129280,
    context: 131072,
    trainingTokens: 14.8e12,
    reportedNote: '2.788 million H800 GPU hours for the full training run, $5.576 million at an assumed $2 per GPU hour, excluding earlier research and experiments',
    source: 'DeepSeek-AI, 2024',
  },
];

/** Bytes to hold the weights at a given number of bits per parameter. */
export function weightBytes(m: PublishedModel, bitsPerParameter: number): number {
  return (m.parameters * bitsPerParameter) / 8;
}

/** Numbers stored in the key–value cache for one token of context, over all layers. */
export function cacheNumbersPerToken(m: PublishedModel): number {
  if (m.cachePerLayer) return m.layers * m.cachePerLayer;
  return 2 * m.layers * (m.kvHeads ?? m.heads) * m.headSize;
}

/** Bytes of key–value cache for `tokens` of context at `bitsPerNumber` (16 for bfloat16). */
export function cacheBytes(m: PublishedModel, tokens: number, bitsPerNumber = 16): number {
  return (cacheNumbersPerToken(m) * tokens * bitsPerNumber) / 8;
}

/**
 * Operations to produce one token with `context` tokens already in the cache: two per active weight, plus attention,
 * which compares the new query with every cached key and mixes every cached value (2 × 2 × layers × heads × head size
 * per token of context).
 */
export function operationsPerToken(m: PublishedModel, context: number): number {
  return 2 * (m.active ?? m.parameters) + 4 * m.layers * m.heads * m.headSize * context;
}

/** The usual estimate of training compute: 6 operations per active parameter per training token. */
export function trainingCompute(m: PublishedModel): number {
  return 6 * (m.active ?? m.parameters) * m.trainingTokens;
}

/**
 * Parameters of a standard decoder-only transformer from its shape: attention (queries and outputs at full width, keys
 * and values at kvHeads × headSize), a feed-forward block of the given width (`gated` for the three-matrix SwiGLU form)
 * and the token tables (`tied` when input and output share one).
 */
export function denseParameters(p: { layers: number; width: number; heads: number; kvHeads?: number; headSize: number; ffn: number; gated: boolean; vocab: number; context?: number; tied: boolean }): number {
  const q = p.heads * p.headSize;
  const kv = (p.kvHeads ?? p.heads) * p.headSize;
  const attention = 2 * p.width * q + 2 * p.width * kv;
  const mlp = (p.gated ? 3 : 2) * p.width * p.ffn;
  const tables = (p.tied ? 1 : 2) * p.vocab * p.width + (p.context ?? 0) * p.width;
  return p.layers * (attention + mlp) + tables;
}
