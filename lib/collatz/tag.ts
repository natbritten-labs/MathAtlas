/**
 * Tag systems, and Liesbeth De Mol's 2-tag system that computes the Collatz function.
 *
 * A tag system with deletion number ν reads the first symbol of a word, appends that symbol's
 * production to the end, and deletes the first ν symbols; it stops when the word is shorter than ν.
 * Emil Post studied them from 1920–21 and published them in "Formal reductions of the general
 * combinatorial decision problem", Amer. J. Math. 65 (1943) 197–215.
 *
 * De Mol ("Tag systems and Collatz-like functions", Theoretical Computer Science 390 (2008) 92–101,
 * Theorem 2.1, as quoted in Lagarias, "The 3x + 1 problem: an overview", 2010) gives the 2-tag
 * system with productions a → bc, b → a, c → aaa. Started on aⁿ it reaches the word a^{T(n)}, where
 * T(n) = n/2 for even n and (3n + 1)/2 for odd n, before any other all-a word; so the Collatz
 * conjecture is the statement that from every aⁿ the system reaches the single letter a.
 */

export interface TagSystem {
  deletion: number;
  /** The alphabet, in display order; symbols are their indices. */
  alphabet: string;
  /** productions[i] is the word appended on reading symbol i, as indices. */
  productions: number[][];
}

/** De Mol's 2-tag system for the Collatz function: a → bc, b → a, c → aaa. */
export const DE_MOL: TagSystem = { deletion: 2, alphabet: 'abc', productions: [[1, 2], [0], [0, 0, 0]] };

/** A running tag system on a queue that grows as needed. */
export class TagRun {
  readonly system: TagSystem;
  private buf: Uint8Array;
  private start = 0;
  private end = 0;
  steps = 0;
  /** Number of symbols other than the first letter (a) in the word, kept up to date. */
  private others = 0;

  constructor(system: TagSystem, word: number[]) {
    this.system = system;
    this.buf = new Uint8Array(Math.max(64, word.length * 2));
    for (const s of word) this.push(s);
  }

  get length(): number {
    return this.end - this.start;
  }

  get halted(): boolean {
    return this.length < this.system.deletion;
  }

  /** True if every symbol is the first letter (a) and the word is non-empty. */
  get uniform(): boolean {
    return this.length > 0 && this.others === 0;
  }

  private push(s: number) {
    if (this.end >= this.buf.length) {
      const live = this.buf.subarray(this.start, this.end);
      const bigger = new Uint8Array(Math.max(64, live.length * 2 + 16));
      bigger.set(live);
      this.end -= this.start;
      this.start = 0;
      this.buf = bigger;
    }
    this.buf[this.end++] = s;
    if (s !== 0) this.others++;
  }

  private shift() {
    if (this.buf[this.start] !== 0) this.others--;
    this.start++;
  }

  /** One step: append the production of the first symbol, delete ν symbols. False if halted. */
  step(): boolean {
    if (this.halted) return false;
    const first = this.buf[this.start];
    for (const s of this.system.productions[first]) this.push(s);
    for (let i = 0; i < this.system.deletion; i++) this.shift();
    this.steps++;
    return true;
  }

  /** The word as letters, truncated to `limit` symbols (with an ellipsis if longer). */
  word(limit = 200): string {
    const n = Math.min(this.length, limit);
    let s = '';
    for (let i = 0; i < n; i++) s += this.system.alphabet[this.buf[this.start + i]];
    return this.length > limit ? `${s}…` : s;
  }

  /** The symbols of the word, as indices, up to `limit`. */
  symbols(limit = 200): number[] {
    return Array.from(this.buf.subarray(this.start, this.start + Math.min(this.length, limit)));
  }
}

/** The word aⁿ. */
export function unary(n: number): number[] {
  return new Array(Math.max(0, n)).fill(0);
}

/**
 * Run De Mol's system from aⁿ until the word is all a's again (or halts, or `maxSteps` pass), and
 * return the new length with the steps taken. For n ≥ 2 the length is T(n).
 */
export function tagCollatzStep(n: number, maxSteps = 10_000_000): { length: number; steps: number } | null {
  if (!Number.isSafeInteger(n) || n < 1) throw new RangeError('tagCollatzStep needs a positive integer');
  const run = new TagRun(DE_MOL, unary(n));
  if (run.halted) return { length: run.length, steps: 0 };
  do {
    if (!run.step()) break;
    if (run.steps >= maxSteps) return null;
  } while (!run.uniform && !run.halted);
  return { length: run.length, steps: run.steps };
}
