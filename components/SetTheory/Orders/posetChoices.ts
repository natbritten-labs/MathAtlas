/**
 * The posets the Orders demos offer, built from lib/set-theory/posets.ts, with the words used to
 * describe a meet or a join in each.
 */
import { formatSet } from '@/lib/set-theory/finite';
import { bound, divisorPoset, makePoset, prefixPoset, subsetPoset } from '@/lib/set-theory/posets';
import type { Pair } from './PairEditor';
import { LETTER_NAMES } from './PairEditor';

export type Kind = 'divisors' | 'subsets' | 'words' | 'custom';

export interface Built {
  kind: Kind;
  names: string[];
  leq: boolean[][];
  values?: number[];
  masks?: number[];
  words?: string[];
}

/** Every word over {a, b} of length at most 3. */
export const ALL_WORDS = ['', 'a', 'b', 'aa', 'ab', 'ba', 'bb', 'aaa', 'aab', 'aba', 'abb', 'baa', 'bab', 'bba', 'bbb'];

export function buildPoset(kind: Kind, opts: { n: number; k: number; words: readonly string[]; size: number; pairs: readonly Pair[] }): Built {
  if (kind === 'divisors') {
    const p = divisorPoset(opts.n);
    return { kind, names: p.names, leq: p.leq, values: p.values };
  }
  if (kind === 'subsets') {
    const p = subsetPoset(opts.k);
    return { kind, names: p.names, leq: p.leq, masks: p.masks };
  }
  if (kind === 'words') {
    const p = prefixPoset(opts.words);
    return { kind, names: p.names, leq: p.leq, words: p.words };
  }
  const made = makePoset(opts.size, opts.pairs);
  // The demos only ever add pairs that keep the relation acyclic; fall back to the antichain if not.
  const leq = made.leq ?? makePoset(opts.size, []).leq!;
  return { kind, names: LETTER_NAMES.slice(0, opts.size), leq };
}

const LETTERS = ['a', 'b', 'c', 'd'];
const setOf = (mask: number) => formatSet(mask, LETTERS);
const list = (xs: readonly string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** One sentence about the meet (or join) of elements s and t. */
export function boundSentence(p: Built, s: number, t: number, which: 'meet' | 'join'): { ok: boolean; text: string } {
  const res = bound(p.leq, s, t, which);
  const [ns, nt] = [p.names[s], p.names[t]];
  if (res.value !== null) {
    const v = res.value;
    if (p.values) {
      const fn = which === 'meet' ? 'gcd' : 'lcm';
      return { ok: true, text: `${which}: ${fn}(${ns}, ${nt}) = ${p.names[v]}` };
    }
    if (p.masks) {
      const op = which === 'meet' ? '∩' : '∪';
      return { ok: true, text: `${which}: ${setOf(p.masks[s])} ${op} ${setOf(p.masks[t])} = ${setOf(p.masks[v])}` };
    }
    if (p.words) {
      return {
        ok: true,
        text: which === 'meet' ? `meet: ${p.names[v]}, the longest common prefix` : `join: ${p.names[v]}, since one word is a prefix of the other`,
      };
    }
    return { ok: true, text: `${which}: ${p.names[v]}` };
  }
  const word = which === 'meet' ? 'below' : 'above';
  if (res.candidates.length === 0) return { ok: false, text: `no ${which}: nothing lies ${word} both ${ns} and ${nt}` };
  const kind = which === 'meet' ? 'maximal lower bounds' : 'minimal upper bounds';
  const names = res.candidates.map((c) => p.names[c]);
  return {
    ok: false,
    text: `no ${which}: ${ns} and ${nt} have ${res.candidates.length === 2 ? 'two' : String(res.candidates.length)} ${kind}, ${list(names)}, and ${res.candidates.length === 2 ? 'neither is' : 'none is'} ${word} ${res.candidates.length === 2 ? 'the other' : 'another'}`,
  };
}

export const joinList = list;
