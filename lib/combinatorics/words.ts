import type { Rng } from './random';
import { bigBelow } from './random';

/**
 * Codes made of slots, each filled from its own alphabet, under rules. The codes are counted by
 * walking the slots with a small memory, so billions are counted without listing any, and the same
 * table finds the k-th code in dictionary order directly.
 */
export type SlotKind = 'digit' | 'letter' | 'vowel' | 'either';
export const ALPHABETS: Record<SlotKind, string> = {
  digit: '0123456789',
  letter: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  vowel: 'AEIOU',
  either: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ',
};
export type Rule = 'none' | 'different' | 'neighbours' | 'rising';

export interface CodeBook {
  slots: SlotKind[];
  rule: Rule;
  total: bigint;
  /** How many choices are open at each slot when every earlier choice leaves the same number, or null. */
  factors: number[] | null;
  /** The k-th code in dictionary order, from 0. */
  at: (k: bigint) => string;
  /** The place of a code in the list, or null when it is not in it. */
  rank: (code: string) => bigint | null;
}

const RANK = ALPHABETS.either;
const VOWELS = new Set(ALPHABETS.vowel);

/**
 * For the rule "all different" what matters about the past is how many digits, vowels and
 * consonants are used up. For the other rules it is only the last character.
 */
export function codeBook(slots: readonly SlotKind[], rule: Rule): CodeBook {
  const n = slots.length;
  const memo = new Map<string, bigint>();
  const kindOf = (c: string) => (c <= '9' ? 0 : VOWELS.has(c) ? 1 : 2);
  const allowed = (i: number, prefix: string) => {
    const last = prefix[prefix.length - 1];
    return [...ALPHABETS[slots[i]]].filter((c) =>
      rule === 'none' ? true : rule === 'different' ? !prefix.includes(c) : last === undefined ? true : rule === 'neighbours' ? c !== last : c > last,
    );
  };
  const key = (prefix: string) => {
    const i = prefix.length;
    if (rule === 'none') return `${i}`;
    if (rule === 'different') {
      const used = [0, 0, 0];
      for (const c of prefix) used[kindOf(c)]++;
      return `${i}|${used}`;
    }
    return `${i}|${prefix[i - 1] ?? ''}`;
  };
  const count = (prefix: string): bigint => {
    if (prefix.length === n) return BigInt(1);
    const k = key(prefix);
    const known = memo.get(k);
    if (known !== undefined) return known;
    let total = BigInt(0);
    if (rule === 'none') total = BigInt(ALPHABETS[slots[prefix.length]].length) * count(prefix + RANK[0]);
    else for (const c of allowed(prefix.length, prefix)) total += count(prefix + c);
    memo.set(k, total);
    return total;
  };
  const total = count('');
  const factors: number[] | null = [];
  let steady = true;
  if (rule === 'none') factors.push(...slots.map((s) => ALPHABETS[s].length));
  else if (rule === 'rising') steady = false;
  else {
    // The product rule applies only if the number of choices never depends on what came before.
    let product = BigInt(1);
    let prefix = '';
    for (let i = 0; i < n; i++) {
      const open = allowed(i, prefix);
      factors.push(open.length);
      product *= BigInt(open.length);
      if (!open.length) break;
      prefix += open[0];
    }
    steady = product === total && total > BigInt(0) && factors.length === n;
  }
  return {
    slots: [...slots],
    rule,
    total,
    factors: steady ? factors : null,
    at: (k) => {
      if (k < BigInt(0) || k >= total) return '';
      let prefix = '';
      let left = k;
      while (prefix.length < n) {
        for (const c of allowed(prefix.length, prefix)) {
          const here = count(prefix + c);
          if (left < here) {
            prefix += c;
            break;
          }
          left -= here;
        }
      }
      return prefix;
    },
    rank: (code) => {
      if (code.length !== n) return null;
      let r = BigInt(0);
      let prefix = '';
      for (const target of code) {
        const open = allowed(prefix.length, prefix);
        if (!open.includes(target)) return null;
        for (const c of open) {
          if (c === target) break;
          r += count(prefix + c);
        }
        prefix += target;
      }
      return r;
    },
  };
}

export const randomCode = (book: CodeBook, rng: Rng): string => book.at(bigBelow(book.total, rng));

/* A tree of choices. */

export interface TreeNode {
  depth: number;
  /** The option taken at each level so far. */
  path: number[];
  children: TreeNode[];
  leaves: number;
  /** Whether some rule forbids the last choice. Forbidden nodes have no children. */
  dead: boolean;
}

export type TreeRule = 'none' | 'different' | 'neighbours';

/** Every sequence of choices, with options[i] ways to choose at level i. */
export function choiceTree(options: readonly number[], rule: TreeRule): TreeNode {
  const grow = (path: number[]): TreeNode => {
    const depth = path.length;
    const last = path[depth - 1];
    const dead = depth > 0 && ((rule === 'different' && path.indexOf(last) < depth - 1) || (rule === 'neighbours' && depth > 1 && path[depth - 2] === last));
    const children = dead || depth === options.length ? [] : Array.from({ length: options[depth] }, (_, i) => grow([...path, i]));
    return { depth, path, children, dead, leaves: dead ? 0 : depth === options.length ? 1 : children.reduce((s, c) => s + c.leaves, 0) };
  };
  return grow([]);
}
