import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TheoryOfComputationPageLayout } from '@/components/TheoryOfComputation/TheoryOfComputationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DescribeDemo } from '@/components/TheoryOfComputation/KolmogorovComplexity/DescribeDemo';
import { CountingDemo } from '@/components/TheoryOfComputation/KolmogorovComplexity/CountingDemo';
import { OmegaDemo } from '@/components/TheoryOfComputation/KolmogorovComplexity/OmegaDemo';

export const metadata: Metadata = {
  title: 'Kolmogorov Complexity | Theory of Computation | MathAtlas',
  description:
    'The length of the shortest program that prints a string: shortest descriptions in a toy language found exactly, LZ77 compression as an upper bound, why most strings are incompressible, why no program computes it, and Chaitin’s Ω approached from below.',
};

const LINK = 'text-module hover:underline';

export default function KolmogorovComplexityPage() {
  return (
    <TheoryOfComputationPageLayout slug="kolmogorov-complexity">
      <PageHeader title="Kolmogorov Complexity" theme="teal">
        <p>
          Sixty-four zeros and sixty-four coin flips are both strings of 64 bits, but one is far simpler than the other: “64 zeros” says it all. The Kolmogorov complexity K(x) of a
          string x is the length of the shortest program that prints it. Ray Solomonoff (1964), Andrey Kolmogorov (1965) and Gregory Chaitin (1966) arrived at the idea
          independently. It measures the information in a single object, it makes “random” precise, and it cannot be computed.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Describing Strings by Programs"
          theme="teal"
          description={
            <p>
              A tiny language: a program is a literal string, two programs one after the other, or a program repeated k times. The page finds the shortest program for each string
              exactly, and compresses it with LZ77 too. Both give upper bounds on how much information the string holds.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <DescribeDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          For a toy language the shortest program can be found by trying every way to cut the string up. For a universal language it cannot, as shown below, but any compressor
          still gives an upper bound: K(x) is at most the size of the compressed file plus the fixed size of the decompressor. LZ77, the method of Abraham Lempel and Jacob Ziv
          (1977) inside zip and gzip, replaces repeats with pointers back to an earlier copy. The choice of universal language changes K by at most a constant, since any
          language can be interpreted in any other by a program of fixed length; this is the invariance theorem, and it is why K is a property of the string rather than of the
          language.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Most Strings Are Incompressible"
          theme="teal"
          description={
            <p>
              Describe every string of length n, all 2ⁿ of them, and count. Green bars are strings with a description shorter than writing them out; orange bars are the rest. The table
              compares the counts with the bound that holds for every description method.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <CountingDemo />
        </ClientOnly>
        <TheoremProof kind="Theorem" name="incompressibility" accent="teal" statement="For every n and c, fewer than 2ⁿ⁻ᶜ strings of length n have K(x) < n − c. So at least half the strings of length n have K(x) ≥ n − 1, and all but a fraction 2⁻ᶜ have K(x) ≥ n − c.">
          <p>
            A program shorter than n − c bits is one of the 1 + 2 + 4 + … + 2ⁿ⁻ᶜ⁻¹ = 2ⁿ⁻ᶜ − 1 binary strings of length less than n − c. Each program prints at most one string. So at
            most 2ⁿ⁻ᶜ − 1 strings have such a short program, out of 2ⁿ strings of length n.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          This is the sense in which a random string is one with no description shorter than itself: almost every string is random, yet, as the theorems below show, no program can
          certify that a particular long string is. The expected value of K over strings drawn from a distribution is close to its Shannon entropy, which links this per-object
          measure to the average one; see <ModuleLink href="/information-theory/shannon-entropy">Information Theory: Shannon Entropy</ModuleLink>.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Why No Program Computes K" theme="teal" />
        <TheoremProof kind="Theorem" name="Kolmogorov, Chaitin" accent="teal" statement="The function x ↦ K(x) is not computable.">
          <p>
            Suppose a program computed K. Using it, write a program P that, given n, runs through all strings in order and prints the first x with K(x) ≥ n. Such an x exists by
            the counting theorem. P with n built in has length about log₂ n + c, where c is the length of P itself. It prints a string x with K(x) ≥ n, so K(x) ≤ log₂ n + c.
            Then n ≤ log₂ n + c, which is false for large n.
          </p>
          <p>
            This is the Berry paradox made rigorous: “the smallest number not definable in fewer than twelve words” defines one in ten words. G. G. Berry suggested it to Bertrand
            Russell, who published it in 1906. In plain English it is a paradox; with programs in place of words it is a proof.
          </p>
        </TheoremProof>
        <Theorem kind="Theorem" name="Chaitin 1974" accent="teal">
          For any consistent formal system F whose theorems can be listed by a program, there is a constant L such that F proves no statement of the form K(x) &gt; L, although all but
          finitely many strings satisfy it.
        </Theorem>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The proof is the same argument with proofs in place of a K-computing program: search all proofs of F for the first theorem “K(x) &gt; L” and print that x. With L larger than
          the length of this search program, it would print a string it just proved needs a longer program, so it never finds one. Gregory Chaitin published this in
          “Information-theoretic limitations of formal systems” (Journal of the ACM, 1974), as a form of Gödel’s incompleteness: see{' '}
          <ModuleLink href="/logic/incompleteness">Logic: Incompleteness</ModuleLink>.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Chaitin’s Ω"
          theme="teal"
          description={
            <p>
              For a machine whose programs form a prefix-free set, Ω is the probability that a random program halts: the sum of 2 to the minus the length over all programs that halt.
              Here the machine is binary lambda calculus. Enumerate every program up to a length, reduce each one, and watch the lower bound climb.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <OmegaDemo />
        </ClientOnly>
        <Formula>Ω = Σ over halting programs p of 2^−|p|</Formula>
        <DeepDive title="What Ω knows" accentColor="teal">
          <p>
            Chaitin defined Ω in “A theory of program size formally identical to information theory” (Journal of the ACM, 1975), using prefix-free programs (also studied by Leonid Levin
            in 1974) so that the sum is at most 1. Ω is a definite real number, and its first n bits answer the halting question for every program of at most n bits: run all
            programs in parallel, adding 2^−|p| as each halts, until the total reaches the first n bits of Ω. Any program of length at most n that has not halted by then never
            will, because its halting would push the total past Ω.
          </p>
          <p>
            So Ω packs the halting problem into one number, its bits are incompressible (the first n bits have complexity at least n − c), and a formal system can determine only
            finitely many of them. The lower bound above converges to Ω for this machine, but so slowly that no one can tell how close it is: the orange undecided terms might halt
            after more steps, and the longer programs not yet listed hold the rest. Ω depends on the machine chosen; this is Ω for binary lambda calculus with “has a normal form” as
            halting, and the digits shown are a lower bound, not Ω’s digits.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>K(x), the length of the shortest program printing x, is the information in x; the choice of universal language changes it by at most a constant.</li>
          <li>Any compressor, such as LZ77, gives a computable upper bound on K, but no program computes K itself: that would make the Berry paradox real.</li>
          <li>By counting, most strings of each length are incompressible, yet a formal system can prove K(x) &gt; L for no x once L passes a fixed bound (Chaitin 1974).</li>
          <li>Chaitin’s Ω, the halting probability of a prefix-free machine, can be approached from below by enumeration but never pinned down; its bits encode the halting problem.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/theory-of-computation/the-halting-problem" className={LINK}>
            The Halting Problem
          </Link>
          ,{' '}
          <Link href="/theory-of-computation/lambda-calculus" className={LINK}>
            The Lambda Calculus
          </Link>{' '}
          for the reductions behind Ω, <ModuleLink href="/information-theory/shannon-entropy">Information Theory: Shannon Entropy</ModuleLink> for information on average, and{' '}
          <ModuleLink href="/logic/incompleteness">Logic: Incompleteness</ModuleLink>.
        </p>
      </SummaryCard>
    </TheoryOfComputationPageLayout>
  );
}
