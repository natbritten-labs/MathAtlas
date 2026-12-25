/** Attack a kernel with damaged proofs, and compare its answers with those of an independent one. */
import { Kernel, KernelError, type Rules } from './kernel';
import { type Damage, DAMAGE, damage, seeded } from './sabotage';
import { SecondKernel } from './second-kernel';
import { arithmeticKernel } from './session';
import { type Decl, size } from './term';

type Theorem = Extract<Decl, { k: 'def' }>;
type Verdict = 'accepted' | 'refused' | 'gave up';
export interface Report {
  tests: number;
  accepted: number;
  /** What happened to each damaged proof, in order: both refused it, both accepted it, they differ, or the first gave up. */
  log: ('refused' | 'accepted' | 'differ' | 'gave up')[];
  kinds: Record<Damage, { tests: number; accepted: number }>;
  /** Damaged proofs that the kernel under test accepted and the other refused, or the reverse. */
  found: { test: number; name: string; damage: Damage; proof: Theorem; first: Verdict; second: Verdict }[];
}
const none = () => ({ tests: 0, accepted: 0 });
const ask = (kernel: Kernel, d: Decl): Verdict => {
  try {
    kernel.fork().add(d);
    return 'accepted';
  } catch (e) {
    if (!(e instanceof KernelError)) throw e;
    return e.rule === 'limit' ? 'gave up' : 'refused';
  }
};
/** Yields after every batch, so that a page can stay responsive. */
export function* attack(rules: Partial<Rules>, seed: number, tests: number, batch = 40): Generator<Report, Report> {
  const base = arithmeticKernel();
  const under = new Kernel({ ...base.rules, ...rules }, 20_000);
  for (const [n, e] of base.env) under.env.set(n, e);
  const second = new SecondKernel();
  second.replay(base.decls);
  const theorems = base.decls.filter((d): d is Theorem => d.k === 'def' && d.theorem && size(d.value) < 400);
  const names = [...base.env].filter(([, e]) => e.kind !== 'recursor' && e.kind !== 'axiom').map(([n]) => n);
  const kinds = Object.keys(DAMAGE) as Damage[];
  const rng = seeded(seed);
  const out: Report = { tests: 0, accepted: 0, log: [], kinds: { variable: none(), name: none(), swap: none(), drop: none(), copy: none() }, found: [] };
  while (out.tests < tests) {
    const d = theorems[Math.floor(rng() * theorems.length)];
    const kind = kinds[Math.floor(rng() * kinds.length)];
    const proof: Theorem = { ...d, name: `damaged ${out.tests}`, value: damage(d.value, kind, rng, names) };
    out.tests++;
    const first = ask(under, proof);
    out.kinds[kind].tests++;
    if (first === 'accepted') {
      out.accepted++;
      out.kinds[kind].accepted++;
    }
    if (first !== 'gave up') {
      const other: Verdict = second.accepts(proof) ? 'accepted' : 'refused';
      out.log.push(other === first ? first : 'differ');
      if (other !== first) out.found.push({ test: out.tests, name: d.name, damage: kind, proof, first, second: other });
    } else out.log.push('gave up');
    if (out.tests % batch === 0) yield out;
  }
  return out;
}
