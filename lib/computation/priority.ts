/**
 * The Friedberg–Muchnik priority construction (Richard Friedberg, "Two recursively enumerable sets
 * of incomparable degrees of unsolvability", PNAS 43, 1957; Albert Muchnik, Doklady 108, 1956,
 * independently), which answered Post's problem (Post 1944): there are computably enumerable sets
 * A and B, neither computable from the other, so neither is decidable and neither is as hard as
 * the halting problem.
 *
 * The real construction runs forever against a list of every oracle program. This one runs a
 * finite number of stages against a short list of toy oracle procedures Φ₀, Φ₁, …, which is enough
 * to watch the mechanism: requirement R₂ₑ wants A ≠ Φₑ^B and R₂ₑ₊₁ wants B ≠ Φₑ^A, earlier
 * requirements have priority, and when one acts it restrains the oracle below the use of its
 * computation and injures every later requirement, which starts again with a fresh witness.
 */

export interface Functional {
  name: string;
  /** What it computes, in words. */
  rule: string;
  /** Positions of the oracle it reads on input x. */
  queries: (x: number) => number[];
  /** The output from the oracle bits it read, in order, or null if it never answers on this input. */
  output: (bits: number[], x: number) => 0 | 1 | null;
  /** The stage from which the computation on x has run long enough to answer. */
  converges: (x: number) => number;
}

/** A short list of toy oracle procedures, with made-up running times. */
export const FUNCTIONALS: Functional[] = [
  { name: 'Φ₀', rule: 'X(x)', queries: (x) => [x], output: ([a]) => a as 0 | 1, converges: (x) => 6 + (x % 5) },
  { name: 'Φ₁', rule: '0', queries: () => [], output: () => 0, converges: () => 2 },
  { name: 'Φ₂', rule: 'X(x + 1)', queries: (x) => [x + 1], output: ([a]) => a as 0 | 1, converges: (x) => 3 + (x % 4) },
  { name: 'Φ₃', rule: '1 − X(x)', queries: (x) => [x], output: ([a]) => (1 - a) as 0 | 1, converges: () => 2 },
  { name: 'Φ₄', rule: 'X(x) or X(x + 2)', queries: (x) => [x, x + 2], output: ([a, b]) => (a | b) as 0 | 1, converges: (x) => 11 + (x % 5) },
  { name: 'Φ₅', rule: 'X(2x) xor X(0)', queries: (x) => [2 * x, 0], output: ([a, b]) => (a ^ b) as 0 | 1, converges: () => 5 },
  { name: 'Φ₆', rule: 'X(x), but only once X(1) = 1', queries: () => [1], output: ([a], x) => (a ? ((x % 2) as 0 | 1) : null), converges: () => 2 },
  { name: 'Φ₇', rule: 'the number of 1s among X(0 … x), mod 2', queries: (x) => Array.from({ length: x + 1 }, (_, i) => i), output: (bits) => (bits.reduce((s, b) => s ^ b, 0) as 0 | 1), converges: (x) => 8 + (x % 4) },
];

export interface Requirement {
  /** Index i: R_i. Even: A ≠ Φ_e^B. Odd: B ≠ Φ_e^A. */
  index: number;
  functional: number;
  /** The set the witness goes into, and the oracle that is restrained. */
  target: 'A' | 'B';
  witness: number;
  /** 'waiting' for its computation to answer 0, or 'acted' (witness enumerated, oracle restrained). */
  state: 'waiting' | 'acted';
  /** Restraint on the other set: no number below this may enter it while the requirement holds. */
  restraint: number;
  injuries: number;
}

export interface StageEvent {
  stage: number;
  text: string;
  /** The requirement that acted, if any. */
  acted: number | null;
  injured: number[];
}

/** The construction, one stage at a time. */
export class FriedbergMuchnik {
  readonly A = new Set<number>();
  readonly B = new Set<number>();
  readonly requirements: Requirement[];
  stage = 0;
  private fresh = 0;
  readonly log: StageEvent[] = [];

  constructor(readonly functionals: readonly Functional[] = FUNCTIONALS) {
    this.requirements = [];
    for (let e = 0; e < functionals.length; e++)
      for (const target of ['A', 'B'] as const) {
        const index = this.requirements.length;
        this.requirements.push({ index, functional: e, target, witness: this.next(), state: 'waiting', restraint: 0, injuries: 0 });
      }
  }

  /** A fresh number, larger than anything used so far. */
  private next(): number {
    return this.fresh++;
  }

  /** Φ on input x with oracle set X, as far as it has run by this stage: value and use, or null. */
  compute(e: number, x: number, X: ReadonlySet<number>, stage = this.stage): { value: 0 | 1 | null; use: number } | null {
    const f = this.functionals[e];
    if (stage < f.converges(x)) return null;
    const q = f.queries(x);
    const value = f.output(
      q.map((p) => (X.has(p) ? 1 : 0)),
      x,
    );
    return { value, use: q.length ? Math.max(...q) + 1 : 0 };
  }

  /** Run one stage: the highest-priority requirement that needs attention acts. */
  step(): StageEvent {
    this.stage++;
    const s = this.stage;
    for (const r of this.requirements) {
      if (r.state === 'acted') continue;
      const oracle = r.target === 'A' ? this.B : this.A;
      const c = this.compute(r.functional, r.witness, oracle);
      if (!c || c.value !== 0) continue;
      // Would putting the witness in violate a higher-priority restraint on the target set?
      const blocked = this.requirements.some((h) => h.index < r.index && h.state === 'acted' && h.target !== r.target && r.witness < h.restraint);
      if (blocked) continue;
      (r.target === 'A' ? this.A : this.B).add(r.witness);
      r.state = 'acted';
      r.restraint = c.use;
      const injured: number[] = [];
      this.fresh = Math.max(this.fresh, c.use, r.witness + 1);
      for (const l of this.requirements) {
        if (l.index <= r.index) continue;
        // Later requirements start again with fresh witnesses, beyond everything used so far.
        l.witness = this.next();
        if (l.state === 'acted') {
          l.injuries++;
          injured.push(l.index);
        }
        l.state = 'waiting';
        l.restraint = 0;
      }
      const other = r.target === 'A' ? 'B' : 'A';
      const name = this.functionals[r.functional].name;
      const ev: StageEvent = {
        stage: s,
        acted: r.index,
        injured,
        text: `R${r.index} acts: ${name}^${other}(${r.witness}) = 0, so ${r.witness} goes into ${r.target}${c.use ? ` and ${other} is held fixed below ${c.use}` : ''}${injured.length ? `; injures ${injured.map((i) => `R${i}`).join(', ')}` : ''}.`,
      };
      this.log.push(ev);
      return ev;
    }
    const ev: StageEvent = { stage: s, acted: null, injured: [], text: 'No requirement needs attention.' };
    this.log.push(ev);
    return ev;
  }

  /**
   * Is requirement r met by the sets as they stand: does the toy procedure, given all the time it
   * needs, disagree with the target set at the witness (or never answer)?
   */
  satisfied(r: Requirement): boolean {
    const oracle = r.target === 'A' ? this.B : this.A;
    const c = this.compute(r.functional, r.witness, oracle, Number.MAX_SAFE_INTEGER);
    if (!c || c.value === null) return true;
    const inTarget = (r.target === 'A' ? this.A : this.B).has(r.witness) ? 1 : 0;
    return c.value !== inTarget;
  }

  /** Every requirement is met and none needs attention any more. */
  settled(): boolean {
    return this.requirements.every((r) => this.satisfied(r) && (r.state === 'acted' || this.compute(r.functional, r.witness, r.target === 'A' ? this.B : this.A, Number.MAX_SAFE_INTEGER)?.value !== 0));
  }
}
