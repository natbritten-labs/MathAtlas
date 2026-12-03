import { classify, type PartialFunction } from '@/lib/set-theory/functions';
import { numberWord, type Verdict } from '../Functions/verdicts';

/** "a", "a and b", "a, b and c", "a, b, c and 2 more". */
export function listNames(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  if (names.length > 3) return `${names.slice(0, 3).join(', ')} and ${names.length - 3} more`;
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/**
 * The three verdicts for a function between named sets, read off `classify`, with reasons that name
 * the right codomain (Functions/verdicts.ts always says B, but here the codomain may be C or A).
 */
export function namedVerdicts(
  f: PartialFunction,
  m: number,
  domainNames: readonly string[],
  codomainNames: readonly string[],
  codomain: string,
): { injective: Verdict; surjective: Verdict; bijective: Verdict } {
  const c = classify(f, m);
  const n = f.length;
  const dn = (i: number) => domainNames[i] ?? String(i + 1);
  const cn = (t: number) => codomainNames[t] ?? String(t);

  let notYet: string;
  if (m === 0 && n > 0) notYet = `${dn(0)} has nowhere to go: ${codomain} is empty`;
  else if (c.undrawn.length) {
    const u = c.undrawn.map(dn);
    notYet = `not a function yet: ${listNames(u)} ${u.length === 1 ? 'has' : 'have'} no arrow`;
  } else notYet = 'not a function yet';

  let injective: Verdict;
  if (c.collision) {
    const [a, b] = c.collision;
    injective = { state: 'no', reason: `${dn(a)} and ${dn(b)} both go to ${cn(f[a] as number)}` };
  } else if (c.total) {
    injective = { state: 'yes', reason: n === 0 ? 'vacuously: no inputs' : `${numberWord(n)} different target${n === 1 ? '' : 's'}` };
  } else injective = { state: 'pending', reason: notYet };

  let surjective: Verdict;
  if (!c.total) surjective = { state: 'pending', reason: notYet };
  else if (c.missed.length === 0) surjective = { state: 'yes', reason: m === 0 ? `${codomain} is empty` : `all of ${codomain} reached` };
  else surjective = { state: 'no', reason: `nothing reaches ${listNames(c.missed.map(cn))}` };

  let bijective: Verdict;
  if (!c.total) bijective = { state: 'pending', reason: notYet };
  else if (c.bijective) bijective = { state: 'yes', reason: 'both' };
  else bijective = { state: 'no', reason: !c.injective && !c.surjective ? 'neither' : !c.injective ? 'not injective' : 'not surjective' };

  return { injective, surjective, bijective };
}
