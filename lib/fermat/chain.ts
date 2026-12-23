/**
 * A small engine for "what follows from what": facts, and rules that give a conclusion once every
 * premise is available. The same engine drives the chain of the 1995 proof and the map of the
 * separate routes to the theorem.
 */
export interface Rule {
  id: string;
  from: readonly string[];
  to: string;
}

export interface Derivation {
  known: Set<string>;
  /** Rules used, in the order they fired. */
  fired: string[];
}

/** Everything derivable from the enabled facts by the enabled rules. */
export function derive(facts: Iterable<string>, rules: readonly Rule[], disabled: ReadonlySet<string> = new Set()): Derivation {
  const known = new Set([...facts].filter((f) => !disabled.has(f)));
  const fired: string[] = [];
  for (let changed = true; changed; ) {
    changed = false;
    for (const r of rules) {
      if (disabled.has(r.id) || disabled.has(r.to) || known.has(r.to) || !r.from.every((f) => known.has(f))) continue;
      known.add(r.to);
      fired.push(r.id);
      changed = true;
    }
  }
  return { known, fired };
}

export interface Link {
  id: string;
  title: string;
  who: string;
  statement: string;
  /** 'input' is a published theorem the chain quotes; 'step' is a consequence drawn from it. */
  kind: 'assumption' | 'input' | 'step' | 'goal';
}

/** The argument for prime p ≥ 5, by contradiction. */
export const CHAIN: readonly Link[] = [
  { id: 'solution', kind: 'assumption', title: 'Suppose there is a solution', who: 'for contradiction', statement: 'aᵖ + bᵖ = cᵖ with p ≥ 5 prime, no common factor, abc ≠ 0.' },
  { id: 'frey', kind: 'input', title: 'Frey’s curve', who: 'Hellegouarch, Frey, Serre', statement: 'Built from aᵖ and bᵖ in normal form, y² = x(x − aᵖ)(x + bᵖ) is semistable, with minimal discriminant (abc)²ᵖ/2⁸.' },
  { id: 'mazur', kind: 'input', title: 'Irreducibility', who: 'Mazur, 1978; Serre', statement: 'The p-torsion of the Frey curve has no line carried to itself by the Galois group.' },
  { id: 'wiles', kind: 'input', title: 'Semistable curves are modular', who: 'Wiles; Taylor and Wiles, 1995', statement: 'Every semistable elliptic curve over ℚ comes from a modular form.' },
  { id: 'ribet', kind: 'input', title: 'Level lowering', who: 'Ribet, 1986 (published 1990)', statement: 'If that form exists, the p-torsion also comes from a form whose level has lost every prime with exponent divisible by p.' },
  { id: 'empty', kind: 'input', title: 'Nothing at level 2', who: 'a dimension count', statement: 'There is no cusp form of weight 2 and level 2.' },
  { id: 'curve', kind: 'step', title: 'A strange curve exists', who: 'from the solution', statement: 'The Frey curve of (aᵖ, bᵖ, cᵖ).' },
  { id: 'form', kind: 'step', title: 'It has a modular form', who: 'by modularity', statement: 'A weight-2 form of level rad(abc).' },
  { id: 'level2', kind: 'step', title: 'So there is a form of level 2', who: 'by level lowering', statement: 'Every odd prime has exponent 2p·v, divisible by p, and is stripped. Only 2 stays.' },
  { id: 'contradiction', kind: 'goal', title: 'Contradiction', who: 'no such form', statement: 'So there was no solution.' },
];

export const CHAIN_FACTS = ['solution', 'frey', 'mazur', 'wiles', 'ribet', 'empty'] as const;

export const CHAIN_RULES: readonly Rule[] = [
  { id: 'r-curve', from: ['solution', 'frey'], to: 'curve' },
  { id: 'r-form', from: ['curve', 'wiles'], to: 'form' },
  { id: 'r-level2', from: ['form', 'mazur', 'ribet'], to: 'level2' },
  { id: 'r-contradiction', from: ['level2', 'empty'], to: 'contradiction' },
];
