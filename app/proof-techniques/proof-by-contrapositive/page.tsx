import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ProofTechniquesPageLayout } from '@/components/ProofTechniques/ProofTechniquesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { SquareDivisibility } from '@/components/ProofTechniques/ProofByContrapositive/SquareDivisibility';
import { FourStatements } from '@/components/ProofTechniques/ProofByContrapositive/FourStatements';
import { ChooseTheRoute } from '@/components/ProofTechniques/ProofByContrapositive/ChooseTheRoute';

export const metadata: Metadata = {
  title: 'Proof by Contrapositive | Proof Techniques | MathAtlas',
  description:
    '“If n² is even then n is even” proved through its contrapositive, an implication, its converse, inverse and contrapositive tested for counterexamples on statements you pick, and a route chooser whose algebra is checked symbolically.',
};

const LINK = 'text-module hover:underline';

export default function ProofByContrapositivePage() {
  return (
    <ProofTechniquesPageLayout slug="proof-by-contrapositive">
      <PageHeader title="Proof by Contrapositive" theme="teal">
        <p>
          To prove “if P then Q” you may instead prove “if not Q then not P”. The two statements are false in exactly the same situations, so a proof of one is a proof of the other.
          The switch pays off when the conclusion Q, once negated, hands you something concrete to compute with and the hypothesis P does not. “If n² is even then n is even” is the
          standard example: the hypothesis is about n², the contrapositive starts from n itself.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Turning the Statement Around"
          theme="teal"
          description={
            <p>
              The claim is: if m divides n², then m divides n. Its contrapositive starts from a remainder r ≠ 0 of n and asks whether r² can be a multiple of m. With m = 2 this is the
              classic “n² even implies n even”. Change m and see when the contrapositive survives every case and when a rose remainder breaks it.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <SquareDivisibility />
        </ClientOnly>
        <TheoremProof statement={<>For every integer n, if n² is even then n is even.</>}>
          <p>
            We prove the contrapositive: if n is odd, then n² is odd. Suppose n is odd. Then n = 2k + 1 for some integer k, and
          </p>
          <Formula>
            n² = 4k² + 4k + 1 = 2(2k² + 2k) + 1.
          </Formula>
          <p>
            Since 2k² + 2k is an integer, n² is one more than an even number, so n² is odd. This proves the contrapositive, and so the statement.
          </p>
        </TheoremProof>
        <DeepDive title="Why the contrapositive is the same statement" accentColor="teal">
          <p>
            “If P then Q” is false in exactly one situation: P true and Q false. “If not Q then not P” is false when not Q is true and not P is false, which is again P true and Q false.
            Same failure, same truth table, so the two are logically equivalent. The rule of inference behind it, from “if P then Q” and “not Q” conclude “not P”, is called modus
            tollens; the Stoic logician Chrysippus (3rd century BCE) listed it among his basic forms of argument. See{' '}
            <ModuleLink href="/logic/propositional-logic">Logic: Propositional Logic</ModuleLink> for truth tables in general.
          </p>
          <p>
            The demo’s claim holds exactly when m is squarefree. If m = p₁p₂…p<sub>k</sub> with distinct primes, and m does not divide n, then some p<sub>i</sub> does not divide n;
            since p<sub>i</sub> is prime it does not divide n·n either (Euclid’s lemma), so m does not divide n². If instead p² divides m for a prime p, take n = m/p: then m divides
            n² = m·(m/p²), but m does not divide n. For m = 4 that is n = 2; for m = 12 it is n = 6.
          </p>
          <p>
            The case m = 2 is exactly the lemma inside the classical proof that √2 is irrational: from p² = 2q² one needs “p² even, so p even”. See{' '}
            <Link href="/proof-techniques/proof-by-contradiction" className={LINK}>
              Proof by Contradiction
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Four Related Statements"
          theme="teal"
          description={
            <p>
              From P and Q you can make four implications: P → Q, its converse Q → P, its inverse ¬P → ¬Q and its contrapositive ¬Q → ¬P. Pick P and Q; the page searches the positive
              integers for counterexamples to all four and sorts every n into one of four boxes.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <FourStatements />
        </ClientOnly>
        <DeepDive title="Converse and inverse are not the statement" accentColor="teal">
          <p>
            A counterexample to P → Q is an n with P and not Q: the top-right box. The contrapositive is refuted by the very same n, so the two always stand or fall together. The
            converse Q → P is refuted by the bottom-left box, and so is the inverse ¬P → ¬Q, which is the contrapositive of the converse. That makes two pairs, and the pairs are
            independent: “if n is prime then n is odd” fails only at 2, while its converse fails at 1 and at every odd composite number: 9, 15, 21 and so on.
          </p>
          <p>
            Confusing a statement with its converse is the most common logical slip in proofs. “Every prime greater than 2 is odd” is true; “every odd number greater than 2 is prime”
            is false at 9. When both P → Q and Q → P are proved, P and Q are equivalent, written P ⇔ Q or “P if and only if Q”, and a proof of an “if and only if” always has two
            halves. In the demo, n² even and n even make such a pair.
          </p>
          <p>
            A search that finds no counterexample up to 100,000 is evidence, not a proof. See{' '}
            <Link href="/proof-techniques/what-is-a-proof" className={LINK}>
              What Is a Proof?
            </Link>{' '}
            for patterns that held for millions of cases and then failed, and{' '}
            <Link href="/proof-techniques/statements-and-quantifiers" className={LINK}>
              Statements and Quantifiers
            </Link>{' '}
            for negating statements with “for every” and “there exists”.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Choosing the Route"
          theme="teal"
          description={
            <p>
              Pick a statement and a route. The page writes the first line the route needs, expands the algebra symbolically for each case, checks it coefficient by coefficient, and
              writes the last line, or shows where the route stalls. The yellow line tries the algebra on one value.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <ChooseTheRoute />
        </ClientOnly>
        <DeepDive title="When to reach for the contrapositive" accentColor="teal">
          <p>
            Every proof by contrapositive has the same skeleton. The first line is “Suppose not Q”; the last line is “therefore not P”; the middle uses only what “not Q” gives. A good
            sign that it will help: the hypothesis is about something built from n (n², n³ + 5, 5n + 3) while the conclusion is about n itself. Negating the conclusion then gives a
            formula for n, such as n = 2k + 1, and the rest is algebra.
          </p>
          <p>
            A bad sign: the negated conclusion is a “not”, such as “8 does not divide n² − 1”, which gives nothing to substitute. Then the direct route is usually easier, as in the last
            statement of the demo. Its one-case attempt also shows a common gap: n² − 1 = 4k(k + 1) is a multiple of 4 by algebra alone, and seeing that it is a multiple of 8 needs
            the extra fact that k(k + 1) is even, a split into cases of its own. See{' '}
            <Link href="/proof-techniques/proof-by-cases" className={LINK}>
              Proof by Cases
            </Link>
            .
          </p>
          <p>
            A contrapositive is not a proof by contradiction, though the two are often confused. A proof by contrapositive assumes not Q and reaches not P, a definite statement, with no
            contradiction anywhere. A proof by contradiction assumes P and not Q together and reaches something impossible. Every proof by contrapositive can be dressed up as a
            contradiction (assume P and not Q, derive not P, contradiction with P), but the dressing adds nothing. See{' '}
            <Link href="/proof-techniques/direct-proof" className={LINK}>
              Direct Proof
            </Link>{' '}
            for writing out the algebra in full.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>“If P then Q” and “if not Q then not P” are false in exactly the same cases, so proving one proves the other.</li>
          <li>The converse Q → P and the inverse ¬P → ¬Q form a second pair; neither follows from the original statement.</li>
          <li>A proof by contrapositive starts “Suppose not Q” and ends “therefore not P”. It helps when not Q gives a formula to compute with.</li>
          <li>m dividing n² forces m to divide n exactly when m is squarefree; with m = 2 this is the lemma behind the irrationality of √2.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/proof-techniques/proof-by-contradiction" className={LINK}>
            Proof by Contradiction
          </Link>{' '}
          for the technique most often confused with this one,{' '}
          <Link href="/proof-techniques/statements-and-quantifiers" className={LINK}>
            Statements and Quantifiers
          </Link>{' '}
          for converses and negations, and <ModuleLink href="/number-theory/divisibility">Number Theory: Divisibility</ModuleLink> for Euclid’s lemma.
        </p>
      </SummaryCard>
    </ProofTechniquesPageLayout>
  );
}
