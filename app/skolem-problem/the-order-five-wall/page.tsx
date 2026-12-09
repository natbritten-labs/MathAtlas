import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { SkolemProblemPageLayout } from '@/components/SkolemProblem/SkolemProblemPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TorusOrbit } from '@/components/SkolemProblem/Wall/TorusOrbit';
import { GapScan } from '@/components/SkolemProblem/Wall/GapScan';
import { OrderFiveCensus } from '@/components/SkolemProblem/Wall/OrderFiveCensus';

export const metadata: Metadata = {
  title: 'The Order-Five Wall | The Skolem Problem | MathAtlas',
  description:
    'Two complex-conjugate pairs on one circle and a smaller real root: the order-5 configuration that no known method decides. Follow the orbit on a torus, scan a million terms for near misses, and count how often the shape occurs.',
};

const LINK = 'text-module hover:underline';

export default function TheOrderFiveWallPage() {
  return (
    <SkolemProblemPageLayout slug="the-order-five-wall">
      <PageHeader title="The Order-Five Wall" theme="amber">
        <p>
          Whether an integer linear recurrence of order 5 has a zero is not known to be decidable. Most order-5 sequences fall under the methods of{' '}
          <Link href="/skolem-problem/orders-up-to-four" className={LINK}>
            Orders Up to Four
          </Link>
          . What is left is one configuration: four roots of the same modulus M, forming two complex-conjugate pairs, and one real root r with |r| &lt; M. Then
        </p>
        <p className="text-center">u(n) = Mⁿ·(2|c₁|cos(nθ₁ + φ₁) + 2|c₂|cos(nθ₂ + φ₂)) + c₃rⁿ,</p>
        <p>
          and a zero needs a sum of two cosines to be exponentially small. A single cosine is small only near isolated angles, where Baker’s theorem applies. A sum
          of two cosines vanishes along a whole curve, and nobody knows how to keep the angles (nθ₁, nθ₂) away from it.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Orbit on a Torus"
          theme="amber"
          description={
            <p>
              Plot the angle pairs (nθ₁, nθ₂) on a square with opposite sides glued: a torus. The dominant part vanishes on a curve. A zero needs the orbit point to
              land in a band around that curve, and the band shrinks exponentially.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <TorusOrbit />
        </ClientOnly>
        <DeepDive title="Why one pair is easy and two are hard" accentColor="amber">
          <p>
            With one dominant pair the angle nθ lives on a circle and the cosine vanishes at two points of it, which are arguments of algebraic numbers. How close nθ
            comes to such a point is a linear form in logarithms, and Baker’s theorem bounds it below by a power of n. With two pairs the point (nθ₁, nθ₂) moves on a
            two-dimensional torus. Unless the angles satisfy an integer relation with π, Kronecker’s theorem says the orbit is dense in the torus (the relations
            themselves can be computed, by a theorem of David Masser), so it passes arbitrarily close to the curve F = 0 over and over. A lower bound for |F(nθ₁, nθ₂)|
            would need the orbit to avoid a whole curve to within a power of n, and closeness to a curve is not a linear form in logarithms.
          </p>
          <p>
            Changing the absolute value does not help either. In the survey’s description, such a sequence can have four dominant roots at every Archimedean place
            and three or more at every prime, so it lies outside the class where the Mignotte–Shorey–Tijdeman–Vereshchagin method works. For the preset
            (x² − 2x + 5)(x² − 3x + 5)(x − 1), the only prime that could help is 5, and there three roots are 5-adic units, so three tie for largest.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Near Misses, a Million Terms Out"
          theme="amber"
          description={
            <p>
              The dominant part against the small term, term by term, then a scan to ten million for the orbit’s closest approaches to the curve. The approaches
              improve like a power of n; the target shrinks exponentially.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <GapScan />
        </ClientOnly>
        <DeepDive title="Evidence is not a proof" accentColor="amber">
          <p>
            The scan shows what everyone expects: past the early zeros the dominant part wins by thousands of orders of magnitude, and the gap only widens. A proof
            would need an inequality |F(nθ₁, nθ₂)| &gt; n<sup>−C</sup> for all large n, or any bound that decays more slowly than ρⁿ. No such inequality is known. The
            difficulty is close to that of simultaneous Diophantine approximation with algebraic data, where the known lower bounds come from the subspace theorem
            and are ineffective; see{' '}
            <Link href="/diophantine-approximation/the-subspace-theorem" className={LINK}>
              The Subspace Theorem
            </Link>
            .
          </p>
          <p>
            Each listed sequence’s zeros are nevertheless proved complete, by a p-adic certificate of the kind built in{' '}
            <Link href="/skolem-problem/skolem-meets-schanuel" className={LINK}>
              Skolem Meets Schanuel
            </Link>
            : refine the residue classes until Strassmann’s bound matches or a congruence rules each class out. That works for these sequences. What is missing is a
            proof that it, or anything else, always terminates. The same configuration also links the Skolem Problem to positivity: a decision procedure for
            positivity of simple sequences of order 10 would settle Skolem at order 5 (a reduction from J. Nieuwveld’s 2025 thesis, presented in the 2026 survey),
            while positivity itself is trivial here, since a sequence with no positive real dominant root takes both signs infinitely often.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Census at Order Five"
          theme="amber"
          description={
            <p>
              Every order-5 characteristic polynomial with coefficients in a box, sorted by the shape of its largest roots. Most are decided by a known method; a
              handful are not.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <OrderFiveCensus />
        </ClientOnly>
        <DeepDive title="What is known, December 2026" accentColor="amber">
          <p>
            Unconditionally, the Skolem Problem is decidable up to order 4 and open at order 5, even for simple integer sequences, and the open case is exactly the
            configuration on this page. Richard Lipton, Florian Luca, Joris Nieuwveld, Joël Ouaknine, David Purser and James Worrell (LICS 2022) showed that order 5 is
            decidable assuming the Skolem conjecture, also called the exponential local–global principle, and decidable unconditionally for reversible integer
            sequences (those whose backward continuation stays integral) up to order 7. Bilu, Luca, Nieuwveld, Ouaknine, Purser and Worrell (MFCS 2022) gave an
            algorithm for all simple sequences that terminates assuming the Skolem conjecture and the p-adic Schanuel conjecture, and whose answers come with
            checkable certificates. Luca, Ouaknine and Worrell (arXiv:2607.15510, July 2026) showed that a strengthened Cramér conjecture on gaps between primes would
            make the problem decidable at every order.
          </p>
          <p>
            Positivity, the question whether every term is non-negative, is decidable up to order 5 (Ouaknine and Worrell, SODA 2014), one order further than
            Skolem, and this configuration is one reason: it is trivial for positivity. The unverified claims of 7 December 2026, decidability at every order stated in Lean
            without public proofs, are described in{' '}
            <Link href="/skolem-problem/where-it-stands" className={LINK}>
              Where It Stands
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>At order 5 the undecided configuration is two conjugate pairs on one circle plus a smaller real root, with no prime where at most two roots dominate.</li>
          <li>The dominant part is Mⁿ times a sum of two cosines, which vanishes along a curve on a torus, not at isolated points.</li>
          <li>A zero needs the orbit (nθ₁, nθ₂) to land in an exponentially thin band around the curve; no theorem keeps it out.</li>
          <li>Individual sequences can be settled by certificates. What is missing is a method guaranteed to work for all of them.</li>
          <li>Order 5 is decidable if the Skolem conjecture holds (LICS 2022), and decidable unconditionally for reversible sequences up to order 7.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/skolem-problem/orders-up-to-four" className={LINK}>
            Orders Up to Four
          </Link>{' '}
          for the method that stops here,{' '}
          <Link href="/skolem-problem/positivity" className={LINK}>
            Positivity
          </Link>{' '}
          for the problem that gets one order further, and{' '}
          <Link href="/diophantine-approximation/linear-forms-in-logarithms" className={LINK}>
            Linear Forms in Logarithms
          </Link>{' '}
          for the tool that runs out.
        </p>
      </SummaryCard>
    </SkolemProblemPageLayout>
  );
}
