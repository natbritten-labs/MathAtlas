/**
 * What the module's opening room asks of the story model: how likely every piece is to come next, and where the
 * model looked in the text so far while it worked that out.
 */
import type { LoadedModel } from './weights';

/** One head's attention from the last piece of a text back to one earlier piece. */
export interface Look {
  /** layer × heads + head */
  head: number;
  /** The piece looked at, counted from the start of the text. */
  at: number;
  weight: number;
}

/** Threads fainter than this are not drawn, and not kept. A head's weights add up to 1. */
export const FAINT = 0.08;

const looksAbove = (weights: ArrayLike<number>, head: number, least = FAINT): Look[] =>
  Array.from(weights, (weight, at) => ({ head, at, weight })).filter((l) => l.weight >= least);

/**
 * Run the model on a text. `looks[k]` says where the model looked while weighing what comes after piece `from + k`,
 * and `logits` are its scores for the piece after the last one. `least` = 0 keeps every weight.
 */
export function weigh({ model }: LoadedModel, ids: readonly number[], from = ids.length - 1, least = FAINT): { logits: Float32Array; looks: Look[][] } {
  const { heads, vocab } = model.config;
  const T = ids.length;
  const { logits, caches } = model.forward(ids);
  const looks: Look[][] = [];
  for (let t = from; t < T; t++)
    looks.push(caches.flatMap(({ p }, l) => Array.from({ length: heads }, (_, h) =>
      looksAbove(p.subarray((h * T + t) * T, (h * T + t) * T + t + 1), l * heads + h, least)).flat()));
  return { logits: Float32Array.from(logits.subarray((T - 1) * vocab)), looks };
}

/** The share of all the attention (every head counted equally) that each piece got, most first. */
export function mostLookedAt(looks: readonly Look[], heads: number): { at: number; share: number }[] {
  const shares = new Map<number, number>();
  for (const { at, weight } of looks) shares.set(at, (shares.get(at) ?? 0) + weight / heads);
  return Array.from(shares, ([at, share]) => ({ at, share })).sort((a, b) => b.share - a.share);
}

/** Looks as text, three characters each: head, place and weight to one part in 90. */
const FIRST = 35; // '#', which needs no escaping and leaves 92 characters before '~'
export const packLooks = (looks: readonly Look[]) =>
  looks.map((l) => String.fromCharCode(FIRST + l.head, FIRST + l.at, FIRST + Math.round(l.weight * 90))).join('');
export const unpackLooks = (packed: string): Look[] =>
  Array.from({ length: packed.length / 3 }, (_, i) => ({
    head: packed.charCodeAt(3 * i) - FIRST, at: packed.charCodeAt(3 * i + 1) - FIRST, weight: (packed.charCodeAt(3 * i + 2) - FIRST) / 90,
  }));
