import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ProofTechniquesPageLayout } from '@/components/ProofTechniques/ProofTechniquesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DominoChain } from '@/components/ProofTechniques/MathematicalInduction/DominoChain';
import { InductionChecker } from '@/components/ProofTechniques/MathematicalInduction/InductionChecker';
import { HorsesProof } from '@/components/ProofTechniques/MathematicalInduction/HorsesProof';

export const metadata: Metadata = {
  title: 'Mathematical Induction | Proof Techniques | MathAtlas',
  description:
    'Induction as falling dominoes, with truth and the inductive step computed for inequalities such as 2ⁿ > n² and Bernoulli’s; summation formulas you type checked by induction exactly; and the broken step in “all horses are the same colour”.',
};

const LINK = 'text-module hover:underline';

export default function MathematicalInductionPage() {
  return (
    <ProofTechniquesPageLayout slug="mathematical-induction">
      <PageHeader title="Mathematical Induction" theme="teal">
        <p>
          Induction proves infinitely many statements P(0), P(1), P(2), … with two finite arguments. The <strong>base case</strong> proves the first one. The{' '}
          <strong>inductive step</strong> proves that whenever P(k) holds, so does P(k + 1). Then the truth passes from each number to the next, like a row of dominoes
          where each one knocks over its neighbour. The demos below compute both parts on statements you choose, and show the two ways an induction can go wrong: a step
          that fails somewhere, and a perfect step with nothing to start it.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Dominoes"
          theme="teal"
          description={
            <p>
              Each domino is one statement P(n), green where it is true and rose where it is false. A blue arrow between n and n + 1 means the usual inductive argument works
              at that step. Choose a statement and a base case, then push: only the dominoes the proof reaches fall. Try 2ⁿ &gt; n² from n = 0, then from n = 5.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <DominoChain />
        </ClientOnly>
        <TheoremProof kind="Theorem" name="Bernoulli’s inequality" statement={<>For every real x ≥ −1 and every whole number n ≥ 0, (1 + x)<sup>n</sup> ≥ 1 + nx.</>}>
          <p>
            We use induction on n. <em>Base case</em>, n = 0: (1 + x)<sup>0</sup> = 1 = 1 + 0·x.
          </p>
          <p>
            <em>Inductive step.</em> Let k ≥ 0 and assume (1 + x)<sup>k</sup> ≥ 1 + kx. Since x ≥ −1, the number 1 + x is not negative, so multiplying both sides by it keeps
            the inequality:
          </p>
          <Formula>
            (1 + x)<sup>k+1</sup> ≥ (1 + x)(1 + kx) = 1 + (k + 1)x + kx<sup>2</sup> ≥ 1 + (k + 1)x,
          </Formula>
          <p>the last step because kx² ≥ 0. This is the statement for k + 1, so by induction it holds for every n ≥ 0.</p>
        </TheoremProof>
        <DeepDive title="The shape of an induction proof" accentColor="teal">
          <p>Every proof by induction has the same skeleton, and writing the skeleton first is most of the work:</p>
          <ol className="list-decimal space-y-1 pl-6">
            <li>State P(n) precisely, and the first value n₀ it is claimed for.</li>
            <li>
              <em>Base case.</em> Prove P(n₀) directly, usually by computing.
            </li>
            <li>
              <em>Inductive step.</em> “Let k ≥ n₀ and assume P(k).” Then prove P(k + 1), using the assumption somewhere. If the assumption is never used, the step is not
              an induction at all, and something is likely wrong.
            </li>
            <li>“By induction, P(n) holds for every n ≥ n₀.”</li>
          </ol>
          <p>
            The base case and the step can need different starting points. For 2ⁿ &gt; n² the step 2<sup>k+1</sup> = 2·2<sup>k</sup> &gt; 2k² ≥ (k + 1)² needs
            k² ≥ 2k + 1, which holds from k = 3; and P(3), P(4) are false (8 &lt; 9, 16 = 16). So the proof starts at n₀ = 5, where 32 &gt; 25. The statement is also true at n
            = 0 and n = 1, but no chain links those to the rest. In the Bernoulli proof the condition x ≥ −1 is what licenses multiplying an inequality by 1 + x; set x below −1
            in the demo and both the argument and the statement fail (at x = −3, n = 5: −32 &lt; −14).
          </p>
          <p>
            Why is induction valid? Suppose the base case and the step hold but P(n) fails for some n ≥ n₀. Among those failures there is a least one, m, and m &gt; n₀
            because P(n₀) holds. Then P(m − 1) is true, and the step gives P(m), a contradiction. That argument uses the well-ordering of the whole numbers: see{' '}
            <Link href="/proof-techniques/well-ordering-principle" className={LINK}>
              The Well-Ordering Principle
            </Link>
            , where the two principles are shown to be equivalent.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Checking a Formula by Induction"
          theme="teal"
          description={
            <p>
              Type a term f(i) and a claimed total g(n), or pick one. The page checks the base case and then the inductive step, g(k) + f(k + 1) = g(k + 1), as an identity
              between formulas in k. When both hold it writes out the proof. The last three presets fail: one agrees with the sum five times before breaking, and the
              other two fail in opposite ways.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <InductionChecker />
        </ClientOnly>
        <TheoremProof kind="Theorem" statement={<>For every n ≥ 1, 1 + 2 + ⋯ + n = n(n + 1)/2.</>}>
          <p>
            <em>Base case</em>, n = 1: the left side is 1 and the right side is 1·2/2 = 1.
          </p>
          <p>
            <em>Inductive step.</em> Let k ≥ 1 and assume 1 + 2 + ⋯ + k = k(k + 1)/2. Adding k + 1 to both sides,
          </p>
          <Formula>
            1 + 2 + ⋯ + k + (k + 1) = k(k + 1)/2 + (k + 1) = (k + 1)(k + 2)/2,
          </Formula>
          <p>which is the statement for n = k + 1. By induction it holds for every n ≥ 1.</p>
        </TheoremProof>
        <DeepDive title="Where induction comes from" accentColor="teal">
          <p>
            Francesco Maurolico’s <em>Arithmeticorum libri duo</em>, written in 1557 and printed in 1575, proves that the sum of the first n odd numbers is n² by an argument
            that passes from each case to the next. Historians disagree about how fully it is an induction in the modern sense, but it is the earliest well-known example.
            Blaise Pascal’s <em>Traité du triangle arithmétique</em>, written in 1654 and published in 1665, states the method clearly: to prove a property of every row of his
            triangle, he proves it for the first row and shows that if it holds for one row it holds for the next.
          </p>
          <p>
            The name came later. Augustus De Morgan’s 1838 article “Induction (Mathematics)” in the <em>Penny Cyclopaedia</em> called it successive induction and, in passing,
            mathematical induction, which is the name that stuck. It is not induction in the scientific sense, generalising from examples, which proves nothing. Richard Dedekind (1888) and Giuseppe Peano (1889) made induction an axiom of the natural numbers: any set that
            contains 0 and contains n + 1 whenever it contains n contains every natural number.
          </p>
          <p>
            Induction proves a formula but does not find it. The usual way to find one is to guess from data and then prove the guess, which is what the checker supports.
            For sums of powers there are systematic methods; see <ModuleLink href="/combinatorics/identities">Combinatorics: Combinatorial Identities</ModuleLink> and{' '}
            <ModuleLink href="/algorithms/recurrences">Algorithms: Recurrences</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="All Horses Are the Same Colour"
          theme="teal"
          description={
            <p>
              A famous false proof by induction, here run on a herd whose colours you choose. Step through the inductive step line by line with two horses of different
              colours, then raise k and look again.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <HorsesProof />
        </ClientOnly>
        <DeepDive title="Finding the broken step" accentColor="teal">
          <p>
            The claim is that in any group of n horses, all have the same colour. The base case, one horse, is true. The step takes k + 1 horses, applies the hypothesis to
            the first k and to the last k, and argues that the two groups share a horse, so their colours agree. That last move needs the groups to overlap, and they overlap
            in k − 1 horses. For k ≥ 2 that is at least one horse, and the step is correct. For k = 1 the groups are {'{h₁}'} and {'{h₂}'}: no overlap, no link.
          </p>
          <p>
            One failure is enough. Induction needs every link from the base onwards, and the chain here breaks at its first link. George Pólya set the same trap in 1954, in
            <em>Induction and Analogy in Mathematics</em>, as “any n girls have eyes of the same colour”; the horses come from a 1961 satirical article by Joel E. Cohen. The lesson generalises: when an inductive step argues about “the others” or “the overlap”, test it
            on the smallest case it is used for.
          </p>
          <p>
            The second classic failure is the reverse. Σ i = (n² + n + 1)/2 has a correct inductive step, but its base case is false (3/2 ≠ 1), so it is false for every n.
            See{' '}
            <Link href="/proof-techniques/when-proofs-go-wrong" className={LINK}>
              When Proofs Go Wrong
            </Link>{' '}
            for more broken arguments.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Induction proves P(n) for every n ≥ n₀ from two pieces: the base case P(n₀), and the step P(k) ⇒ P(k + 1) for every k ≥ n₀.</li>
          <li>The step must use the hypothesis P(k), and must work at every k from the base on, including the smallest.</li>
          <li>A valid step with a false base case proves nothing: the truth has nowhere to start.</li>
          <li>The step can need a later start than the statement’s truth suggests, as 2ⁿ &gt; n² shows: the proof starts at 5.</li>
          <li>Induction checks a formula; finding the formula is a separate job, usually done by guessing from data.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/proof-techniques/strong-induction" className={LINK}>
            Strong and Structural Induction
          </Link>{' '}
          for steps that use every earlier case,{' '}
          <Link href="/proof-techniques/well-ordering-principle" className={LINK}>
            The Well-Ordering Principle
          </Link>{' '}
          for induction run backwards, and <ModuleLink href="/combinatorics">Combinatorics</ModuleLink> for many identities to prove this way.
        </p>
      </SummaryCard>
    </ProofTechniquesPageLayout>
  );
}
