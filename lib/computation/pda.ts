/**
 * Pushdown automata: a finite control with a stack. Nondeterministic, accepting by final state
 * when the whole input has been read. A run is a breadth-first search over configurations
 * (state, input position, stack), capped in stack height and in configurations explored, so a
 * machine that pushes for ever still returns.
 */

export interface PdaRule {
  from: number;
  /** An input character, or '' to move without reading. */
  read: string;
  /** The stack symbol popped, or '' to pop nothing. */
  pop: string;
  /** Symbols pushed, written top first ('' to push nothing). */
  push: string;
  to: number;
}

export interface Pda {
  name: string;
  states: number;
  names: string[];
  start: number;
  accepting: number[];
  rules: PdaRule[];
  alphabet: string[];
}

export interface PdaConfig {
  state: number;
  /** Characters of the input read so far. */
  pos: number;
  /** The stack, top at the end of the string. */
  stack: string;
  /** The rule taken to get here (index into rules), or −1 for the start. */
  via: number;
}

export interface PdaRun {
  accepted: boolean;
  /** For an accepted word, the configurations along one accepting run. */
  path: PdaConfig[];
  /** Configurations explored. */
  explored: number;
  /** True if a cap stopped the search before it could finish. */
  capped: boolean;
  /** The deepest the stack got in any configuration explored. */
  maxStack: number;
}

/** Run a PDA on a word. */
export function runPDA(m: Pda, word: string, maxConfigs = 50_000, maxStack = 200): PdaRun {
  const key = (c: PdaConfig) => `${c.state}|${c.pos}|${c.stack}`;
  const start: PdaConfig = { state: m.start, pos: 0, stack: '', via: -1 };
  const parent = new Map<string, string | null>([[key(start), null]]);
  const configs = new Map<string, PdaConfig>([[key(start), start]]);
  const queue = [start];
  let capped = false;
  let deepest = 0;
  for (let i = 0; i < queue.length; i++) {
    const c = queue[i];
    deepest = Math.max(deepest, c.stack.length);
    if (c.pos === word.length && m.accepting.includes(c.state)) {
      const path: PdaConfig[] = [];
      let k: string | null = key(c);
      while (k !== null) {
        path.push(configs.get(k)!);
        k = parent.get(k) ?? null;
      }
      return { accepted: true, path: path.reverse(), explored: i + 1, capped: false, maxStack: deepest };
    }
    if (queue.length > maxConfigs) {
      capped = true;
      break;
    }
    m.rules.forEach((r, ri) => {
      if (r.from !== c.state) return;
      if (r.read && word[c.pos] !== r.read) return;
      if (r.pop && !c.stack.endsWith(r.pop)) return;
      const base = r.pop ? c.stack.slice(0, c.stack.length - r.pop.length) : c.stack;
      const stack = base + [...r.push].reverse().join('');
      if (stack.length > maxStack) {
        capped = true;
        return;
      }
      const next: PdaConfig = { state: r.to, pos: c.pos + (r.read ? 1 : 0), stack, via: ri };
      const k = key(next);
      if (parent.has(k)) return;
      parent.set(k, key(c));
      configs.set(k, next);
      queue.push(next);
    });
  }
  return { accepted: false, path: [], explored: queue.length, capped, maxStack: deepest };
}

/** aⁿbⁿ: push an X for each a, pop one for each b, accept when the marker $ is back on top. */
export const PDA_ANBN: Pda = {
  name: 'aⁿbⁿ',
  states: 4,
  names: ['start', 'push', 'pop', 'accept'],
  start: 0,
  accepting: [3],
  alphabet: ['a', 'b'],
  rules: [
    { from: 0, read: '', pop: '', push: '$', to: 1 },
    { from: 1, read: 'a', pop: '', push: 'X', to: 1 },
    { from: 1, read: 'b', pop: 'X', push: '', to: 2 },
    { from: 2, read: 'b', pop: 'X', push: '', to: 2 },
    { from: 1, read: '', pop: '$', push: '', to: 3 },
    { from: 2, read: '', pop: '$', push: '', to: 3 },
  ],
};

/** Balanced brackets: push on (, pop on ), accept when only the marker remains. */
export const PDA_BRACKETS: Pda = {
  name: 'balanced brackets',
  states: 3,
  names: ['start', 'read', 'accept'],
  start: 0,
  accepting: [2],
  alphabet: ['(', ')'],
  rules: [
    { from: 0, read: '', pop: '', push: '$', to: 1 },
    { from: 1, read: '(', pop: '', push: '(', to: 1 },
    { from: 1, read: ')', pop: '(', push: '', to: 1 },
    { from: 1, read: '', pop: '$', push: '', to: 2 },
  ],
};

/**
 * Even-length palindromes w wᴿ over {a, b}: push the first half, guess the middle
 * nondeterministically, then pop and match. No deterministic PDA recognises this language.
 */
export const PDA_PALINDROMES: Pda = {
  name: 'w wᴿ',
  states: 4,
  names: ['start', 'push', 'pop', 'accept'],
  start: 0,
  accepting: [3],
  alphabet: ['a', 'b'],
  rules: [
    { from: 0, read: '', pop: '', push: '$', to: 1 },
    { from: 1, read: 'a', pop: '', push: 'a', to: 1 },
    { from: 1, read: 'b', pop: '', push: 'b', to: 1 },
    { from: 1, read: '', pop: '', push: '', to: 2 },
    { from: 2, read: 'a', pop: 'a', push: '', to: 2 },
    { from: 2, read: 'b', pop: 'b', push: '', to: 2 },
    { from: 2, read: '', pop: '$', push: '', to: 3 },
  ],
};

export const PDA_PRESETS: readonly Pda[] = [PDA_ANBN, PDA_BRACKETS, PDA_PALINDROMES];

/** A rule as text: "a, X → YZ". */
export function ruleLabel(r: PdaRule): string {
  return `${r.read || 'ε'}, ${r.pop || 'ε'} → ${r.push || 'ε'}`;
}
