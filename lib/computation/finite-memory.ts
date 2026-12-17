/**
 * What finite memory cannot do. Two non-regular languages, aⁿbⁿ and balanced brackets, are given
 * here as machines with an unbounded counter (an "infinite DFA": one state per value of the
 * counter, plus a dead state). Comparing a finite automaton with such a machine pair by pair finds
 * the shortest word the automaton gets wrong without listing words, which makes it fast enough to
 * test every DFA with up to four states (about a million of them).
 *
 * Also here: the pumping-lemma attack on a DFA that claims to recognise one of these languages
 * (Bar-Hillel, Perles and Shamir, "On formal properties of simple phrase structure grammars",
 * 1961), using the loop the DFA's own run must contain.
 */

import { accepts, completeDFA, findPumpingSplit, isAnBn, isBalanced, runDFA, type Automaton, type PumpSplit } from './automata';

/** A language recognised by a counter machine: integer states, −1 is the dead state. */
export interface CounterLanguage {
  id: 'anbn' | 'brackets';
  name: string;
  /** The two symbols, the "push" one first: a and b, or ( and ). */
  alphabet: [string, string];
  start: number;
  /** The next state on symbol index 0 or 1. */
  step(state: number, symbol: 0 | 1): number;
  accept(state: number): boolean;
  /** Membership test on a whole word. */
  contains(word: string): boolean;
}

/**
 * aⁿbⁿ (n ≥ 0). State 2i: read aⁱ so far. State 2d + 1: reading b's, d more needed.
 */
export const ANBN: CounterLanguage = {
  id: 'anbn',
  name: 'aⁿbⁿ',
  alphabet: ['a', 'b'],
  start: 0,
  step(s, c) {
    if (s < 0) return -1;
    if (s % 2 === 0) {
      const i = s / 2;
      if (c === 0) return 2 * (i + 1);
      return i > 0 ? 2 * (i - 1) + 1 : -1;
    }
    const d = (s - 1) / 2;
    if (c === 0) return -1;
    return d > 0 ? 2 * (d - 1) + 1 : -1;
  },
  accept: (s) => s === 0 || s === 1,
  contains: isAnBn,
};

/** Balanced brackets over ( and ). State d is the current depth. */
export const BRACKETS: CounterLanguage = {
  id: 'brackets',
  name: 'balanced brackets',
  alphabet: ['(', ')'],
  start: 0,
  step(s, c) {
    if (s < 0) return -1;
    if (c === 0) return s + 1;
    return s > 0 ? s - 1 : -1;
  },
  accept: (s) => s === 0,
  contains: (w) => isBalanced(w),
};

/**
 * The shortest word (shortest first, then in alphabet order) on which a DFA over the language's
 * two symbols disagrees with the language, searching up to `maxLength`; null if none. Missing
 * edges go to an implicit dead state. Breadth-first over pairs (DFA state, counter state).
 */
export function shortestMistake(a: Automaton, lang: CounterLanguage, maxLength = 40): string | null {
  const step = (q: number | null, c: 0 | 1): number | null => {
    if (q === null) return null;
    const e = a.edges.find((x) => x.from === q && x.symbol === lang.alphabet[c]);
    return e ? e.to : null;
  };
  const acc = (q: number | null) => q !== null && a.accepting[q];
  const key = (q: number | null, s: number) => `${q}|${s}`;
  const seen = new Set([key(a.start, lang.start)]);
  let level: [number | null, number, string][] = [[a.start, lang.start, '']];
  for (let len = 0; len <= maxLength && level.length; len++) {
    const next: [number | null, number, string][] = [];
    for (const [q, s, w] of level) {
      if (acc(q) !== lang.accept(s)) return w;
      for (const c of [0, 1] as const) {
        const nq = step(q, c);
        const ns = lang.step(s, c);
        const k = key(nq, ns);
        if (seen.has(k)) continue;
        seen.add(k);
        next.push([nq, ns, w + lang.alphabet[c]]);
      }
    }
    level = next;
  }
  return null;
}

export interface EnumerationStats {
  /** Machines checked so far. */
  checked: number;
  /** histogram[L] = machines whose first mistake is on a word of length L. */
  histogram: number[];
  /** Machines with no mistake up to the search length (always 0 in practice; kept for honesty). */
  survivors: number;
  /** The longest first-mistake length seen, and the first machine (table code, accepting mask) that reached it. */
  best: { length: number; table: number; mask: number } | null;
}

/**
 * Every complete DFA with n states (start 0) over two symbols, tested against a counter language
 * in chunks. Machines are numbered by a transition-table code t < n^(2n) (cell q·2 + c holds the
 * target of state q on symbol c, in base n) and an accepting mask < 2ⁿ, the same order as
 * allDFAs. One breadth-first search per table serves all 2ⁿ masks: for each state it records the
 * shortest word reaching it while the language accepts, and while it rejects.
 */
export class DfaEnumeration {
  readonly tables: number;
  readonly total: number;
  /** The next table code to check. */
  table = 0;
  readonly stats: EnumerationStats;
  private readonly maxLength: number;
  private readonly delta: Int32Array;
  private readonly minIn: Int32Array;
  private readonly minOut: Int32Array;

  constructor(
    readonly n: number,
    readonly lang: CounterLanguage,
    maxLength = 4 * n + 8,
  ) {
    if (!Number.isInteger(n) || n < 1 || n > 4) throw new Error('n must be 1 to 4');
    this.tables = n ** (2 * n);
    this.total = this.tables * 2 ** n;
    this.maxLength = maxLength;
    this.delta = new Int32Array(2 * n);
    this.minIn = new Int32Array(n);
    this.minOut = new Int32Array(n);
    this.stats = { checked: 0, histogram: Array(maxLength + 2).fill(0), survivors: 0, best: null };
  }

  get done(): boolean {
    return this.table >= this.tables;
  }

  /** Check the machines of up to `count` more tables; returns the number of machines checked. */
  advance(count: number): number {
    const { n, delta, minIn, minOut, lang } = this;
    const INF = 1 << 30;
    let checked = 0;
    for (let k = 0; k < count && this.table < this.tables; k++, this.table++) {
      let code = this.table;
      for (let cell = 0; cell < 2 * n; cell++) {
        delta[cell] = code % n;
        code = Math.floor(code / n);
      }
      minIn.fill(INF);
      minOut.fill(INF);
      // BFS over (q, s) by word length.
      const seen = new Set<number>();
      const width = 2 * this.maxLength + 4;
      const enc = (q: number, s: number) => q * width + (s + 1);
      let level: number[] = [0, lang.start];
      seen.add(enc(0, lang.start));
      for (let len = 0; len <= this.maxLength && level.length; len++) {
        const next: number[] = [];
        for (let i = 0; i < level.length; i += 2) {
          const q = level[i];
          const s = level[i + 1];
          if (lang.accept(s)) {
            if (minIn[q] === INF) minIn[q] = len;
          } else if (minOut[q] === INF) minOut[q] = len;
          for (const c of [0, 1] as const) {
            const nq = delta[2 * q + c];
            let ns = lang.step(s, c);
            // A counter this large cannot come back to accepting within the search length.
            if (ns > width - 6) ns = -1;
            const e = enc(nq, ns);
            if (seen.has(e)) continue;
            seen.add(e);
            next.push(nq, ns);
          }
        }
        level = next;
      }
      for (let mask = 0; mask < 2 ** n; mask++) {
        let first = INF;
        for (let q = 0; q < n; q++) {
          // An accepting state is wrong where the language rejects, and vice versa.
          const m = (mask >> q) & 1 ? minOut[q] : minIn[q];
          if (m < first) first = m;
        }
        if (first === INF) this.stats.survivors++;
        else {
          this.stats.histogram[first]++;
          if (!this.stats.best || first > this.stats.best.length) this.stats.best = { length: first, table: this.table, mask };
        }
        checked++;
      }
    }
    this.stats.checked += checked;
    return checked;
  }

  /** The automaton with a given table code and accepting mask. */
  machine(table: number, mask: number): Automaton {
    const { n, lang } = this;
    const edges = [];
    let code = table;
    for (let cell = 0; cell < 2 * n; cell++) {
      edges.push({ from: Math.floor(cell / 2), to: code % n, symbol: lang.alphabet[cell % 2] });
      code = Math.floor(code / n);
    }
    return { states: n, alphabet: [...lang.alphabet], start: 0, accepting: Array.from({ length: n }, (_, q) => ((mask >> q) & 1) === 1), edges };
  }
}

export interface PumpingAttack {
  /** The pumping length used: the number of states of the completed DFA. */
  p: number;
  /** The word fed to the machine: aᵖbᵖ (or (ᵖ)ᵖ), which is in the language. */
  word: string;
  /** Where the run repeats a state inside the first p symbols. */
  split: PumpSplit;
  /** Does the DFA accept the word? */
  acceptsWord: boolean;
  /** A word the DFA gets wrong, and whether that word belongs to the language. */
  wrongWord: string;
  wrongIsInLanguage: boolean;
  /** How many copies of the loop the wrong word has (1 = the word itself). */
  copies: number;
}

/**
 * The pumping argument run against a DFA that claims to recognise the language. With p states,
 * reading the p leading symbols of aᵖbᵖ passes through p + 1 states, so one repeats; the loop y
 * between the visits is a block of a's, and the DFA treats x yⁱ z the same for every i. Only i = 1
 * is in the language, so the DFA is wrong on aᵖbᵖ (if it rejects it) or on x z (if it accepts it).
 */
export function pumpingAttack(input: Automaton, lang: CounterLanguage): PumpingAttack {
  const a = completeDFA(input);
  const p = a.states;
  const [up, down] = lang.alphabet;
  const word = up.repeat(p) + down.repeat(p);
  const split = findPumpingSplit(a, word);
  if (!split) throw new Error('a run of length 2p always repeats a state');
  const acceptsWord = runDFA(a, word).accepted;
  if (!acceptsWord) return { p, word, split, acceptsWord, wrongWord: word, wrongIsInLanguage: true, copies: 1 };
  const wrongWord = split.x + split.z;
  return { p, word, split, acceptsWord, wrongWord, wrongIsInLanguage: lang.contains(wrongWord), copies: 0 };
}

/** The word x yⁱ z. */
export const pump = (s: PumpSplit, i: number) => s.x + s.y.repeat(Math.max(0, i)) + s.z;

/** Does the DFA agree with itself on x z, x y z, x y² z, …? (It always does; tests check it.) */
export function pumpingConsistent(a: Automaton, s: PumpSplit, upTo = 4): boolean {
  const first = accepts(a, pump(s, 0));
  for (let i = 1; i <= upTo; i++) if (accepts(a, pump(s, i)) !== first) return false;
  return true;
}
