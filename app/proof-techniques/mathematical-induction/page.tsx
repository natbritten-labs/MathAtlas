'use client';

import { ProofTechniquesPageLayout } from '@/components/ProofTechniques/ProofTechniquesPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { DominoInductionDemo } from '@/components/ProofTechniques/MathematicalInduction/DominoInductionDemo';
import { SumFormulaDemo } from '@/components/ProofTechniques/MathematicalInduction/SumFormulaDemo';
import { InductionProofBuilder } from '@/components/ProofTechniques/MathematicalInduction/InductionProofBuilder';

export default function MathematicalInductionPage() {
  return (
    <ProofTechniquesPageLayout slug="mathematical-induction">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Mathematical Induction
        </h2>
        <p className="text-foreground/80">
          Knock over the first domino, make sure each one topples the next, and every domino
          falls. That is induction: two steps that prove infinitely many statements.
        </p>
      </section>

      {/* Demo 1: Domino Effect */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Domino Effect
        </h2>
        <p className="text-foreground/80 mb-4">
          Set the number of dominoes, then press Knock First Domino and watch the base case
          start a chain reaction.
        </p>
        <DominoInductionDemo />
        <DeepDive title="Mathematical Induction" accentColor="teal">
          <p>
            <strong>Mathematical induction</strong> is a powerful technique for proving
            statements about all natural numbers. Think of a line of dominoes: knock down
            the first one (base case) and prove each domino knocks down the next (inductive
            step), then all dominoes fall.
          </p>
          <p>
            This lets us prove infinitely many statements with just two steps. Induction is
            the right tool for sum formulas, inequalities, divisibility properties, and any
            claim about &quot;all n &ge; some starting value.&quot;
          </p>
          <p>
            <strong>Key insight:</strong> Without the base case, the chain has no starting
            point. Without the inductive step, the chain breaks. Both pieces are essential --
            you can &quot;prove&quot; false statements if you skip either one.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Sum Formula */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Sum Formula Proof
        </h2>
        <p className="text-foreground/80 mb-4">
          Step n up and down to grow the staircase, and turn on the doubling trick to see why 1
          + 2 + ... + n = n(n+1)/2.
        </p>
        <SumFormulaDemo />
        <DeepDive title="Sum Formula Proof" accentColor="teal">
          <p>
            See a geometric proof of the classic formula 1 + 2 + ... + n = n(n+1)/2.
            The visual makes the inductive step intuitive -- adding the next row extends
            the pattern.
          </p>
          <p>
            <strong>Key insight:</strong> In the inductive step, the key move is using the
            inductive hypothesis P(k) to simplify the expression for P(k+1). If your proof
            of P(k+1) never references P(k), something is wrong.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Proof Builder */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Induction Proof Builder
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a statement, then open and complete the base case, the inductive hypothesis,
          and the inductive step in turn.
        </p>
        <InductionProofBuilder />
        <DeepDive title="Induction Proof Builder" accentColor="teal">
          <p>
            <strong>Key insight:</strong> The inductive hypothesis (assuming P(k)) is your
            main tool. The art of induction is finding a way to express P(k+1) in terms of
            P(k) plus something manageable.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Two steps</strong> -- base case (P(1) is true) and inductive step (P(k) &rarr; P(k+1))
          </li>
          <li>
            <strong>Use the hypothesis</strong> -- the inductive step must actually reference P(k)
          </li>
          <li>
            <strong>Both pieces are essential</strong> -- skipping either one can &quot;prove&quot; false statements
          </li>
          <li>
            <strong>Perfect for</strong> -- sum formulas, inequalities, divisibility, and any &quot;for all n&quot; claim
          </li>
        </ul>
      </section>
    </ProofTechniquesPageLayout>
  );
}
