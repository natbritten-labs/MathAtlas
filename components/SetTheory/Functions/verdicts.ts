import { classify, type PartialFunction } from '@/lib/set-theory/functions';

/** A badge's state and the sentence under it. */
export interface Verdict {
  state: 'yes' | 'no' | 'pending';
  reason: string;
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

export function numberWord(k: number): string {
  return WORDS[k] ?? String(k);
}

/** "a", "a and b", "a, b and c", "a, b, c and 2 more". */
function listNames(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  if (names.length > 3) return `${names.slice(0, 3).join(', ')} and ${names.length - 3} more`;
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/**
 * The three verdicts for an arrow diagram, with reasons in words, all read off `classify`: the
 * collision pair, the missed targets and the inputs without arrows.
 */
export function verdicts(
  f: PartialFunction,
  m: number,
  domainNames: readonly string[],
  codomainNames: readonly string[],
): { injective: Verdict; surjective: Verdict; bijective: Verdict } {
  const c = classify(f, m);
  const n = f.length;
  const dn = (i: number) => domainNames[i] ?? String(i + 1);
  const cn = (t: number) => codomainNames[t] ?? String(t);

  let notYet: string;
  if (m === 0 && n > 0) notYet = `not a function: ${dn(0)} has nowhere to go, because B is empty`;
  else {
    const u = c.undrawn.map(dn);
    notYet = `not a function yet: ${listNames(u)} ${u.length === 1 ? 'has' : 'have'} no arrow`;
  }

  let injective: Verdict;
  if (c.collision) {
    const [a, b] = c.collision;
    injective = { state: 'no', reason: `${dn(a)} and ${dn(b)} both go to ${cn(f[a] as number)}` };
  } else if (c.total) {
    injective = {
      state: 'yes',
      reason: n === 0 ? 'vacuously: there are no two inputs to clash' : `${numberWord(n)} arrow${n === 1 ? '' : 's'}, ${numberWord(n)} different target${n === 1 ? '' : 's'}`,
    };
  } else injective = { state: 'pending', reason: notYet };

  let surjective: Verdict;
  if (!c.total) surjective = { state: 'pending', reason: notYet };
  else if (c.missed.length === 0)
    surjective = { state: 'yes', reason: m === 0 ? 'B is empty, so there is no target to miss' : 'every element of B is reached' };
  else surjective = { state: 'no', reason: `nothing reaches ${listNames(c.missed.map(cn))}` };

  let bijective: Verdict;
  if (!c.total) bijective = { state: 'pending', reason: notYet };
  else if (c.bijective)
    bijective = { state: 'yes', reason: n === 0 ? 'the empty function pairs ∅ with ∅' : 'each element of B is reached exactly once: A and B are paired off' };
  else
    bijective = {
      state: 'no',
      reason: !c.injective && !c.surjective ? 'neither injective nor surjective' : !c.injective ? 'not injective' : 'not surjective',
    };

  return { injective, surjective, bijective };
}
