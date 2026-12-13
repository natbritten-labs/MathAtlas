import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ProofTechniquesPageLayout } from '@/components/ProofTechniques/ProofTechniquesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { TruthTableLab } from '@/components/ProofTechniques/StatementsAndQuantifiers/TruthTableLab';
import { StatementForms } from '@/components/ProofTechniques/StatementsAndQuantifiers/StatementForms';
import { QuantifierGrid } from '@/components/ProofTechniques/StatementsAndQuantifiers/QuantifierGrid';
import { EpsilonNGame } from '@/components/ProofTechniques/StatementsAndQuantifiers/EpsilonNGame';

export const metadata: Metadata = {
  title: 'Statements and Quantifiers | Proof Techniques | MathAtlas',
  description:
    'Truth tables built by clicking, the converse, contrapositive and negation of a statement you compose, pushing ¬ through ∀ and ∃, and an ε–N game against the computer.',
};

const LINK = 'text-module hover:underline';

export default function StatementsAndQuantifiersPage() {
  return (
    <ProofTechniquesPageLayout slug="statements-and-quantifiers">
      <PageHeader title="Statements and Quantifiers" theme="teal">
        <p>
          Before proving something you need to know exactly what it says. Most theorems have the shape “for every x, if P(x) then Q(x)”, or nest several “for every”
          and “there is” clauses. The shape decides the proof: what you may assume, what you must reach, what counts as a counterexample. The demos on this page take
          statements apart: their truth tables, their relatives (the converse and the contrapositive), their negations, and the game hidden in “for every ε there is
          an N”.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Truth Tables"
          theme="teal"
          description={
            <p>
              Type a formula in P, Q and R and its truth table is built one column at a time: true in emerald, false in rose. Compare it with a second formula to see
              whether they are equivalent. Or switch to clicking: make up any column of T and F and the page finds a formula for it.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <TruthTableLab />
        </ClientOnly>
        <DeepDive title="Implication, equivalence and De Morgan’s laws" accentColor="teal">
          <p>
            The truth table of P → Q is false only when P is true and Q is false. That can feel odd (“if the moon is cheese then 2 + 2 = 4” comes out true), but it is
            exactly what a theorem needs. “For every integer n, if n is divisible by 4 then n is even” should be true, and so each instance must be true, including n = 3,
            where both parts are false, and n = 2, where only the conclusion holds. An implication makes a promise only about the cases where its hypothesis holds.
          </p>
          <p>
            Two formulas are <strong>equivalent</strong> when they agree on every row. P → Q is equivalent to ¬Q → ¬P (the contrapositive) and to ¬P ∨ Q, but not to
            Q → P (the converse). The rules for pushing a negation inward, ¬(A ∧ B) ≡ ¬A ∨ ¬B and ¬(A ∨ B) ≡ ¬A ∧ ¬B, are named after Augustus De Morgan, who stated
            them in <em>Formal Logic</em> (1847). Truth tables as a method were set out by Emil Post and by Ludwig Wittgenstein, independently, in 1921.
          </p>
          <p>
            Every column has a formula: for each row marked T, join the letters (with ¬ on those that are F in that row) by ∧, and join those clauses by ∨. This
            “disjunctive normal form” shows that ¬, ∧ and ∨ can express every truth table. See <ModuleLink href="/logic/propositional-logic">Logic: Propositional
            Logic</ModuleLink> and <ModuleLink href="/logic/normal-forms">Logic: Normal Forms</ModuleLink> for more.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Statement and Its Relatives"
          theme="teal"
          description={
            <p>
              Build a statement “for every integer n, if P then Q” from the two lists. The page writes out its converse, inverse, contrapositive and negation, and checks
              each on every integer in a window. Teal frames share their counterexamples, and so do the amber ones.
            </p>
          }
        />
        <ClientOnly minHeight={900}>
          <StatementForms />
        </ClientOnly>
        <DeepDive title="Which statements say the same thing" accentColor="teal">
          <p>
            From P → Q come three relatives. The <strong>converse</strong> Q → P swaps the parts. The <strong>inverse</strong> ¬P → ¬Q negates both. The{' '}
            <strong>contrapositive</strong> ¬Q → ¬P does both. The contrapositive is equivalent to the statement, and the inverse is equivalent to the converse (it is
            the converse’s contrapositive), but the statement and its converse are independent: either can hold without the other. Mistaking a converse for the
            statement is one of the commonest errors in reasoning.
          </p>
          <p>
            The <strong>negation</strong> of “for every n, if P(n) then Q(n)” is not “for every n, if P(n) then not Q(n)”. It is “there is an n with P(n) and not Q(n)”:
            a single counterexample. That is why one counterexample disproves a universal statement, and why the counterexamples to the statement and the witnesses for
            its negation in the demo are the same numbers.
          </p>
          <p>
            Proving the contrapositive instead of the statement is a technique in its own right; see{' '}
            <Link href="/proof-techniques/proof-by-contrapositive" className={LINK}>
              Proof by Contrapositive
            </Link>
            , which proves “if n² is even then n is even” that way.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="For Every, There Is"
          theme="teal"
          description={
            <p>
              Two quantifiers over a small set of numbers. Teal cells are the pairs (x, y) where the relation holds. Choose the order of ∀ and ∃ and watch the witnesses
              (yellow) change; then show the negation, and follow the ¬ as it moves through the quantifiers.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <QuantifierGrid />
        </ClientOnly>
        <DeepDive title="Quantifiers, order and negation" accentColor="teal">
          <p>
            “∀x ∃y x + y ≡ 0” says every x has an additive inverse, which may depend on x. “∃y ∀x x + y ≡ 0” says one y cancels every x at once, which is false. Swapping
            ∀ and ∃ changes the meaning, and the ∃∀ version is always the stronger: if one y works for every x, then certainly every x has some y. Many famous
            distinctions in analysis are this swap: continuity against uniform continuity, pointwise against uniform convergence.
          </p>
          <p>The negation moves through the quantifiers one at a time, flipping each, and lands on the relation:</p>
          <Formula>¬ ∀x ∃y φ(x, y) ≡ ∃x ¬∃y φ(x, y) ≡ ∃x ∀y ¬φ(x, y)</Formula>
          <p>
            In words: “it is not true that every x has a partner” means “some x has no partner at all”. Gottlob Frege introduced quantifiers in his{' '}
            <em>Begriffsschrift</em> (1879), and Charles Sanders Peirce independently in the 1880s. The symbol ∃ is thought to be Giuseppe Peano’s (1896); ∀ was introduced by Gerhard
            Gentzen in 1935. See <ModuleLink href="/logic/predicate-logic">Logic: Predicate Logic</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The ε–N Game"
          theme="teal"
          description={
            <p>
              “aₙ → c” means: for every ε &gt; 0 there is an N such that |aₙ − c| &lt; ε for every n ≥ N. Read it as a game. The sceptic names ε (the green line), the
              prover answers with N (the sky line), and the sceptic wins by finding any later term at distance ε or more (a rose dot). Play either side; the computer plays
              the other, and you can claim a wrong limit.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <EpsilonNGame />
        </ClientOnly>
        <DeepDive title="Where the computer’s N comes from" accentColor="teal">
          <p>
            The computer never guesses. For each sequence it uses a bound B(n), proved below, with |aₘ − ℓ| ≤ B(n) for every m ≥ n, where ℓ is the true limit. Against a
            claimed limit c it answers with the smallest N such that B(N) + |ℓ − c| &lt; ε; by the triangle inequality every n ≥ N then has |aₙ − c| &lt; ε. When ε is no
            more than |ℓ − c| (or than the reach of a sequence that does not converge), it concedes: infinitely many terms stay at least that far from c.
          </p>
          <p>
            The bounds. |(−1)ⁿ/n| = 1/n and |sin(n)/n| ≤ 1/n, both decreasing. |n/(n + 1) − 1| = 1/(n + 1). For (1 + 1/n)ⁿ: since ln(1 + x) ≥ x − x²/2 for x ≥ 0, n ln(1
            + 1/n) ≥ 1 − 1/(2n), so (1 + 1/n)ⁿ ≥ e<sup>1 − 1/(2n)</sup> ≥ e(1 − 1/(2n)), and (1 + 1/n)ⁿ &lt; e because ln(1 + x) &lt; x; together, 0 &lt; e − (1 + 1/n)ⁿ
            ≤ e/(2n). And 1/ln(n + 1) bounds itself, since it decreases; it does converge to 0, but asking for ε = 0.01 needs N above e<sup>100</sup>.
          </p>
          <p>
            The definition took decades to reach this form. Bernard Bolzano (1817) and Augustin-Louis Cauchy (<em>Cours d’analyse</em>, 1821) worked with quantities
            that become “as small as one wishes”; Karl Weierstrass, lecturing in Berlin from the 1860s, made the ε and the N explicit. See{' '}
            <ModuleLink href="/real-analysis/sequences">Real Analysis: Sequences</ModuleLink> for convergence in depth.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-foreground">A proof that follows the shape of its statement</h2>
        <p className="text-sm text-foreground/80">
          A statement “for every ε &gt; 0 there is an N …” fixes the outline of its proof before any mathematics happens. The first line takes an arbitrary ε, because the
          claim is about every ε. Then the proof must produce an N, by formula. The last lines check that this N works for every n ≥ N.
        </p>
        <TheoremProof statement={<>The sequence aₙ = (−1)ⁿ/n converges to 0.</>}>
          <p>Let ε &gt; 0 be arbitrary.</p>
          <p>
            Take N to be any whole number greater than 1/ε, for example N = ⌊1/ε⌋ + 1.
          </p>
          <p>Let n ≥ N. Then n ≥ N &gt; 1/ε, so</p>
          <Formula>|aₙ − 0| = |(−1)ⁿ/n| = 1/n &lt; ε.</Formula>
          <p>Since ε was arbitrary, for every ε &gt; 0 there is an N with |aₙ − 0| &lt; ε for all n ≥ N; that is, aₙ → 0.</p>
        </TheoremProof>
        <p className="text-sm text-foreground/80">
          This is the computer prover’s strategy in the demo, written once for every ε. To disprove a limit, a proof does the opposite: it names one ε and shows that
          every N has some n ≥ N beyond it, which is the negation “∃ε ∀N ∃n ≥ N with |aₙ − c| ≥ ε” obtained by pushing ¬ through three quantifiers.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>P → Q is false only when P is true and Q false. It is equivalent to its contrapositive ¬Q → ¬P, and not to its converse Q → P.</li>
          <li>The negation of “for every n, P(n) → Q(n)” is “there is an n with P(n) and not Q(n)”: a single counterexample.</li>
          <li>The order of ∀ and ∃ matters. Negation flips each quantifier in turn: ¬∀x ∃y φ ≡ ∃x ∀y ¬φ.</li>
          <li>“For every ε there is an N” is a game the prover must win against every ε; a proof gives N as a formula in ε.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/proof-techniques/what-is-a-proof" className={LINK}>
            What Is a Proof?
          </Link>{' '}
          for why checking cases is not enough,{' '}
          <Link href="/proof-techniques/direct-proof" className={LINK}>
            Direct Proof
          </Link>{' '}
          for proving “if P then Q” from the hypothesis forward, and <ModuleLink href="/logic">Logic</ModuleLink> for statements and proofs as formal objects.
        </p>
      </SummaryCard>
    </ProofTechniquesPageLayout>
  );
}
