/**
 * A deliberately crude reward for the best-of-n demo, and the drift of best-of-n sampling from the base model.
 */

const CHEERFUL = new Set(['happy', 'happily', 'glad', 'joy', 'joyful', 'merry', 'smile', 'smiled', 'smiling', 'laugh', 'laughed', 'laughing', 'delight', 'delighted', 'love', 'loved', 'lovely', 'sweet', 'kind', 'bright', 'sun', 'sunshine', 'gold', 'golden', 'beautiful', 'pretty', 'good', 'fine', 'warm', 'sing', 'sang', 'dance', 'danced', 'play', 'played', 'friend', 'friends']);

/** The number of cheerful words in a text. */
export function cheerfulness(text: string): number {
  return (text.toLowerCase().match(/[a-z]+/g) ?? []).filter((w) => CHEERFUL.has(w)).length;
}

/**
 * KL divergence, in nats, of best-of-n sampling from the base distribution, as usually quoted: log n − (n − 1)/n.
 * Beirami and others (2024) proved it is an upper bound.
 */
export function bestOfNKl(n: number): number {
  return Math.log(n) - (n - 1) / n;
}
