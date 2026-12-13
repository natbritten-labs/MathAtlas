import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ProofTechniquesPageLayout } from '@/components/ProofTechniques/ProofTechniquesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Proof, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RootDescent } from '@/components/ProofTechniques/ProofByContradiction/RootDescent';
import { EuclidPrimes } from '@/components/ProofTechniques/ProofByContradiction/EuclidPrimes';
import { LogRace } from '@/components/ProofTechniques/ProofByContradiction/LogRace';

export const metadata: Metadata = {
  title: 'Proof by Contradiction | Proof Techniques | MathAtlas',
  description:
    'The irrationality of √n run as a descent on your own fraction, Euclid’s argument for infinitely many primes with the product plus one factored live, the Euclid–Mullin sequence, and why log₂ 3 is irrational.',
};

const LINK = 'text-module hover:underline';

export default function ProofByContradictionPage() {
  return (
    <ProofTechniquesPageLayout slug="proof-by-contradiction">
      <PageHeader title="Proof by Contradiction" theme="teal">
        <p>
          To prove a statement, assume it is false and follow the consequences until they collide with something known to be true. The assumption must then have been wrong. The method
          is at its best for statements that say something does <em>not</em> exist: no fraction equals √2, no finite list holds every prime, no p and q make 2<sup>p</sup> equal to 3
          <sup>q</sup>. Assuming the object exists gives you something to compute with.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Descent on Your Own Fraction"
          theme="teal"
          description={
            <p>
              Suppose √n = p/q. Then, with a the whole-number part of √n, the fraction (nq − ap)/(p − aq) also equals √n and has a smaller positive denominator. Type a fraction close to
              √n, or press “Closer fraction”, and watch the step run on it. The sky bars are the denominators.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <RootDescent />
        </ClientOnly>
        <TheoremProof name="known to Aristotle" statement={<>√2 is irrational.</>}>
          <p>
            Suppose, for contradiction, that √2 is rational. Then √2 = p/q for positive integers p and q, and we may take the fraction in lowest terms, so p and q have no common factor
            except 1. Squaring,
          </p>
          <Formula>p² = 2q².</Formula>
          <p>
            So p² is even, and therefore p is even (proved by contrapositive in{' '}
            <Link href="/proof-techniques/proof-by-contrapositive" className={LINK}>
              Proof by Contrapositive
            </Link>
            ). Write p = 2r. Then 4r² = 2q², so q² = 2r² is even and q is even too. Now 2 divides both p and q, contradicting lowest terms. So √2 is not rational.
          </p>
        </TheoremProof>
        <DeepDive title="Two proofs, and the story of the Pythagoreans" accentColor="teal">
          <p>
            The parity proof above and the descent in the demo are two routes to the same contradiction. The parity proof needs the fraction in lowest terms, which itself rests on the
            well-ordering of the positive integers (a smallest denominator exists). The descent uses well-ordering directly: from one fraction equal to √n it builds another with a smaller
            positive denominator, and repeating this would give an endless decreasing list of positive integers, which cannot exist. It works for every non-square n at once, using only
            a &lt; √n &lt; a + 1. See{' '}
            <Link href="/proof-techniques/well-ordering-principle" className={LINK}>
              The Well-Ordering Principle
            </Link>{' '}
            for infinite descent in general.
          </p>
          <p>
            Why the step works: if p = q√n, then nq − ap = q√n(√n − a) and p − aq = q(√n − a), so their ratio is √n, and the new denominator q(√n − a) lies strictly between 0 and q
            because 0 &lt; √n − a &lt; 1. On a fraction that is only close to √n the same algebra shows p² − nq² is multiplied by a² − n each step, so it never becomes 0, and the descent
            soon leaves the interval between a and a + 1 and stops. Fractions like 99/70, whose p² − 2q² is ±1, are the convergents of the continued fraction of √2; see{' '}
            <ModuleLink href="/number-theory/continued-fractions">Number Theory: Continued Fractions</ModuleLink>.
          </p>
          <p>
            History: Aristotle (Prior Analytics I.23, 4th century BCE) cites the incommensurability of the diagonal as the model of an argument that ends in an impossibility, “odd numbers
            would equal even ones”. Plato’s Theaetetus (147d) credits Theodorus of Cyrene with showing that √3, √5, … up to √17 are irrational, case by case. Later writers, Iamblichus
            among them around 300 CE, tell of a Pythagorean, often named as Hippasus of Metapontum, drowned at sea for revealing the irrational. That story is legend: no source from
            the time supports it.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Euclid’s Primes"
          theme="teal"
          description={
            <p>
              Pick a finite list of primes. Their product plus one, N, is factored in your browser, and its prime factors (amber) are never on your list. The second mode keeps going,
              adding the smallest new prime each time: the Euclid–Mullin sequence.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <EuclidPrimes />
        </ClientOnly>
        <div className="space-y-3">
          <Theorem name="Euclid, Elements IX.20">Given any finite list of primes, there is a prime not on the list. So there are infinitely many primes.</Theorem>
          <Proof>
            <p>
              Let p₁, p₂, …, p<sub>k</sub> be any finite list of primes, and let N = p₁p₂⋯p<sub>k</sub> + 1. Since N ≥ 2, N has at least one prime factor p. If p were one of p₁, …, p
              <sub>k</sub>, it would divide both p₁p₂⋯p<sub>k</sub> and N, hence their difference, 1. No prime divides 1. So p is a prime not on the list.
            </p>
          </Proof>
        </div>
        <DeepDive title="Euclid argued directly; the contradiction came later" accentColor="teal">
          <p>
            Euclid’s own statement (Elements, Book IX, Proposition 20, around 300 BCE) reads, in Heath’s translation, “Prime numbers are more than any assigned multitude of prime numbers.”
            His proof takes three primes, forms their product plus one, and shows a new prime must exist. It is a construction, and it never claims N is itself prime. Its only
            contradiction is the small one in the proof above: a prime factor of N that was on the list would divide 1. The familiar version, “suppose there are only finitely many
            primes, multiply them all and add one”, wraps the whole construction in a second contradiction. That outer wrapping is harmless but unnecessary: the statement “any
            finite list misses a prime” is proved without ever assuming the list holds every prime.
          </p>
          <p>
            N need not be prime: 2·3·5·7·11·13 + 1 = 30031 = 59 × 509, both new. In 1963 Albert Mullin asked what happens if you start from nothing and always add the smallest new prime.
            The result, OEIS A000945, runs 2, 3, 7, 43, 13, 53, 5, 6221671, … . The demo recomputes the first 19 terms; the 20th already needs the smallest factor of a 70-digit number
            whose other factor resists the browser. The OEIS lists 51 known terms, and the 52nd needs the factorisation of a 335-digit number that nobody has managed. Daniel Shanks
            conjectured in 1991 that every prime eventually appears; it is still open.
          </p>
          <p>
            For how the primes are spread out, which Euclid’s argument says nothing about, see <ModuleLink href="/number-theory/prime-distribution">Number Theory: Prime Distribution</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Is log₂ 3 a Fraction?"
          theme="teal"
          description={
            <p>
              If log₂ 3 = p/q then 2<sup>p</sup> = 3<sup>q</sup>. Choose p and q, or other bases a and b, and the page computes both powers exactly. Some fractions come remarkably close;
              none can be exact unless a and b are powers of one common number.
            </p>
          }
        />
        <ClientOnly minHeight={540}>
          <LogRace />
        </ClientOnly>
        <TheoremProof statement={<>log₂ 3 is irrational.</>}>
          <p>
            Suppose, for contradiction, that log₂ 3 = p/q with integers p and q, q ≥ 1. Since 1 &lt; 3 &lt; 4, log₂ 3 lies between 1 and 2, so p ≥ 1. Then 2<sup>p/q</sup> = 3, and raising
            both sides to the power q,
          </p>
          <Formula>
            2<sup>p</sup> = 3<sup>q</sup>.
          </Formula>
          <p>The left side is even because p ≥ 1, and the right side is odd, a product of odd numbers. An even number cannot equal an odd one, so no such p and q exist.</p>
        </TheoremProof>
        <DeepDive title="Contradiction or contrapositive?" accentColor="teal">
          <p>
            A proof by contradiction of “if P then Q” assumes P and not Q together and derives something impossible: a statement and its negation, or a fact like “even = odd”. A proof by
            contrapositive assumes only not Q and derives not P. The contrapositive has a definite target, which makes it easier to check; a contradiction may arrive anywhere, which makes
            it more flexible. For statements of non-existence, such as these three, there is no P to negate and contradiction is the natural choice. See{' '}
            <Link href="/proof-techniques/proof-by-contrapositive" className={LINK}>
              Proof by Contrapositive
            </Link>
            .
          </p>
          <p>
            Many “proofs by contradiction” are direct proofs in disguise. If the argument assumes not Q, proves some R, and then shows R is impossible without ever using the assumption
            again, the assumption was idle and the proof is direct. Euclid’s primes is the standard example: “suppose these are all the primes” is never used. Checking whether the assumption is ever used is a good way to tidy a proof.
          </p>
          <p>
            Logicians separate two moves that look alike. Proving “not A” by assuming A and deriving a contradiction is valid even in intuitionistic logic, which rejects the law of excluded
            middle; proving “A” by assuming “not A” and deriving a contradiction is not. The irrationality proofs here are of the first kind: “irrational” means “not a fraction”. See{' '}
            <ModuleLink href="/logic/natural-deduction">Logic: Natural Deduction</ModuleLink>. The general fact behind the demo is that log<sub>a</sub> b is rational exactly when a and b are
            powers of one common integer, by unique factorisation; for transcendence results about such logarithms see{' '}
            <ModuleLink href="/diophantine-approximation/linear-forms-in-logarithms">Diophantine Approximation: Linear Forms in Logarithms</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A proof by contradiction assumes the statement is false and derives something impossible; it suits statements that something does not exist.</li>
          <li>√n is irrational for every non-square n: from one fraction equal to √n, the descent builds another with a smaller denominator, forever.</li>
          <li>Euclid proved directly that any finite list of primes misses one; the product plus one need not be prime, but its prime factors are always new.</li>
          <li>log₂ 3 is irrational because 2<sup>p</sup> is even and 3<sup>q</sup> is odd; near misses like 2¹⁹ ≈ 3¹² never become equalities.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/proof-techniques/proof-by-contrapositive" className={LINK}>
            Proof by Contrapositive
          </Link>{' '}
          for the technique this one is often confused with,{' '}
          <Link href="/proof-techniques/diagonal-arguments" className={LINK}>
            Diagonal Arguments
          </Link>{' '}
          for contradictions built by diagonalisation, and <ModuleLink href="/number-theory">Number Theory</ModuleLink> for primes and factorisation.
        </p>
      </SummaryCard>
    </ProofTechniquesPageLayout>
  );
}
