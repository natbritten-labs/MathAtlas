/**
 * Two checkers with one deliberate mistake each, and files built to slip past them. The mistakes are ours. They are toys,
 * and no version of Lean contains them. What they copy is the pattern of July 2026, when one file got past two real
 * kernels by using a different bug in each.
 */
import { HURKENS } from './cheats';
import type { Kernel, Rules } from './kernel';
import { KernelError } from './kernel';
import { SecondKernel } from './second-kernel';
import { arithmeticKernel, checkFile } from './session';
import { type Decl, app, cnst } from './term';

const FALSE = cnst('False');
const imitation: Decl = { k: 'inductive', name: 'Mine.False', params: 0, type: { k: 'sort', u: 0 }, ctors: [{ name: 'Mine.False.easy', type: cnst('Mine.False') }] };
const oops = (value: Decl & { k: 'def' } extends { value: infer V } ? V : never): Decl => ({ k: 'def', name: 'oops', type: FALSE, value, theorem: true });

export interface Attack {
  id: string;
  title: string;
  text: string;
  how: string;
  files: () => Decl[];
}
let paradox: Decl[] | null = null;
export const ATTACKS: readonly Attack[] = [
  { id: 'honest', title: 'An honest proof', text: 'theorem fine : 2 + 2 = 4 := Eq.refl', how: 'Nothing is wrong with this one. A good checker has to say yes as well as no.', files: () => checkFile('theorem fine : 2 + 2 = 4 := Eq.refl', arithmeticKernel()).kernel.decls.slice(-1) },
  { id: 'skip', title: 'Hide where nobody looks', text: 'theorem oops : False := False.elim 0', how: 'From a proof of False anything follows. This file hands over the number 0 where that proof should be.', files: () => [oops(app(cnst('False.elim'), FALSE, cnst('Nat.zero')))] },
  { id: 'name', title: 'Borrow a name', text: 'inductive Mine.False : Prop | easy : Mine.False\ntheorem oops : False := Mine.False.easy', how: 'A new statement called Mine.False is easy to prove. The file passes its proof off as a proof of the real False.', files: () => [imitation, oops(cnst('Mine.False.easy'))] },
  { id: 'both', title: 'Both at once', text: 'inductive Mine.False : Prop | easy : Mine.False\ntheorem oops : False := False.elim Mine.False.easy', how: 'The false step is hidden where checker A does not look, and it is wearing the name that checker B accepts.', files: () => [imitation, oops(app(cnst('False.elim'), FALSE, cnst('Mine.False.easy')))] },
  { id: 'shared', title: 'A mistake in the rule book', text: 'Girard’s paradox: see Trying to Cheat', how: 'If the rules themselves allow Type : Type, both checkers follow them faithfully, and both are wrong.', files: () => (paradox ??= checkFile(HURKENS, arithmeticKernel(), { universes: false }).kernel.decls.slice(arithmeticKernel().decls.length)) },
];
export interface Settings {
  /** Checker A skips arguments that the result does not mention. */
  aSkips: boolean;
  /** Checker B compares names by their last part. */
  bShort: boolean;
  /** Both implement a rule book in which Type is a member of itself. */
  sharedRule: boolean;
}
export function runA(ds: readonly Decl[], s: Settings, base: Kernel = arithmeticKernel()): { ok: boolean; message?: string } {
  const rules: Partial<Rules> = { arguments: !s.aSkips, universes: !s.sharedRule };
  const k = base.fork(rules);
  try {
    ds.forEach((d) => k.add(d));
    return { ok: true };
  } catch (e) {
    if (!(e instanceof KernelError)) throw e;
    return { ok: false, message: e.message };
  }
}
export function runB(ds: readonly Decl[], s: Settings, base: Kernel = arithmeticKernel()): boolean {
  const k = new SecondKernel({ shortNames: s.bShort, typeInType: s.sharedRule });
  k.replay(base.decls);
  return k.replay(ds) === ds.length;
}

/**
 * How often does a wrong proof get past every one of `n` checkers? Each has a mistake of its own with chance `own`, and all
 * of them share one with chance `common`: the same rule book, the same compiler, the same misreading.
 */
export const allFooled = (n: number, own: number, common: number): number => common + (1 - common) * own ** n;
