import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AbcConjecturePageLayout } from '@/components/AbcConjecture/AbcConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { PolynomialTriples } from '@/components/AbcConjecture/Polynomials/PolynomialTriples';
import { WronskianSteps } from '@/components/AbcConjecture/Polynomials/WronskianSteps';
import { FermatPolynomials } from '@/components/AbcConjecture/Polynomials/FermatPolynomials';

export const metadata: Metadata = {
  title: 'The Theorem for Polynomials | abc Conjecture | MathAtlas',
  description:
    'The Mason–Stothers theorem, the abc conjecture for polynomials, proved: build polynomial triples and count their distinct roots exactly, step through the Wronskian proof, and see Fermat’s Last Theorem for polynomials follow in one line.',
};

export default function PolynomialsMasonStothersPage() {
  return (
    <AbcConjecturePageLayout slug="polynomials-mason-stothers">
      <PageHeader title="The Theorem for Polynomials" theme="violet">
        <p>
          Replace whole numbers by polynomials and the abc conjecture becomes a theorem with a proof that fits on a page. Walter
          Stothers proved it in 1981 and R. C. Mason found it independently in 1983. For polynomials, the radical counts distinct roots:
          if a + b = c with a, b, c coprime and not all constant, then the largest of their degrees is at most n₀(abc) − 1, where n₀
          counts the distinct complex roots of abc. The integer conjecture is modelled on this.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Polynomial Triples"
          theme="violet"
          description={
            <p>
              Type a and b, or pick an example. The demo adds them, finds every root of a, b and c with its multiplicity, exactly, and
              tests the inequality. Repeated roots are the polynomial version of repeated prime factors.
            </p>
          }
        />
        <PolynomialTriples />
        <DeepDive title="Why distinct roots play the part of the radical" accentColor="violet">
          <p>
            A whole number n factors into primes; a polynomial over the complex numbers factors into linear pieces (t − r), one for each
            root r. The radical rad(n) multiplies each prime once, so the polynomial analogue multiplies each (t − r) once: the squarefree
            part f / gcd(f, f′). Its degree n₀(f) counts distinct roots, and the size of a number, log n, corresponds to the degree. The abc
            conjecture says log c ≤ (1 + ε) log rad(abc) + constant; Mason–Stothers says deg c ≤ deg rad(abc) − 1, with no ε and no constant.
          </p>
          <p>
            Equality happens. a = tⁿ, b = 1 gives c = tⁿ + 1 with n₀(abc) = 1 + 0 + n, so the degree n equals n₀ − 1 for every n. The triple
            (t³ + 3t)² + (3t² + 8) = (t² + 2)³ is equally tight, with a square and a cube on the two ends; triples like it are tied to
            Belyi maps and Davenport’s 1965 bound on deg(f³ − g²), the polynomial version of Hall’s conjecture.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Proof, Step by Step"
          theme="violet"
          description={
            <p>
              The whole proof rests on one polynomial, the Wronskian W = a b′ − a′ b. Step through it for a chosen triple and watch each
              claim checked by exact computation.
            </p>
          }
        />
        <WronskianSteps />
        <DeepDive title="The argument in full, and what it needs" accentColor="violet">
          <p>
            Let a + b = c with a, b coprime and not both constant, so c′ = a′ + b′ and W = a b′ − a′ b = a c′ − a′ c = c b′ − c′ b. If W were
            zero, a/b would have zero derivative, so a and b would be proportional, impossible for coprime non-constant polynomials. A root
            of a with multiplicity e is a root of a′ with multiplicity e − 1, so it is a root of W with multiplicity at least e − 1; the same
            goes for b and, through W = a c′ − a′ c, for c. Since a, b, c are pairwise coprime these roots are all different, so the
            polynomial D = gcd(a, a′)·gcd(b, b′)·gcd(c, c′), of degree deg(abc) − n₀(abc), divides W. Comparing degrees,
            deg a + deg b + deg c − n₀(abc) ≤ deg W ≤ deg a + deg b − 1, which gives deg c ≤ n₀(abc) − 1.
          </p>
          <p>
            The proof uses characteristic 0: over a field with p elements the derivative of t<sup>p</sup> is p·t<sup>p−1</sup> = 0, and the
            triple t<sup>p</sup> + 1 = (t + 1)<sup>p</sup> has degree p while abc has only 2 distinct roots. There the theorem holds for
            triples whose derivatives are not all zero. This short form of the argument is due to Noah Snyder (2000), found while he was
            still a high-school student.
          </p>
          <p>
            Nothing like a derivative exists for whole numbers, which is one way to see why the integer conjecture is so much harder.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Fermat for Polynomials"
          theme="violet"
          description={
            <p>
              If aⁿ + bⁿ = cⁿ in coprime polynomials, Mason–Stothers forces n·d ≤ 3d − 1. Try to beat it: pick a, b and n, and read
              off from the root multiplicities whether the sum is an n-th power.
            </p>
          }
        />
        <FermatPolynomials />
        <DeepDive title="Three lines instead of a hundred pages" accentColor="violet">
          <p>
            Suppose aⁿ + bⁿ = cⁿ with a, b, c coprime and d the largest of their degrees. Apply Mason–Stothers to the triple aⁿ, bⁿ, cⁿ: its
            largest degree is n·d, and aⁿbⁿcⁿ has the same distinct roots as abc, at most 3d of them. So n·d ≤ 3d − 1, impossible for n ≥ 3.
            That is Fermat’s Last Theorem for polynomials, a result going back to Liouville in the nineteenth century, here as a corollary.
          </p>
          <p>
            The same template, with abc in place of Mason–Stothers, is how the abc conjecture would give Fermat for whole numbers with large
            exponents; see{' '}
            <Link href="/abc-conjecture/fermat-from-abc" className="text-module hover:underline">
              Fermat from abc
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>For polynomials, the number of distinct roots plays the part of the radical, and the degree plays the part of size.</li>
          <li>Mason–Stothers: coprime a + b = c, not all constant, has max degree at most n₀(abc) − 1, and equality happens.</li>
          <li>The proof divides the Wronskian a b′ − a′ b by the repeated part of abc and compares degrees.</li>
          <li>Fermat’s Last Theorem for polynomials follows at once: n·d ≤ 3d − 1 fails for every n ≥ 3.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/abc-conjecture/the-radical" className="text-module hover:underline">
            The Radical
          </Link>{' '}
          for the integer side of the analogy,{' '}
          <Link href="/abc-conjecture/fermat-from-abc" className="text-module hover:underline">
            Fermat from abc
          </Link>{' '}
          for the integer version of the last step, and the{' '}
          <Link href="/rings-and-fields" className="text-module hover:underline">
            Rings and Fields
          </Link>{' '}
          module for polynomial gcds.
        </p>
      </SummaryCard>
    </AbcConjecturePageLayout>
  );
}
