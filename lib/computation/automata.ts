/**
 * Finite automata: deterministic and nondeterministic, with ε-moves.
 *
 * One representation serves both kinds. States are 0 … n − 1; each edge carries one input symbol
 * (a single character) or ε (the empty string ''). An automaton is a DFA when no state has an ε-edge
 * or two edges on the same symbol; a missing edge in a DFA goes to an implicit dead state that
 * rejects everything. Everything here is exact and finite: the subset construction and the
 * enumerations take caps, and report when a cap was reached instead of running away.
 *
 * Sources for the constructions: Rabin and Scott, "Finite automata and their decision problems"
 * (IBM Journal, 1959) for nondeterminism and the subset construction; Moore, "Gedanken-experiments
 * on sequential machines" (1956) for partition-refinement minimisation; Myhill (1957) and Nerode
 * (1958) for the characterisation by distinguishable prefixes.
 */

export const EPSILON = '';

export interface Edge {
  from: number;
  to: number;
  /** One character, or '' for an ε-move. */
  symbol: string;
}

export interface Automaton {
  /** Number of states; states are 0 … states − 1. */
  states: number;
  /** Input symbols, one character each, in display order. */
  alphabet: string[];
  start: number;
  accepting: boolean[];
  edges: Edge[];
  /** Optional display names for the states. */
  names?: string[];
}

/** The name of a state for display: its given name, or q0, q1, … */
export function stateName(a: Automaton, q: number): string {
  return a.names?.[q] ?? `q${q}`;
}

/** Build an automaton from a transition table: table[q][symbol] = target (DFA) or targets (NFA). */
export function fromTable(
  alphabet: string[],
  table: Record<string, number | number[] | undefined>[],
  accepting: number[],
  start = 0,
  names?: string[],
): Automaton {
  const edges: Edge[] = [];
  table.forEach((row, from) => {
    for (const [symbol, t] of Object.entries(row)) {
      if (t === undefined) continue;
      for (const to of Array.isArray(t) ? t : [t]) edges.push({ from, to, symbol: symbol === 'ε' ? EPSILON : symbol });
    }
  });
  const acc = Array.from({ length: table.length }, (_, q) => accepting.includes(q));
  return { states: table.length, alphabet, start, accepting: acc, edges, names };
}

/** True when there are no ε-edges and no state has two edges on one symbol. */
export function isDeterministic(a: Automaton): boolean {
  const seen = new Set<string>();
  for (const e of a.edges) {
    if (e.symbol === EPSILON) return false;
    const key = `${e.from}|${e.symbol}`;
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}

/** The target of a DFA edge, or null when the edge is missing (the implicit dead state). */
export function dfaStep(a: Automaton, q: number | null, symbol: string): number | null {
  if (q === null) return null;
  for (const e of a.edges) if (e.from === q && e.symbol === symbol) return e.to;
  return null;
}

/** Transition lookup table for fast DFA runs: delta[q][symbolIndex] = target or −1. */
function dfaTable(a: Automaton): Int32Array[] {
  const index = new Map(a.alphabet.map((s, i) => [s, i]));
  const delta = Array.from({ length: a.states }, () => new Int32Array(a.alphabet.length).fill(-1));
  for (const e of a.edges) {
    const i = index.get(e.symbol);
    if (i !== undefined && delta[e.from]) delta[e.from][i] = e.to;
  }
  return delta;
}

export interface DfaRun {
  /** The state after each prefix: trace[0] is the start, trace[k] after k symbols; null is dead. */
  trace: (number | null)[];
  accepted: boolean;
}

/** Run a DFA on a word, recording every state it passes through. */
export function runDFA(a: Automaton, word: string): DfaRun {
  const trace: (number | null)[] = [a.start];
  let q: number | null = a.start;
  for (const c of word) {
    q = dfaStep(a, q, c);
    trace.push(q);
  }
  return { trace, accepted: q !== null && a.accepting[q] };
}

/** The ε-closure of a set of states. */
function epsilonClosure(a: Automaton, set: Iterable<number>): Set<number> {
  const out = new Set(set);
  const stack = [...out];
  while (stack.length) {
    const q = stack.pop()!;
    for (const e of a.edges) {
      if (e.from === q && e.symbol === EPSILON && !out.has(e.to)) {
        out.add(e.to);
        stack.push(e.to);
      }
    }
  }
  return out;
}

/** The states reachable from a set on one symbol, followed by ε-closure. */
function move(a: Automaton, set: Iterable<number>, symbol: string): Set<number> {
  const next = new Set<number>();
  for (const q of set) for (const e of a.edges) if (e.from === q && e.symbol === symbol) next.add(e.to);
  return epsilonClosure(a, next);
}

export interface NfaRun {
  /** The set of live states after each prefix, sorted. */
  trace: number[][];
  accepted: boolean;
}

/** Run an automaton of either kind as a set of live states. */
export function runNFA(a: Automaton, word: string): NfaRun {
  let live = epsilonClosure(a, [a.start]);
  const trace = [[...live].sort((x, y) => x - y)];
  for (const c of word) {
    live = move(a, live, c);
    trace.push([...live].sort((x, y) => x - y));
  }
  return { trace, accepted: [...live].some((q) => a.accepting[q]) };
}

/** Does the automaton (DFA or NFA) accept the word? */
export function accepts(a: Automaton, word: string): boolean {
  if (isDeterministic(a)) {
    const delta = dfaTable(a);
    const index = new Map(a.alphabet.map((s, i) => [s, i]));
    let q = a.start;
    for (const c of word) {
      const i = index.get(c);
      if (i === undefined) return false;
      q = delta[q][i];
      if (q < 0) return false;
    }
    return a.accepting[q];
  }
  return runNFA(a, word).accepted;
}

export interface SubsetResult {
  dfa: Automaton;
  /** For each DFA state, the NFA states it stands for (sorted). */
  subsets: number[][];
  /** True if the construction stopped at the state cap; the DFA is then incomplete. */
  truncated: boolean;
}

/**
 * Rabin and Scott's subset construction. Only reachable subsets are built, in breadth-first order;
 * the empty subset is left out (it is the implicit dead state). Stops after `maxStates` states.
 */
export function subsetConstruction(a: Automaton, maxStates = 4096): SubsetResult {
  const key = (s: Iterable<number>) => [...s].sort((x, y) => x - y).join(',');
  const startSet = epsilonClosure(a, [a.start]);
  const subsets: number[][] = [[...startSet].sort((x, y) => x - y)];
  const ids = new Map([[key(startSet), 0]]);
  const edges: Edge[] = [];
  let truncated = false;
  for (let i = 0; i < subsets.length; i++) {
    for (const symbol of a.alphabet) {
      const next = move(a, subsets[i], symbol);
      if (next.size === 0) continue;
      const k = key(next);
      let id = ids.get(k);
      if (id === undefined) {
        if (subsets.length >= maxStates) {
          truncated = true;
          continue;
        }
        id = subsets.length;
        ids.set(k, id);
        subsets.push(k.split(',').map(Number));
      }
      edges.push({ from: i, to: id, symbol });
    }
  }
  const dfa: Automaton = {
    states: subsets.length,
    alphabet: [...a.alphabet],
    start: 0,
    accepting: subsets.map((s) => s.some((q) => a.accepting[q])),
    edges,
    names: subsets.map((s) => `{${s.map((q) => stateName(a, q)).join(',')}}`),
  };
  return { dfa, subsets, truncated };
}

/** States reachable from the start (following every edge, ε included). */
export function reachableStates(a: Automaton): Set<number> {
  const seen = new Set([a.start]);
  const stack = [a.start];
  while (stack.length) {
    const q = stack.pop()!;
    for (const e of a.edges) {
      if (e.from === q && !seen.has(e.to)) {
        seen.add(e.to);
        stack.push(e.to);
      }
    }
  }
  return seen;
}

/** Make a DFA complete by adding an explicit dead state if any edge is missing. */
export function completeDFA(a: Automaton): Automaton {
  const delta = dfaTable(a);
  const missing = delta.some((row) => row.some((t) => t < 0));
  if (!missing) return a;
  const dead = a.states;
  const edges = [...a.edges];
  delta.forEach((row, q) => row.forEach((t, i) => t < 0 && edges.push({ from: q, to: dead, symbol: a.alphabet[i] })));
  for (const s of a.alphabet) edges.push({ from: dead, to: dead, symbol: s });
  return {
    ...a,
    states: a.states + 1,
    accepting: [...a.accepting, false],
    edges,
    names: a.names ? [...a.names, '∅'] : undefined,
  };
}

export interface MinimiseResult {
  dfa: Automaton;
  /** For each state of the minimal DFA, the states of the input it merges. */
  classes: number[][];
  /** Input states dropped because they cannot be reached. */
  unreachable: number[];
  /** The partition after each round of refinement (class index of every reachable state). */
  rounds: number[][];
}

/**
 * Minimise a DFA by Moore's partition refinement: start from accepting versus rejecting, split any
 * class whose members disagree about which class some symbol leads to, and stop when nothing
 * splits. Unreachable states are dropped first. The result is complete except that a class of
 * dead states (no accepting state reachable) is removed again, so the minimal DFA leaves the dead
 * state implicit, as the input may have.
 */
export function minimiseDFA(input: Automaton): MinimiseResult {
  if (!isDeterministic(input)) throw new Error('minimisation needs a DFA');
  const a = completeDFA(input);
  const reach = [...reachableStates(a)].sort((x, y) => x - y);
  const reachSet = new Set(reach);
  const unreachable = Array.from({ length: input.states }, (_, q) => q).filter((q) => !reachSet.has(q));
  const delta = dfaTable(a);
  let cls = new Map<number, number>(reach.map((q) => [q, a.accepting[q] ? 1 : 0]));
  // Renumber so that the class indices are 0 … k − 1 in order of first appearance.
  const renumber = (m: Map<number, string>) => {
    const ids = new Map<string, number>();
    const out = new Map<number, number>();
    for (const q of reach) {
      const sig = m.get(q)!;
      if (!ids.has(sig)) ids.set(sig, ids.size);
      out.set(q, ids.get(sig)!);
    }
    return out;
  };
  cls = renumber(new Map(reach.map((q) => [q, String(cls.get(q))])));
  const rounds: number[][] = [reach.map((q) => cls.get(q)!)];
  for (;;) {
    const sig = new Map(reach.map((q) => [q, `${cls.get(q)}|${Array.from(delta[q], (t) => cls.get(t)).join(',')}`]));
    const next = renumber(sig);
    const count = new Set(next.values()).size;
    const before = new Set(cls.values()).size;
    cls = next;
    rounds.push(reach.map((q) => cls.get(q)!));
    if (count === before) break;
  }
  const k = new Set(cls.values()).size;
  const classes: number[][] = Array.from({ length: k }, () => []);
  for (const q of reach) classes[cls.get(q)!].push(q);
  // A class is dead if it rejects and every edge stays inside it.
  const isDead = (c: number) => classes[c].every((q) => !a.accepting[q] && Array.from(delta[q]).every((t) => cls.get(t) === c));
  const keep = classes.map((_, c) => !isDead(c));
  const newIndex = new Map<number, number>();
  classes.forEach((_, c) => keep[c] && newIndex.set(c, newIndex.size));
  const edges: Edge[] = [];
  classes.forEach((members, c) => {
    if (!keep[c]) return;
    const rep = members[0];
    a.alphabet.forEach((symbol, i) => {
      const t = cls.get(delta[rep][i])!;
      if (keep[t]) edges.push({ from: newIndex.get(c)!, to: newIndex.get(t)!, symbol });
    });
  });
  const kept = classes.filter((_, c) => keep[c]).map((members) => members.filter((q) => q < input.states));
  const startClass = cls.get(a.start)!;
  const dfa: Automaton = {
    states: kept.length,
    alphabet: [...a.alphabet],
    start: keep[startClass] ? newIndex.get(startClass)! : 0,
    accepting: classes.filter((_, c) => keep[c]).map((members) => a.accepting[members[0]]),
    edges,
    names: kept.map((members) => members.map((q) => stateName(input, q)).join('')),
  };
  // A language with no accepted words still needs one (rejecting) start state.
  if (dfa.states === 0) {
    return { dfa: { ...dfa, states: 1, start: 0, accepting: [false], names: ['∅'] }, classes: [[]], unreachable, rounds };
  }
  return { dfa, classes: kept, unreachable, rounds };
}

/**
 * A shortest suffix that separates two states of a DFA (accepted from one, rejected from the
 * other), or null if the states are equivalent. The dead state can be named as null.
 */
export function distinguishingSuffix(a: Automaton, p: number | null, q: number | null): string | null {
  const acc = (s: number | null) => s !== null && a.accepting[s];
  const key = (x: number | null, y: number | null) => `${x}|${y}`;
  const seen = new Set([key(p, q)]);
  const queue: [number | null, number | null, string][] = [[p, q, '']];
  for (let i = 0; i < queue.length; i++) {
    const [x, y, w] = queue[i];
    if (acc(x) !== acc(y)) return w;
    for (const s of a.alphabet) {
      const nx = dfaStep(a, x, s);
      const ny = dfaStep(a, y, s);
      const k = key(nx, ny);
      if (!seen.has(k)) {
        seen.add(k);
        queue.push([nx, ny, w + s]);
      }
    }
  }
  return null;
}

/**
 * A shortest word on which two automata disagree, or null if they accept the same language.
 * Works on DFAs or NFAs (NFAs are determinised first, up to the cap).
 */
export function findDifference(a: Automaton, b: Automaton, maxStates = 4096): string | null {
  const da = isDeterministic(a) ? a : subsetConstruction(a, maxStates).dfa;
  const db = isDeterministic(b) ? b : subsetConstruction(b, maxStates).dfa;
  const alphabet = [...new Set([...da.alphabet, ...db.alphabet])];
  const acc = (m: Automaton, s: number | null) => s !== null && m.accepting[s];
  const seen = new Set([`${da.start}|${db.start}`]);
  const queue: [number | null, number | null, string][] = [[da.start, db.start, '']];
  for (let i = 0; i < queue.length; i++) {
    const [x, y, w] = queue[i];
    if (acc(da, x) !== acc(db, y)) return w;
    for (const s of alphabet) {
      const nx = dfaStep(da, x, s);
      const ny = dfaStep(db, y, s);
      const k = `${nx}|${ny}`;
      if (!seen.has(k)) {
        seen.add(k);
        queue.push([nx, ny, w + s]);
      }
    }
  }
  return null;
}

/** Every word over the alphabet up to a length, shortest first then in alphabet order. */
export function wordsUpTo(alphabet: readonly string[], maxLength: number, limit = 100_000): string[] {
  const out = [''];
  for (let i = 0; i < out.length && out.length < limit; i++) {
    if (out[i].length >= maxLength) continue;
    for (const s of alphabet) {
      if (out.length >= limit) break;
      out.push(out[i] + s);
    }
  }
  return out;
}

/**
 * The accepted words up to a length, shortest first (then in alphabet order), at most `limit` of
 * them. For a DFA the words are grown breadth-first along the transitions, skipping any prefix from
 * which no accepting state is close enough, so a large alphabet costs little; `maxWork` bounds the
 * prefixes examined either way.
 */
export function acceptedWords(a: Automaton, maxLength: number, limit = 50, maxWork = 200_000): string[] {
  const out: string[] = [];
  if (!isDeterministic(a)) {
    for (const w of wordsUpTo(a.alphabet, maxLength, maxWork)) {
      if (accepts(a, w)) out.push(w);
      if (out.length >= limit) break;
    }
    return out;
  }
  const delta = dfaTable(a);
  // Distance from each state to the nearest accepting state, by reverse breadth-first search.
  const dist = new Array<number>(a.states).fill(Infinity);
  const queue: number[] = [];
  a.accepting.forEach((acc, q) => {
    if (acc && q < a.states) {
      dist[q] = 0;
      queue.push(q);
    }
  });
  for (let k = 0; k < queue.length; k++) {
    const t = queue[k];
    for (let q = 0; q < a.states; q++) {
      if (dist[q] === Infinity && delta[q].includes(t)) {
        dist[q] = dist[t] + 1;
        queue.push(q);
      }
    }
  }
  let level: [string, number][] = a.start < a.states && dist[a.start] <= maxLength ? [['', a.start]] : [];
  let work = 0;
  for (let len = 0; len <= maxLength && level.length && out.length < limit; len++) {
    const next: [string, number][] = [];
    for (const [w, q] of level) {
      if (a.accepting[q]) {
        out.push(w);
        if (out.length >= limit) break;
      }
      if (len === maxLength) continue;
      for (let i = 0; i < a.alphabet.length; i++) {
        const t = delta[q][i];
        if (t < 0 || len + 1 + dist[t] > maxLength) continue;
        if (++work > maxWork) return out;
        next.push([w + a.alphabet[i], t]);
      }
    }
    level = next;
  }
  return out;
}

/** DFA for binary (or base-b) numerals whose value is divisible by k; state r means "remainder r". */
export function divisibilityDFA(k: number, base = 2): Automaton {
  if (!Number.isInteger(k) || k < 1 || k > 64) throw new Error('divisor must be 1 to 64');
  if (!Number.isInteger(base) || base < 2 || base > 10) throw new Error('base must be 2 to 10');
  const alphabet = Array.from({ length: base }, (_, d) => String(d));
  const edges: Edge[] = [];
  for (let r = 0; r < k; r++) for (let d = 0; d < base; d++) edges.push({ from: r, to: (r * base + d) % k, symbol: String(d) });
  return {
    states: k,
    alphabet,
    start: 0,
    accepting: Array.from({ length: k }, (_, r) => r === 0),
    edges,
    names: Array.from({ length: k }, (_, r) => `r${r}`),
  };
}

/**
 * The NFA for "the n-th symbol from the end is 1" over {0, 1}: n + 1 states that guess where the
 * last n symbols begin. Its smallest DFA needs 2ⁿ states.
 */
export function nthFromLastNFA(n: number): Automaton {
  if (!Number.isInteger(n) || n < 1 || n > 20) throw new Error('n must be 1 to 20');
  const edges: Edge[] = [
    { from: 0, to: 0, symbol: '0' },
    { from: 0, to: 0, symbol: '1' },
    { from: 0, to: 1, symbol: '1' },
  ];
  for (let i = 1; i < n; i++) {
    edges.push({ from: i, to: i + 1, symbol: '0' }, { from: i, to: i + 1, symbol: '1' });
  }
  return {
    states: n + 1,
    alphabet: ['0', '1'],
    start: 0,
    accepting: Array.from({ length: n + 1 }, (_, q) => q === n),
    edges,
  };
}

/** The complement of a DFA's language (over the same alphabet). */
export function complementDFA(a: Automaton): Automaton {
  if (!isDeterministic(a)) throw new Error('complement needs a DFA');
  const c = completeDFA(a);
  return { ...c, accepting: c.accepting.map((x) => !x) };
}

/** The product DFA accepting words both (mode 'and') or either ('or') DFA accepts. */
export function productDFA(a: Automaton, b: Automaton, mode: 'and' | 'or'): Automaton {
  const ca = completeDFA(a);
  const cb = completeDFA(b);
  const alphabet = [...new Set([...ca.alphabet, ...cb.alphabet])];
  const id = (x: number, y: number) => x * cb.states + y;
  const edges: Edge[] = [];
  const accepting: boolean[] = [];
  const names: string[] = [];
  for (let x = 0; x < ca.states; x++)
    for (let y = 0; y < cb.states; y++) {
      const ax = ca.accepting[x];
      const by = cb.accepting[y];
      accepting.push(mode === 'and' ? ax && by : ax || by);
      names.push(`${stateName(ca, x)}·${stateName(cb, y)}`);
      for (const s of alphabet) {
        const nx = dfaStep(ca, x, s);
        const ny = dfaStep(cb, y, s);
        if (nx !== null && ny !== null) edges.push({ from: id(x, y), to: id(nx, ny), symbol: s });
      }
    }
  return { states: ca.states * cb.states, alphabet, start: id(ca.start, cb.start), accepting, edges, names };
}

export interface PumpSplit {
  x: string;
  y: string;
  z: string;
  /** The state the loop starts and ends in. */
  state: number | null;
}

/**
 * Where a DFA's run on a word first revisits a state: w = xyz with y non-empty, |xy| ≤ number of
 * states, and the DFA in the same state after x and after xy. Then it treats xyⁱz exactly as it
 * treats xz for every i ≥ 0. Returns null if the word is too short to force a repeat.
 */
export function findPumpingSplit(a: Automaton, word: string): PumpSplit | null {
  const { trace } = runDFA(a, word);
  const firstSeen = new Map<string, number>();
  for (let k = 0; k < trace.length; k++) {
    const key = String(trace[k]);
    const j = firstSeen.get(key);
    if (j !== undefined) return { x: word.slice(0, j), y: word.slice(j, k), z: word.slice(k), state: trace[k] };
    firstSeen.set(key, k);
  }
  return null;
}

/**
 * Prefixes that are pairwise distinguishable with respect to a language given as a predicate:
 * for each pair a separating suffix (up to `maxSuffix` symbols) is found. Greedy: prefixes are
 * taken shortest first and kept if they differ from every prefix kept so far. For a regular
 * language the count stops growing at the number of states of the minimal DFA; for aⁿbⁿ it keeps
 * growing with the prefix length (Myhill–Nerode).
 */
export function distinguishablePrefixes(
  inLanguage: (w: string) => boolean,
  alphabet: readonly string[],
  maxPrefix: number,
  maxSuffix: number,
  limit = 64,
): { prefixes: string[]; signatures: string[] } {
  const suffixes = wordsUpTo(alphabet, maxSuffix, 4096);
  const prefixes: string[] = [];
  const signatures: string[] = [];
  for (const p of wordsUpTo(alphabet, maxPrefix, 4096)) {
    const sig = suffixes.map((s) => (inLanguage(p + s) ? '1' : '0')).join('');
    if (!signatures.includes(sig)) {
      prefixes.push(p);
      signatures.push(sig);
      if (prefixes.length >= limit) break;
    }
  }
  return { prefixes, signatures };
}

/** A suffix separating two prefixes with respect to a language, up to a length, or null. */
export function separatingSuffix(inLanguage: (w: string) => boolean, alphabet: readonly string[], p: string, q: string, maxSuffix: number): string | null {
  for (const s of wordsUpTo(alphabet, maxSuffix, 100_000)) if (inLanguage(p + s) !== inLanguage(q + s)) return s;
  return null;
}

/** aⁿbⁿ for n ≥ 0. */
export function isAnBn(w: string): boolean {
  const n = w.length / 2;
  return Number.isInteger(n) && w === 'a'.repeat(n) + 'b'.repeat(n);
}

/** Balanced brackets over ( and ). */
export function isBalanced(w: string, open = '(', close = ')'): boolean {
  let depth = 0;
  for (const c of w) {
    if (c === open) depth++;
    else if (c === close) {
      if (--depth < 0) return false;
    } else return false;
  }
  return depth === 0;
}

/**
 * A word on which a DFA gets a language wrong, searching words up to a length (shortest first),
 * or null if it agrees on all of them.
 */
export function findMistake(a: Automaton, inLanguage: (w: string) => boolean, maxLength: number): string | null {
  for (const w of wordsUpTo(a.alphabet, maxLength, 300_000)) if (accepts(a, w) !== inLanguage(w)) return w;
  return null;
}

/**
 * Every complete DFA with exactly n states over the given alphabet (start state 0), as a lazy
 * sequence: n^(n·|Σ|) transition tables times 2ⁿ choices of accepting states.
 */
export function* allDFAs(n: number, alphabet: readonly string[]): Generator<Automaton> {
  const k = alphabet.length;
  const cells = n * k;
  const tables = n ** cells;
  if (tables * 2 ** n > 50_000_000) throw new Error('too many automata to enumerate');
  for (let t = 0; t < tables; t++) {
    const edges: Edge[] = [];
    let code = t;
    for (let c = 0; c < cells; c++) {
      edges.push({ from: Math.floor(c / k), to: code % n, symbol: alphabet[c % k] });
      code = Math.floor(code / n);
    }
    for (let acc = 0; acc < 2 ** n; acc++) {
      yield { states: n, alphabet: [...alphabet], start: 0, accepting: Array.from({ length: n }, (_, q) => ((acc >> q) & 1) === 1), edges };
    }
  }
}

/** The number of complete n-state DFAs over an alphabet of size k: n^(nk) · 2ⁿ. */
export function countDFAs(n: number, k: number): number {
  return n ** (n * k) * 2 ** n;
}
