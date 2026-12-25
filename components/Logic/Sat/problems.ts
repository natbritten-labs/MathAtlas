import type { Formula } from '@/lib/logic/formula';
import { tseitin } from '@/lib/logic/forms';
import { ClauseList, lit, type Clause } from '@/lib/logic/sat';
import { random3Sat } from '@/lib/logic/puzzles';

export interface Problem {
  names: string[];
  clauses: readonly Clause[];
  about: string;
}
/** Clauses in the reader's own notation: letters, "-" for not, one clause per word. */
const from = (text: string, about: string): Problem => {
  const names: string[] = [];
  const clauses = text.trim().split(/\s+/).map((c) => (c.match(/-?[a-z]/g) ?? []).map((l) => {
    const x = l.replace('-', '');
    if (!names.includes(x)) names.push(x);
    return lit(names.indexOf(x), l[0] !== '-');
  }));
  return { names, clauses, about };
};
function pigeons(birds: number, holes: number): Problem {
  const names = Array.from({ length: birds * holes }, (_, i) => `${'ABCDE'[Math.floor(i / holes)]}${(i % holes) + 1}`);
  const cl = new ClauseList();
  for (const _ of names) cl.fresh();
  const at = (b: number, h: number) => lit(b * holes + h);
  for (let b = 0; b < birds; b++) cl.clauses.push(Array.from({ length: holes }, (_, h) => at(b, h)));
  for (let h = 0; h < holes; h++) for (let b = 0; b < birds; b++) for (let c = b + 1; c < birds; c++) cl.clauses.push([at(b, h) ^ 1, at(c, h) ^ 1]);
  return { names, clauses: cl.clauses, about: `${birds} birds, ${holes} nests, and no sharing. A2 says that bird A is in nest 2.` };
}
export const PROBLEMS: Record<string, { name: string; make: (seed: number) => Problem }> = {
  chain: { name: 'A chain reaction', make: () => from('-ab -ac -b-cd -d-xe -d-yf -e-fg -g-xh -h-y-e -xy xza -zxk -k-a-d zky', 'Thirteen demands. One early choice sets off a long chain.') },
  random: { name: 'Random clauses', make: (seed) => ({ names: Array.from({ length: 14 }, (_, i) => 'abcdefghijklmn'[i]), clauses: random3Sat(14, 58, seed), about: 'Fourteen letters and 58 random demands of three letters each, near the ratio where such problems are hardest.' }) },
  birds: { name: 'Four birds, three nests', make: () => pigeons(4, 3) },
};
export function fromFormula(f: Formula): Problem {
  const t = tseitin(f);
  return { names: t.names, clauses: t.clauses, about: t.helpers.length ? `Your formula, with a name for each sign: ${t.helpers.slice(0, 5).map((h) => `${h.name} is ${h.stands.length > 26 ? `${h.stands.slice(0, 24)}…` : h.stands}`).join(', ')}${t.helpers.length > 5 ? ', and so on' : ''}.` : 'Your formula, as demands.' };
}
