import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ProofTechniquesPageLayout } from '@/components/ProofTechniques/ProofTechniquesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { PowerResidueClock } from '@/components/ProofTechniques/ProofByCases/PowerResidueClock';
import { SumsOfSquaresCases } from '@/components/ProofTechniques/ProofByCases/SumsOfSquaresCases';
import { ResidueChecker } from '@/components/ProofTechniques/ProofByCases/ResidueChecker';

export const metadata: Metadata = {
  title: 'Proof by Cases | Proof Techniques | MathAtlas',
  description:
    'Squares, cubes and fourth powers modulo a number you pick, one case per remainder; sums of squares ruled out by cases; a typed divisibility claim checked over every residue in your browser; and the step to the Four Colour Theorem’s computer-checked configurations.',
};

const LINK = 'text-module hover:underline';

export default function ProofByCasesPage() {
  return (
    <ProofTechniquesPageLayout slug="proof-by-cases">
      <PageHeader title="Proof by Cases" theme="teal">
        <p>
          When one argument will not cover everything, split the possibilities into cases that between them cover everything, and prove the claim in each. The split is the part that needs
          care: the cases must be exhaustive, so nothing slips between them. For whole numbers the natural split is by remainder. Every integer leaves one of m remainders on division by
          m, so a claim about infinitely many integers can come down to m small computations.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="One Case per Remainder"
          theme="teal"
          description={
            <p>
              Each dot is a remainder modulo m; a sky arrow runs from r to the remainder of r². Dots no arrow reaches (rose rings) are remainders a square can never leave. Try m = 3, 4 and
              8, then cubes and fourth powers. The yellow dot follows your n.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <PowerResidueClock />
        </ClientOnly>
        <TheoremProof statement={<>For every integer n, n² leaves remainder 0 or 1 on division by 4.</>}>
          <p>Every integer is even or odd, so there are two cases, and between them they cover every n.</p>
          <p>
            <em>Case 1: n is even.</em> Then n = 2k for an integer k, and n² = 4k², which leaves remainder 0.
          </p>
          <p>
            <em>Case 2: n is odd.</em> Then n = 2k + 1, and
          </p>
          <Formula>n² = 4k² + 4k + 1 = 4(k² + k) + 1,</Formula>
          <p>which leaves remainder 1. In both cases n² leaves remainder 0 or 1.</p>
        </TheoremProof>
        <DeepDive title="Why finitely many cases cover every integer" accentColor="teal">
          <p>
            If n = qm + r, then n² = m(q²m + 2qr) + r², so n² and r² leave the same remainder on division by m. The same expansion works for any power, and for any polynomial with integer
            coefficients. That is the lemma that makes the m cases exhaustive. Squares only need ⌊m/2⌋ + 1 of them, because r and m − r have the same square: choosing cases cleverly, or
            noticing that two are alike and saying “without loss of generality”, keeps a proof short.
          </p>
          <p>
            The template for any proof by cases: first line, “There are k cases: …”, naming a split that visibly covers everything; then each case on its own, starting from what that case
            gives; last line, “In every case, …”. The most common error is a split that is not exhaustive, such as treating “n positive” and “n negative” and forgetting n = 0. In
            the demo each split is complete by construction, since every integer has exactly one remainder.
          </p>
          <p>
            Remainders and the arithmetic of them are the subject of <ModuleLink href="/number-theory/modular-arithmetic">Number Theory: Modular Arithmetic</ModuleLink>, and which
            remainders squares can leave is the theory of <ModuleLink href="/number-theory/quadratic-residues">quadratic residues</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Ruling Numbers Out"
          theme="teal"
          description={
            <p>
              Which remainders can a sum of t squares leave modulo m? Each choice of remainders for the t squares is a case, m<sup>t</sup> of them; the bars count how many land on each
              remainder. A rose remainder rules out every integer that leaves it. Pick n and see whether the cases settle it.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <SumsOfSquaresCases />
        </ClientOnly>
        <DeepDive title="What cases can and cannot prove" accentColor="teal">
          <p>
            Modulo 4 squares leave 0 or 1, so two squares add to 0, 1 or 2, never 3: no number of the form 4j + 3, such as 3, 7, 11 or 23, is a sum of two squares. Modulo 8 squares leave
            0, 1 or 4, and three of them never add to 7. Both are complete proofs by cases, of 16 and 512 cases.
          </p>
          <p>
            Cases rule numbers out; they never rule them in. 21 leaves remainder 1 on division by 4 and still is not a sum of two squares. The full answer, that n is a sum of two squares
            exactly when every prime leaving remainder 3 on division by 4 appears in n to an even power, was stated by Pierre de Fermat in a letter of 1640 and first proved by Leonhard
            Euler. Legendre showed in 1798 that n is a sum of three squares unless it has the form 4<sup>a</sup>(8b + 7), and Lagrange proved in 1770 that every positive integer is a sum
            of four squares. No modulus rules anything out for four squares, which is consistent with Lagrange’s theorem but does not prove it: the “ruling in” needs a genuinely different
            argument.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Let the Computer Check Every Case"
          theme="teal"
          description={
            <p>
              Type a polynomial f(n) and a divisor d. The claim “d divides f(n) for every integer n” is decided by the d cases n ≡ 0, 1, …, d − 1, which your browser checks one by one,
              up to a million of them. A green square is a case that holds; a rose one is a counterexample.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <ResidueChecker />
        </ClientOnly>
        <DeepDive title="From a few cases to 633 configurations" accentColor="teal">
          <p>
            Checking every case is called proof by exhaustion. It is a proof, not a test, as long as the cases are provably all the cases. Here a one-line lemma guarantees it: f(n) mod d
            depends only on n mod d. With that lemma, checking n⁵ − n at the 30 remainders mod 30 proves it is divisible by 30 for all infinitely many integers. Without such a lemma,
            checking many cases proves nothing, as the patterns in{' '}
            <Link href="/proof-techniques/what-is-a-proof" className={LINK}>
              What Is a Proof?
            </Link>{' '}
            show.
          </p>
          <p>
            The Four Colour Theorem was proved in exactly this shape. Kenneth Appel and Wolfgang Haken, with John Koch, showed that every planar map must contain one of a finite list of
            configurations (an <em>unavoidable set</em>), and that none of them can occur in a smallest counterexample (each is <em>reducible</em>), so no counterexample exists. The
            first step was done largely by hand with a discharging procedure of 487 rules; the second was checked by computer, configuration by configuration. The proof
            announced in 1976 used 1,936 configurations. The version published in the Illinois Journal of Mathematics in 1977 removed redundant ones and noted that more could
            be dropped, and the final count is usually given as 1,482, though Robin Thomas’s summary of the proof gives 1,476.
          </p>
          <p>
            In 1997 Neil Robertson, Daniel Sanders, Paul Seymour and Robin Thomas gave a new proof along the same lines with an unavoidable set of 633 configurations and 32 discharging
            rules (Journal of Combinatorial Theory, Series B 70, 1997), and in 2005 Georges Gonthier, with Benjamin Werner, checked a complete proof in the Coq proof assistant. The
            human part of these proofs is the lemma that the cases are all the cases; the computer does the rest, as it does in the demo. See{' '}
            <ModuleLink href="/four-color-theorem/reducibility-discharging">Four Color Theorem: Reducibility and Discharging</ModuleLink>,{' '}
            <ModuleLink href="/four-color-theorem/computer-assisted-proof">Computer-Assisted Proof</ModuleLink>, and{' '}
            <Link href="/proof-techniques/proofs-and-computers" className={LINK}>
              Proofs and Computers
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A proof by cases splits the possibilities into cases that cover everything and proves the claim in each; checking that the split is exhaustive is part of the proof.</li>
          <li>For integers, the remainder modulo m is a natural split, and f(n) mod m depends only on n mod m, so m cases cover every integer.</li>
          <li>Cases can rule numbers out (no 4j + 3 is a sum of two squares) but cannot by themselves rule them in.</li>
          <li>The Four Colour Theorem reduces infinitely many maps to a finite set of configurations, 1,936 in 1976 and 633 in 1997, each checked by computer.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/proof-techniques/proof-by-contrapositive" className={LINK}>
            Proof by Contrapositive
          </Link>{' '}
          where cases finish several proofs, <ModuleLink href="/four-color-theorem">Four Color Theorem</ModuleLink> for the most famous proof by exhaustion, and{' '}
          <ModuleLink href="/number-theory/modular-arithmetic">Number Theory: Modular Arithmetic</ModuleLink> for working with remainders.
        </p>
      </SummaryCard>
    </ProofTechniquesPageLayout>
  );
}
