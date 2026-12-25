/** The kernel's rules in words, each beside the lines of kernel.ts that carry it out. A test compares the lines with the file. */
import type { RuleName } from './kernel';

export const RULE_CARDS: Record<RuleName, { title: string; says: string; code: string }> = {
  variable: { title: 'Variable', says: 'A known thing has the type it was introduced with.', code: "case 'free': return done('variable', t.type);" },
  constant: { title: 'Name', says: 'A name has the type it was accepted with. If it is not in the list yet, stop.', code: "if (!e) throw new KernelError(`${name} has not been defined yet`, 'constant', cnst(name));" },
  universe: { title: 'Universe', says: 'Each universe is a member of the next one up.', code: 'sort(this.rules.universes ? t.u + 1 : Math.max(1, t.u))' },
  forall: { title: 'For all', says: '“For all x in A, B” is a type if A and B are. If B is a statement, so is the whole.', code: 'return done(\'forall\', sort(v === 0 ? 0 : Math.max(u, v)));' },
  function: { title: 'Function', says: 'If the body has type B for an arbitrary x in A, the function has type “for all x in A, B”.', code: "return done('function', pi(t.x, t.a, close(b, x), t.implicit));" },
  apply: { title: 'Apply', says: 'A function may be given an argument only if the types agree. The result is about that argument.', code: 'if (!this.equal(a, f.a)) throw this.mismatch(t.a, f.a, a);' },
  compare: { title: 'Compare', says: 'Two types agree if they compute to the same thing.', code: 'if (!this.equal(found, d.type)) throw this.mismatch(d.value, d.type, found);' },
  compute: { title: 'Compute', says: 'A function meets its input: put the input in place of x.', code: 'return app(open(head.b, args[0]), ...args.slice(1));' },
  unfold: { title: 'Unfold', says: 'Replace a name by its definition.', code: 'return app(e.value, ...args);' },
  recurse: { title: 'Take apart', says: 'Look at how the thing was built, and choose the matching case.', code: 'return app(args[f.params + 1 + i], ...fields, ...again.map(swap), ...args.slice(main + 1));' },
  inductive: { title: 'New type', says: 'A new type may use itself only as something already built.', code: 'throw new KernelError(`${ctor} would take a function that eats ${name}, the very type being defined`, \'inductive\', t);' },
};
export const RULE_ORDER = Object.keys(RULE_CARDS) as RuleName[];
