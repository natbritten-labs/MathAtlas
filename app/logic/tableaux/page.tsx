'use client';

import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { TableauBuilderDemo } from '@/components/Logic/TableauBuilderDemo';
import { CountermodelFinderDemo } from '@/components/Logic/CountermodelFinderDemo';
import { ArgumentValidatorDemo } from '@/components/Logic/ArgumentValidatorDemo';

export default function TableauxPage() {
  return (
    <LogicPageLayout slug="tableaux">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Semantic Tableaux</h2>
        <p className="text-foreground/80">
          A truth tree tests a formula by assuming it and breaking it apart until
          every branch hits a contradiction or survives. Build a few and see.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Tableau Builder</h2>
        <p className="text-foreground/80 mb-4">
          Pick a formula and step through its tableau. ANDs extend a branch, ORs
          split it, and a branch closes when it holds both A and &not;A.
        </p>
        <TableauBuilderDemo />
        <DeepDive title="How tableaux work" accentColor="blue">
          <p>
            <strong>Semantic tableaux</strong> (truth trees) are a systematic method for testing
            satisfiability. Start by assuming the formula is true, then apply decomposition rules
            that break compound formulas into simpler ones. Some rules branch the tree (disjunctions),
            others extend linearly (conjunctions). A branch closes when it contains both A and &not;A.
            If all branches close, the formula is unsatisfiable.
          </p>
          <p>
            Select a formula and build its tableau step by step. Conjunctions add both
            conjuncts to the same branch. Disjunctions split the branch in two. When a
            branch contains a contradiction (A and &not;A), mark it closed. If every branch
            closes, the negation is unsatisfiable -- the original formula is a tautology.
          </p>
          <p>
            <strong>Key insight:</strong> Tableaux search for counterexamples. If none exist
            (all branches close), the formula must be valid. An open branch directly provides
            a satisfying truth assignment.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Countermodel Finder</h2>
        <p className="text-foreground/80 mb-4">
          Pick a formula and look for an open branch in the tableau of its
          negation. The literals on that branch give a truth assignment that makes
          the formula false.
        </p>
        <CountermodelFinderDemo />
        <DeepDive title="Reading off a countermodel" accentColor="blue">
          <p>
            When a formula is not a tautology, its tableau has an open branch. Read off the
            truth assignment from that branch: if p appears, set p = true; if &not;p appears,
            set p = false. This gives a <strong>countermodel</strong> -- a truth assignment
            that makes the formula false.
          </p>
          <p>
            <strong>Key insight:</strong> Tableaux are constructive: they either prove a
            formula is valid or produce an explicit counterexample. This dual output makes
            them more informative than truth tables for understanding why a formula fails.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Argument Validator</h2>
        <p className="text-foreground/80 mb-4">
          Pick an argument and see whether its tableau closes. Try Affirming
          Consequent: its open branch shows exactly how the argument fails.
        </p>
        <ArgumentValidatorDemo />
        <DeepDive title="Testing arguments" accentColor="blue">
          <p>
            To test whether premises P&#x2081;, P&#x2082;, ... logically entail a conclusion C,
            build a tableau for P&#x2081; &and; P&#x2082; &and; ... &and; &not;C. If all branches
            close, the argument is valid -- there is no way the premises can be true while the
            conclusion is false. If a branch stays open, the counterexample shows exactly how
            the argument fails.
          </p>
          <p>
            <strong>Key insight:</strong> Many common reasoning errors, like affirming the
            consequent (from p&rarr;q and q, concluding p), are exposed immediately by
            the tableau method -- the open branch shows the counterexample.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-blue-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Tableaux systematically search for counterexamples by decomposing formulas into atoms.</li>
          <li>Closed branches contain contradictions; open branches provide truth assignments.</li>
          <li>A fully closed tableau proves validity; an open branch produces a countermodel.</li>
          <li>Argument validity reduces to unsatisfiability of premises-and-negated-conclusion.</li>
        </ul>
      </section>
    </LogicPageLayout>
  );
}
