/**
 * The invented world of the facts model: people, the towns they live in and their trades. Each person in the training
 * text was mentioned a set number of times (1, 2, 4, 8 or 16); some were never mentioned. The format matches
 * scripts/train-language-model.py (facts).
 */

export interface Person {
  name: string;
  town: string;
  trade: string;
  /** How many times the training text asked about this person (0: never). */
  count: number;
}

export type FactKind = 'town' | 'trade';

export function question(name: string, kind: FactKind): string {
  return kind === 'town' ? `Q: Where does ${name} live?\nA:` : `Q: What is the trade of ${name}?\nA:`;
}

export function note(name: string, kind: FactKind, value: string): string {
  return kind === 'town' ? `Note: ${name} lives in ${value}.\n` : `Note: ${name} is a ${value}.\n`;
}

export function truth(p: Person, kind: FactKind): string {
  return kind === 'town' ? p.town : p.trade;
}

/**
 * The answer in a reply (text after "A:") and the model's confidence in it: the product of the probabilities of the
 * characters it chose, up to the full stop.
 */
export function readAnswer(reply: string, probs: readonly number[]): { answer: string; confidence: number } {
  const end = reply.indexOf('.');
  const upTo = end < 0 ? reply.length : end + 1;
  let c = 1;
  for (let i = 0; i < Math.min(upTo, probs.length); i++) c *= probs[i];
  return { answer: reply.slice(0, end < 0 ? reply.length : end).trim(), confidence: c };
}

/** Expected calibration error: bins of confidence, weighted gap between mean confidence and accuracy. */
export function calibrationError(points: readonly { confidence: number; right: boolean }[], bins = 10): number {
  if (!points.length) return NaN;
  let total = 0;
  for (let b = 0; b < bins; b++) {
    const inBin = points.filter((p) => Math.min(bins - 1, Math.floor(p.confidence * bins)) === b);
    if (!inBin.length) continue;
    const conf = inBin.reduce((s, p) => s + p.confidence, 0) / inBin.length;
    const acc = inBin.filter((p) => p.right).length / inBin.length;
    total += (inBin.length / points.length) * Math.abs(conf - acc);
  }
  return total;
}
