/**
 * Context-free grammars (Chomsky 1956, "Three models for the description of language"): parsing
 * grammar text, generating the language, CYK parsing in Chomsky normal form (Cocke, Younger 1967,
 * Kasami 1965), and every parse tree of a word for the original grammar, to show ambiguity.
 *
 * Text format, one rule per line: `S -> a S b | ε`. Nonterminals are capital letters; every other
 * non-space character is a terminal. "ε" or an empty alternative is the empty word. "→" works as
 * well as "->". The first rule's left side is the start symbol.
 */

interface Production {
  lhs: string;
  /** Symbols on the right; nonterminals are those in `nonterminals`. Empty for ε. */
  rhs: string[];
}

export interface Grammar {
  start: string;
  nonterminals: string[];
  terminals: string[];
  productions: Production[];
}

export class GrammarError extends Error {
  constructor(
    message: string,
    readonly line: number,
  ) {
    super(message);
  }
}

const MAX_RULES = 60;

/** The most rules the Chomsky normal form may have, to keep the CYK table quick to fill. */
const MAX_CNF_RULES = 3000;

/** Parse grammar text. Throws GrammarError (with a 1-based line number) on bad input. */
export function parseGrammar(text: string): Grammar {
  const productions: Production[] = [];
  const nonterminals: string[] = [];
  const lines = text.split('\n');
  lines.forEach((raw, k) => {
    const line = raw.trim();
    if (!line || line.startsWith('#')) return;
    const m = /^(.*?)(->|→)(.*)$/.exec(line);
    if (!m) throw new GrammarError('each rule needs an arrow, like S -> a S b', k + 1);
    const lhs = m[1].trim();
    if (!/^[A-Z]$/.test(lhs)) throw new GrammarError('the left side must be one capital letter', k + 1);
    if (!nonterminals.includes(lhs)) nonterminals.push(lhs);
    for (const alternative of m[3].split('|')) {
      const rhs = [...alternative.replace(/\s+/g, '')].filter((c) => c !== 'ε');
      if (rhs.length > 12) throw new GrammarError('keep each alternative to 12 symbols', k + 1);
      productions.push({ lhs, rhs });
      if (productions.length > MAX_RULES) throw new GrammarError(`keep it to ${MAX_RULES} alternatives`, k + 1);
    }
  });
  if (productions.length === 0) throw new GrammarError('type at least one rule', 1);
  const used = new Set(productions.flatMap((p) => p.rhs));
  for (const s of used) {
    if (/^[A-Z]$/.test(s) && !nonterminals.includes(s)) throw new GrammarError(`${s} is used but has no rule`, lines.length);
  }
  const terminals = [...used].filter((s) => !/^[A-Z]$/.test(s)).sort();
  return { start: productions[0].lhs, nonterminals, terminals, productions };
}

const isNonterminal = (g: Grammar, s: string) => g.nonterminals.includes(s);

/** The nonterminals that can derive the empty word. */
function nullable(g: Grammar): Set<string> {
  const out = new Set<string>();
  let changed = true;
  while (changed) {
    changed = false;
    for (const p of g.productions) {
      if (!out.has(p.lhs) && p.rhs.every((s) => out.has(s))) {
        out.add(p.lhs);
        changed = true;
      }
    }
  }
  return out;
}

export interface GenerateResult {
  words: string[];
  /** True when the search hit its cap on sentential forms before finishing. */
  truncated: boolean;
}

/**
 * The words of the language up to a length, shortest first, found by expanding the leftmost
 * nonterminal breadth-first. Sentential forms with too many terminals are pruned, so the search
 * is finite; `maxForms` caps the work for grammars with many ε- and unit rules.
 */
export function generate(g: Grammar, maxLength: number, limit = 40, maxForms = 60_000): GenerateResult {
  const nul = nullable(g);
  const minTerminals = (form: string[]) => form.filter((s) => !isNonterminal(g, s)).length;
  // A nonterminal that cannot vanish contributes at least one terminal eventually.
  const lowerBound = (form: string[]) => minTerminals(form) + form.filter((s) => isNonterminal(g, s) && !nul.has(s)).length;
  const words = new Set<string>();
  const seen = new Set<string>();
  const queue: string[][] = [[g.start]];
  let truncated = false;
  for (let i = 0; i < queue.length; i++) {
    if (i >= maxForms) {
      truncated = true;
      break;
    }
    const form = queue[i];
    const k = form.findIndex((s) => isNonterminal(g, s));
    if (k < 0) {
      words.add(form.join(''));
      continue;
    }
    for (const p of g.productions) {
      if (p.lhs !== form[k]) continue;
      const next = [...form.slice(0, k), ...p.rhs, ...form.slice(k + 1)];
      if (lowerBound(next) > maxLength || next.length > maxLength + 8) continue;
      const key = next.join('\u0001');
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push(next);
    }
  }
  const sorted = [...words].sort((a, b) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0));
  return { words: sorted.slice(0, limit), truncated };
}

/** A grammar in Chomsky normal form: every rule is A → BC or A → a, plus possibly S → ε. */
export interface CnfGrammar {
  start: string;
  /** Rules A → B C. */
  binary: { lhs: string; left: string; right: string }[];
  /** Rules A → a. */
  unit: { lhs: string; terminal: string }[];
  /** Whether the empty word is in the language. */
  acceptsEmpty: boolean;
  nonterminals: string[];
}

/**
 * Convert to Chomsky normal form: ε-rules and unit rules removed, terminals replaced by T_a symbols
 * inside long rules, long rules split with fresh symbols. Whether ε is in the language is kept
 * separately. Throws GrammarError if the normal form would pass MAX_CNF_RULES rules.
 */
export function toCNF(g: Grammar): CnfGrammar {
  const nul = nullable(g);
  const acceptsEmpty = nul.has(g.start);
  let rules: Production[] = g.productions.map((p) => ({ lhs: p.lhs, rhs: [...p.rhs] }));
  // Remove ε-rules: for each rule, add every variant with some nullable symbols dropped.
  const expanded: Production[] = [];
  const seen = new Set<string>();
  for (const p of rules) {
    const positions = p.rhs.map((s, i) => (nul.has(s) ? i : -1)).filter((i) => i >= 0);
    const variants = 1 << Math.min(positions.length, 12);
    for (let mask = 0; mask < variants; mask++) {
      const rhs = p.rhs.filter((_, i) => {
        const j = positions.indexOf(i);
        return j < 0 || !((mask >> j) & 1);
      });
      if (rhs.length === 0) continue;
      const key = `${p.lhs}→${rhs.join(' ')}`;
      if (!seen.has(key)) {
        seen.add(key);
        expanded.push({ lhs: p.lhs, rhs });
        if (expanded.length > MAX_CNF_RULES) throw new GrammarError('too many symbols that can vanish: the normal form would be too large', 1);
      }
    }
  }
  rules = expanded;
  // Remove unit rules A → B by closing over unit pairs.
  const nts = g.nonterminals;
  const isNT = (s: string) => nts.includes(s);
  const unitPairs = new Map(nts.map((A) => [A, new Set([A])]));
  let changed = true;
  while (changed) {
    changed = false;
    for (const p of rules) {
      if (p.rhs.length === 1 && isNT(p.rhs[0])) {
        for (const [, set] of unitPairs) {
          if (set.has(p.lhs) && !set.has(p.rhs[0])) {
            set.add(p.rhs[0]);
            changed = true;
          }
        }
      }
    }
  }
  const nonUnit: Production[] = [];
  const nuSeen = new Set<string>();
  for (const A of nts) {
    for (const B of unitPairs.get(A)!) {
      for (const p of rules) {
        if (p.lhs !== B || (p.rhs.length === 1 && isNT(p.rhs[0]))) continue;
        const key = `${A}→${p.rhs.join(' ')}`;
        if (!nuSeen.has(key)) {
          nuSeen.add(key);
          nonUnit.push({ lhs: A, rhs: p.rhs });
          if (nonUnit.length > MAX_CNF_RULES) throw new GrammarError('too many chains of single-symbol rules: the normal form would be too large', 1);
        }
      }
    }
  }
  // Replace terminals in long rules and binarise.
  const binary: CnfGrammar['binary'] = [];
  const unit: CnfGrammar['unit'] = [];
  const allNT = [...nts];
  const termSymbol = (t: string) => {
    const name = `T${t}`;
    if (!allNT.includes(name)) {
      allNT.push(name);
      unit.push({ lhs: name, terminal: t });
    }
    return name;
  };
  let fresh = 0;
  for (const p of nonUnit) {
    if (p.rhs.length === 1) {
      unit.push({ lhs: p.lhs, terminal: p.rhs[0] });
      continue;
    }
    const syms = p.rhs.map((s) => (isNT(s) ? s : termSymbol(s)));
    let lhs = p.lhs;
    while (syms.length > 2) {
      const name = `X${++fresh}`;
      allNT.push(name);
      binary.push({ lhs, left: syms.shift()!, right: name });
      lhs = name;
    }
    binary.push({ lhs, left: syms[0], right: syms[1] });
    if (binary.length > MAX_CNF_RULES) throw new GrammarError('the normal form would be too large: shorten the rules', 1);
  }
  return { start: g.start, binary, unit, acceptsEmpty, nonterminals: allNT };
}

export interface CykResult {
  accepted: boolean;
  /** table[len − 1][i]: nonterminals deriving word[i … i + len − 1]. */
  table: string[][][];
  /** Number of CNF parse trees of the word (BigInt, as counts grow fast). */
  trees: bigint;
}

/** CYK: the classic O(n³) table for membership in a CNF grammar. */
export function cyk(cnf: CnfGrammar, word: string): CykResult {
  const n = word.length;
  if (n === 0) return { accepted: cnf.acceptsEmpty, table: [], trees: cnf.acceptsEmpty ? BigInt(1) : BigInt(0) };
  const count: Map<string, bigint>[][] = Array.from({ length: n }, () => Array.from({ length: n }, () => new Map()));
  for (let i = 0; i < n; i++) {
    for (const r of cnf.unit) if (r.terminal === word[i]) count[0][i].set(r.lhs, (count[0][i].get(r.lhs) ?? BigInt(0)) + BigInt(1));
  }
  for (let len = 2; len <= n; len++) {
    for (let i = 0; i + len <= n; i++) {
      const cell = count[len - 1][i];
      for (let split = 1; split < len; split++) {
        const left = count[split - 1][i];
        const right = count[len - split - 1][i + split];
        if (left.size === 0 || right.size === 0) continue;
        for (const r of cnf.binary) {
          const a = left.get(r.left);
          const b = right.get(r.right);
          if (a && b) cell.set(r.lhs, (cell.get(r.lhs) ?? BigInt(0)) + a * b);
        }
      }
    }
  }
  const table = count.map((row) => row.map((cell) => [...cell.keys()].sort()));
  const trees = count[n - 1][0].get(cnf.start) ?? BigInt(0);
  return { accepted: trees > BigInt(0), table, trees };
}

export interface ParseTree {
  symbol: string;
  /** Empty for a terminal; for ε-rules, a nonterminal with no children. */
  children: ParseTree[];
}

/**
 * Every parse tree of a word for the grammar as written (not its normal form), up to `limit`.
 * Trees that only differ by cycles of unit or ε-rules are infinite in number; a derivation that
 * revisits the same nonterminal on the same span is cut, so each tree is finite.
 */
export function parseTrees(g: Grammar, word: string, limit = 12): { trees: ParseTree[]; truncated: boolean } {
  const memo = new Map<string, ParseTree[]>();
  /** Keys being derived, with their depth in the recursion. */
  const active = new Map<string, number>();
  let depth = 0;
  /** The shallowest active key a cut cycle has led back to, within the current derivation. */
  let low = Infinity;
  let truncated = false;
  let work = 0;
  const WORK_CAP = 200_000;

  const derive = (A: string, i: number, j: number): ParseTree[] => {
    const key = `${A}|${i}|${j}`;
    const hit = memo.get(key);
    if (hit) return hit;
    const cycle = active.get(key);
    if (cycle !== undefined) {
      low = Math.min(low, cycle);
      return [];
    }
    const mine = depth++;
    active.set(key, mine);
    const outerLow = low;
    low = Infinity;
    const out: ParseTree[] = [];
    for (const p of g.productions) {
      if (p.lhs !== A) continue;
      for (const kids of sequence(p.rhs, 0, i, j)) {
        out.push({ symbol: A, children: kids });
        if (out.length >= limit) {
          truncated = true;
          break;
        }
      }
      if (out.length >= limit) break;
    }
    active.delete(key);
    depth--;
    // A result that cut a cycle back to an enclosing derivation is only right in that context,
    // so it is not remembered: elsewhere the same span may have more trees.
    if (low >= mine) memo.set(key, out);
    low = Math.min(outerLow, low);
    return out;
  };

  // All ways to derive word[i..j) from symbols rhs[k..].
  const sequence = (rhs: string[], k: number, i: number, j: number): ParseTree[][] => {
    if (++work > WORK_CAP) {
      truncated = true;
      return [];
    }
    if (k === rhs.length) return i === j ? [[]] : [];
    const s = rhs[k];
    const out: ParseTree[][] = [];
    if (!isNonterminal(g, s)) {
      if (i < j && word[i] === s) for (const rest of sequence(rhs, k + 1, i + 1, j)) out.push([{ symbol: s, children: [] }, ...rest]);
      return out;
    }
    for (let m = i; m <= j; m++) {
      const heads = derive(s, i, m);
      if (heads.length === 0) continue;
      const tails = sequence(rhs, k + 1, m, j);
      for (const h of heads) {
        for (const t of tails) {
          out.push([h, ...t]);
          if (out.length >= limit) return out;
        }
      }
    }
    return out;
  };

  const trees = derive(g.start, 0, word.length);
  return { trees: trees.slice(0, limit), truncated: truncated || trees.length >= limit };
}

/** The leftmost derivation a parse tree encodes, as the list of sentential forms. */
export function leftmostDerivation(tree: ParseTree, g: Grammar): string[][] {
  const forms: string[][] = [[tree.symbol]];
  // Each sentential form keeps the tree nodes still to expand, in order.
  let nodes: ParseTree[] = [tree];
  for (let guard = 0; guard < 500; guard++) {
    const k = nodes.findIndex((n) => isNonterminal(g, n.symbol));
    if (k < 0) break;
    nodes = [...nodes.slice(0, k), ...nodes[k].children, ...nodes.slice(k + 1)];
    forms.push(nodes.map((n) => n.symbol));
  }
  return forms;
}

/** The word a parse tree yields. */
export function treeYield(tree: ParseTree): string {
  if (tree.children.length === 0) return /^[A-Z]$/.test(tree.symbol) ? '' : tree.symbol;
  return tree.children.map(treeYield).join('');
}

/** A tree in bracket notation, e.g. E[E[a] + E[a]]. */
export function treeToString(tree: ParseTree): string {
  if (tree.children.length === 0) return /^[A-Z]$/.test(tree.symbol) ? `${tree.symbol}[ε]` : tree.symbol;
  return `${tree.symbol}[${tree.children.map(treeToString).join(' ')}]`;
}
