/**
 * Tag systems (Post 1943, "Formal reductions of the general combinatorial decision problem"; the
 * idea dates from Post's work of 1920–21) and cyclic tag systems (Cook 2004).
 *
 * An m-tag system reads the first symbol of a word, deletes the first m symbols and appends the
 * production for the symbol it read. It halts when the word is shorter than m or begins with a
 * symbol that has no production. Minsky (1961) showed 2-tag systems are universal; Cocke and Minsky
 * (1964) simplified the proof.
 */

export interface TagSystem {
  m: number;
  /** Production for each symbol; symbols without one halt the system. */
  rules: Record<string, string>;
}

export interface TagRun {
  /** The words, from the start, at most `keep` of them (the latest). */
  words: string[];
  steps: number;
  halted: boolean;
  /** Set when the word repeated exactly (a cycle), with its period. */
  period: number | null;
  /** True if the word grew past the length cap. */
  tooLong: boolean;
  finalWord: string;
}

/** Parse "a -> bc" lines (one per symbol). Throws on malformed input. */
export function parseTagRules(text: string): Record<string, string> {
  const rules: Record<string, string> = {};
  for (const [k, raw] of text.split('\n').entries()) {
    const line = raw.trim();
    if (!line) continue;
    const m = /^(\S)\s*(?:->|→)\s*(\S*)$/.exec(line);
    if (!m) throw new Error(`line ${k + 1}: a rule looks like  a -> bc`);
    const out = m[2] === 'ε' ? '' : m[2];
    if (out.length > 40) throw new Error(`line ${k + 1}: keep productions to 40 symbols`);
    rules[m[1]] = out;
  }
  return rules;
}

/** One step, or null if the word halts. */
export function tagStep(t: TagSystem, word: string): string | null {
  if (word.length < t.m) return null;
  const p = t.rules[word[0]];
  if (p === undefined) return null;
  return word.slice(t.m) + p;
}

/** Run up to `maxSteps`, detecting exact repeats and stopping if the word passes `maxLength`. */
export function runTag(t: TagSystem, start: string, maxSteps = 10_000, maxLength = 20_000, keep = 400): TagRun {
  const words = [start];
  const seen = new Map<string, number>([[start, 0]]);
  let w = start;
  let steps = 0;
  let period: number | null = null;
  let tooLong = false;
  while (steps < maxSteps) {
    const next = tagStep(t, w);
    if (next === null) break;
    w = next;
    steps++;
    words.push(w);
    if (words.length > keep) words.shift();
    if (w.length > maxLength) {
      tooLong = true;
      break;
    }
    if (w.length <= 400) {
      const prev = seen.get(w);
      if (prev !== undefined) {
        period = steps - prev;
        break;
      }
      if (seen.size < 50_000) seen.set(w, steps);
    }
  }
  return { words, steps, halted: tagStep(t, w) === null, period, tooLong, finalWord: w };
}

/**
 * Post's 3-tag system with a → aa, b → bbab, which he could not analyse; whether it halts or
 * cycles from every start is still open (De Mol, "Tag systems and Collatz-like functions",
 * Theoretical Computer Science 390, 2008).
 */
export const POST_TAG: TagSystem = { m: 3, rules: { a: 'aa', b: 'bbab' } };

/**
 * A cyclic tag system: productions are used in rotation; a leading 1 appends the current
 * production, a leading 0 appends nothing, and the first symbol is always deleted. Cook used these
 * to show Rule 110 is universal.
 */
export function runCyclicTag(productions: readonly string[], start: string, maxSteps = 1000, maxLength = 4000): { words: string[]; halted: boolean } {
  const words = [start];
  let w = start;
  for (let k = 0; k < maxSteps && w.length > 0 && w.length <= maxLength; k++) {
    const p = productions[k % productions.length];
    w = w.slice(1) + (w[0] === '1' ? p : '');
    words.push(w);
  }
  return { words, halted: w.length === 0 };
}
