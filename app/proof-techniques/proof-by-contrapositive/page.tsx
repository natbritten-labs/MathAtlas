'use client';

import { ProofTechniquesPageLayout } from '@/components/ProofTechniques/ProofTechniquesPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ContrapositiveLogicDemo } from '@/components/ProofTechniques/ProofByContrapositive/ContrapositiveLogicDemo';
import { ContrapositiveVsContradictionDemo } from '@/components/ProofTechniques/ProofByContrapositive/ContrapositiveVsContradictionDemo';
import { ContrapositiveProofDemo } from '@/components/ProofTechniques/ProofByContrapositive/ContrapositiveProofDemo';

export default function ProofByContrapositivePage() {
  return (
    <ProofTechniquesPageLayout slug="proof-by-contrapositive">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Proof by Contrapositive
        </h2>
        <p className="text-foreground/80">
          &ldquo;If P then Q&rdquo; says exactly the same thing as &ldquo;if not Q then not
          P.&rdquo; Sometimes the second version is far easier to prove.
        </p>
      </section>

      {/* Demo 1: Logic Equivalence */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Logical Equivalence
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a statement, press Show Contrapositive, and compare the truth tables row by row.
          Both are false only when P is true and Q is false.
        </p>
        <ContrapositiveLogicDemo />
        <DeepDive title="Proof by Contrapositive" accentColor="teal">
          <p>
            <strong>Proof by contrapositive</strong> exploits a fundamental fact of logic: the
            statement P &rarr; Q is <em>logically equivalent</em> to &not;Q &rarr; &not;P.
            Instead of proving P &rarr; Q directly, we prove &not;Q &rarr; &not;P. This is
            not a roundabout method -- it is proving the exact same thing in a different form.
          </p>
          <p>
            Use contrapositive when the negation of Q gives you something concrete to work
            with, or when the direct path from P to Q feels unnatural.
          </p>
          <p>
            See why P &rarr; Q and &not;Q &rarr; &not;P have identical truth tables. They are
            false in exactly the same situation: when P is true and Q is false.
          </p>
          <p>
            <strong>Key insight:</strong> Do not confuse the contrapositive (&not;Q &rarr; &not;P)
            with the converse (Q &rarr; P). The converse is a completely different statement
            and is NOT equivalent to the original.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Contrapositive vs Contradiction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Contrapositive vs Contradiction
        </h2>
        <p className="text-foreground/80 mb-4">
          Read each statement and choose the best technique, then compare how contrapositive and
          contradiction flow side by side.
        </p>
        <ContrapositiveVsContradictionDemo />
        <DeepDive title="Contrapositive vs Contradiction" accentColor="teal">
          <p>
            These two techniques are often confused. Contrapositive proves an equivalent
            statement directly; contradiction seeks an impossibility. See the difference
            side-by-side.
          </p>
          <p>
            <strong>Key insight:</strong> A contrapositive proof is really a direct proof of
            an equivalent statement. It never needs to reach a contradiction -- it just proves
            &not;Q &rarr; &not;P in a straight line.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Step-through Proof */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Contrapositive Proof Walkthrough
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a statement and press Next Step to walk through its contrapositive proof, such as
          &ldquo;if n is odd, then n&sup2; is odd.&rdquo;
        </p>
        <ContrapositiveProofDemo />
        <DeepDive title="Contrapositive Proof Walkthrough" accentColor="teal">
          <p>
            Walk through the classic example: &quot;if n&sup2; is even, then n is even.&quot;
            The direct proof is awkward, but the contrapositive -- &quot;if n is odd, then
            n&sup2; is odd&quot; -- is a clean two-line calculation.
          </p>
          <p>
            <strong>Key insight:</strong> Contrapositive shines for statements about divisibility
            and parity. &quot;If n is odd&quot; immediately gives n = 2k+1, which is easy to
            square and analyze.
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
            <strong>P &rarr; Q is equivalent to &not;Q &rarr; &not;P</strong> -- proving either one proves both
          </li>
          <li>
            <strong>Not the converse</strong> -- the converse Q &rarr; P is a different statement entirely
          </li>
          <li>
            <strong>A direct proof in disguise</strong> -- contrapositive is a straight-line proof of an equivalent implication
          </li>
          <li>
            <strong>Use when &not;Q is concrete</strong> -- especially for divisibility, parity, and properties of numbers
          </li>
        </ul>
      </section>
    </ProofTechniquesPageLayout>
  );
}
