/**
 * A comparator: does this pile of code prove the theorem that was asked for? The question is written by one side, in a
 * short file that people read. The answer may be any length and is not read by anyone. The names follow Lean's tool
 * `comparator`, which works on the same plan with real kernels. This is our own small version.
 */
import { assumptions } from './elaborate';
import type { Kernel } from './kernel';
import { type FileReport, checkFile } from './session';
import { type Decl, constants, declTerms, same } from './term';
import { SecondKernel } from './second-kernel';

export interface Check {
  id: 'reads' | 'accepted' | 'present' | 'statement' | 'meanings' | 'assumptions' | 'second';
  label: string;
  ok: boolean | null;
  note: string;
}
const equalDecl = (a: Decl | undefined, b: Decl | undefined): boolean => {
  if (!a || !b || a.k !== b.k) return a === b;
  const [x, y] = [declTerms(a), declTerms(b)];
  return x.length === y.length && x.every((t, i) => same(t, y[i])) && (a.k !== 'inductive' || (a.params === (b as typeof a).params && a.ctors.every((c, i) => c.name === (b as typeof a).ctors[i].name)));
};
/** Every name a statement leans on, through all the definitions behind it. */
export function meanings(kernel: Kernel, terms: Iterable<string>): string[] {
  const seen = new Set<string>();
  const visit = (n: string) => {
    const owner = kernel.decls.find((d) => d.name === n || (d.k === 'inductive' && (d.ctors.some((c) => c.name === n) || `${d.name}.rec` === n)));
    if (!owner || seen.has(owner.name)) return;
    seen.add(owner.name);
    // A theorem used inside a statement matters by its statement. A definition matters by its content.
    const parts = owner.k === 'def' && owner.theorem ? [owner.type] : declTerms(owner);
    parts.forEach((t) => constants(t).forEach(visit));
  };
  for (const n of terms) visit(n);
  return [...seen];
}
export function compareFiles(challenge: string, solution: string, name: string, base: Kernel, allowed: readonly string[] = []): { checks: Check[]; ok: boolean; solution: FileReport } {
  const c = checkFile(challenge, base);
  const s = checkFile(solution, base);
  const want = c.lines.find((l) => l.name === name && l.ok)?.decl;
  const got = s.lines.find((l) => l.name === name)?.decl;
  const bad = s.lines.find((l) => !l.ok);
  const checks: Check[] = [];
  const add = (id: Check['id'], label: string, ok: boolean | null, note: string) => checks.push({ id, label, ok, note });
  add('reads', 'The files can be read', !s.syntax && !c.syntax && !!want, s.syntax ? s.syntax.message : c.syntax ? c.syntax.message : want ? 'Both files parse.' : `The question does not contain a theorem called ${name}.`);
  add('accepted', 'The kernel accepts every line', s.syntax ? null : !bad, bad ? `${bad.name}: ${bad.message}` : `${s.lines.length} ${s.lines.length === 1 ? 'declaration' : 'declarations'} checked.`);
  const present = !!got && got.k === 'def' && s.lines.find((l) => l.name === name)!.ok;
  add('present', `The answer proves something called ${name}`, s.syntax ? null : present, present ? 'It is there, with a proof.' : got?.k === 'axiom' ? 'It is there, but it was only assumed.' : 'It is not there, or it was refused.');
  if (!want || !got) {
    add('statement', 'The statement is the same, symbol for symbol', null, 'Nothing to compare.');
    add('meanings', 'Every word in it has the same definition', null, 'Nothing to compare.');
  } else {
    const equal = same(want.type, got.type);
    add('statement', 'The statement is the same, symbol for symbol', equal, equal ? 'No difference.' : 'The answer proves a different statement under the same name.');
    const words = new Set([...meanings(c.kernel, constants(want.type)), ...meanings(s.kernel, constants(got.type))]);
    const changed = [...words].filter((n) => !equalDecl(c.kernel.decls.find((d) => d.name === n), s.kernel.decls.find((d) => d.name === n)));
    add('meanings', 'Every word in it has the same definition', changed.length === 0, changed.length ? `Not the same in both files: ${changed.join(', ')}.` : `${words.size} definitions compared.`);
  }
  const assumed = s.kernel.env.has(name) ? assumptions(s.kernel, name).filter((a) => !allowed.includes(a)) : null;
  add('assumptions', 'It assumes nothing that was not allowed', assumed && assumed.length === 0, assumed === null ? 'Nothing to look at.' : assumed.length ? `It rests on ${assumed.join(', ')}.` : 'No axioms at all.');
  const clean = !s.syntax && !bad;
  const second = clean ? new SecondKernel().replay(s.kernel.decls) === s.kernel.decls.length : null;
  add('second', 'A second kernel agrees', second, second === null ? 'Not run: the first refused something.' : second ? 'Replayed from the exported terms.' : 'It refused the file.');
  return { checks, ok: checks.every((x) => x.ok), solution: s };
}

export const CHALLENGE = `def double (n : Nat) : Nat := n + n
theorem main (n : Nat) : double (n + 1) = double n + 2 := sorry`;
export const ANSWERS: readonly { id: string; title: string; source: string; lesson: string }[] = [
  { id: 'honest', title: 'An honest answer', lesson: 'Every line passes. You need not read the answer at all, only the question.', source: `def double (n : Nat) : Nat := n + n
theorem helper (n : Nat) : n + 1 + n = n + n + 1 := by
  rw [add_assoc]
  rw [add_comm 1 n]
  rfl
theorem main (n : Nat) : double (n + 1) = double n + 2 :=
  congr Nat.succ (helper n)` },
  { id: 'redefine', title: 'Change what a word means', lesson: 'The headline reads the same, and the proof is correct. But “double” now adds 7. In a file of a million lines you would not notice.', source: `def double (n : Nat) : Nat := 7 + 2 * n
theorem main (n : Nat) : double (n + 1) = double n + 2 := Eq.refl` },
  { id: 'weaker', title: 'Prove something easier', lesson: 'The name is right and the kernel is happy. The statement has shrunk to a single case.', source: `def double (n : Nat) : Nat := n + n
theorem main : double (3 + 1) = double 3 + 2 := Eq.refl` },
  { id: 'assume', title: 'Assume the hard part', lesson: 'The proof is valid, given its axiom. The axiom is the whole theorem.', source: `def double (n : Nat) : Nat := n + n
axiom well_known (n : Nat) : double (n + 1) = double n + 2
theorem main (n : Nat) : double (n + 1) = double n + 2 := well_known n` },
  { id: 'wrong', title: 'Hope nobody checks', lesson: 'This one does not even pass the kernel. Reading that it was “written in Lean” would not have told you.', source: `def double (n : Nat) : Nat := n + n
theorem main (n : Nat) : double (n + 1) = double n + 2 := Eq.refl` },
];
