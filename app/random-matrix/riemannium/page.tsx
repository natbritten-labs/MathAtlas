'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { RandomMatrixPageLayout } from '@/components/RandomMatrix/RandomMatrixPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { TeaAtPrinceton } from '@/components/RandomMatrix/Riemannium/TeaAtPrinceton';

const ZetaZeroFinder = dynamic(
  () => import('@/components/RandomMatrix/Riemannium/ZetaZeroFinder').then((m) => m.ZetaZeroFinder),
  { ssr: false },
);
const ZeroSpacingsVsGUE = dynamic(
  () =>
    import('@/components/RandomMatrix/Riemannium/ZeroSpacingsVsGUE').then(
      (m) => m.ZeroSpacingsVsGUE,
    ),
  { ssr: false },
);
const PairCorrelation = dynamic(
  () =>
    import('@/components/RandomMatrix/Riemannium/PairCorrelation').then((m) => m.PairCorrelation),
  { ssr: false },
);

export default function RiemanniumPage() {
  return (
    <RandomMatrixPageLayout slug="riemannium">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Two Subjects That Should Never Have Met
        </h2>
        <p className="text-foreground/80">
          The zeros of the Riemann zeta function come from pure arithmetic;
          random matrix eigenvalues come from pure probability. Their spacings
          follow the same law, and nobody knows why.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Finding the Zeros
        </h2>
        <p className="text-foreground/80 mb-4">
          The zeros are found live, as sign changes of the Hardy Z function.
          Drag the height upward and watch the zeros crowd together.
        </p>
        <ZetaZeroFinder />
        <DeepDive title="Two Subjects That Should Never Have Met" accentColor="cyan">
          <p>
            The zeros of the Riemann zeta function are objects of pure arithmetic.
            They encode how the prime numbers are distributed, and nothing about
            them has anything to do with physics. The eigenvalues of a random
            Hermitian matrix are objects of pure probability, invented to model
            atomic nuclei too complicated to solve. There is no reason on earth for
            the two to be related.
          </p>
          <p>
            They have the same statistics. Not approximately, not in some loose
            qualitative sense — the spacings between zeta zeros follow the
            distribution of eigenvalue spacings of large random Hermitian matrices,
            and specifically the unitary class rather than the orthogonal one. This
            was noticed in a common room over tea, has been checked numerically to
            punishing precision, and remains completely unexplained.
          </p>
        </DeepDive>
        <DeepDive title="Finding the Zeros" accentColor="cyan">
          <p>
            Before comparing anything we need zeros, and a great many of them.
            Zeta takes complex arguments, so its zeros are not something a graph
            crosses — but there is a standard trick. The <strong>Hardy Z
            function</strong> is real whenever zeta is evaluated on the critical
            line, and it vanishes exactly where zeta does. Finding zeros becomes
            watching an ordinary wiggly curve change sign.
          </p>
          <p>
            <strong>Try it:</strong> The zeros here are computed as you drag, not
            looked up. While the window sits low enough to overlap the published
            list, the demo reports its own error against it. Slide upward and
            watch the zeros crowd together — the mean gap shrinks like one over
            the logarithm of the height, which is exactly the quantity the next
            comparison has to divide out.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Comparison
        </h2>
        <p className="text-foreground/80 mb-4">
          Gaps between zeta zeros (amber bars) against random Hermitian
          eigenvalue gaps, both rescaled to mean 1. Move up in height and watch
          the bars settle onto the curve.
        </p>
        <ZeroSpacingsVsGUE />
        <DeepDive title="The Comparison" accentColor="cyan">
          <p>
            Now put them side by side. On one side, gaps between zeta zeros. On the
            other, gaps between eigenvalues of random Hermitian matrices. Both
            divided by their own mean spacing so the comparison is about shape
            rather than scale. Neither set of numbers is stored anywhere — the
            zeros are found by the method above and the eigenvalues come from
            matrices generated when the page loads.
          </p>
          <p>
            <strong>Try it:</strong> Move up in height and watch the amber bars
            settle onto the curve. The fit is good but not perfect low down and
            improves as you climb — which is the honest situation. This is a
            statement about a limit, and Odlyzko had to reach zeros near the
            10²⁰-th before the agreement became visually exact.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Formula Montgomery Brought to Tea
        </h2>
        <p className="text-foreground/80 mb-4">
          Montgomery&rsquo;s curve, 1 − (sin πu / πu)², against the flat line
          for independent points. Press <em>Show measured zeros</em> and see the
          dip at short distances.
        </p>
        <PairCorrelation />
        <DeepDive title="The Formula Montgomery Brought to Tea" accentColor="cyan">
          <p>
            Spacing between <em>neighbours</em> is only part of the story. Pair
            correlation asks the fuller question: given a zero, how much more or
            less likely is another zero at distance u than chance would suggest?
            Scattered points give the answer 1 at every distance — no separation is
            preferred. What Montgomery derived instead was{' '}
            <strong>1 − (sin πu / πu)²</strong>, which vanishes at the origin and
            then oscillates in toward 1. Dyson knew that function on sight.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          How It Actually Happened
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the story of the 1972 afternoon tea where Montgomery met
          Dyson.
        </p>
        <TeaAtPrinceton />
        <DeepDive title="How It Actually Happened" accentColor="cyan">
          <p>
            The discovery has an unusually specific setting. It was not the product
            of a research programme aimed at connecting the two fields, because no
            such programme existed. It was a conversation between two people who
            had not met, one of whom happened to recognise the other&rsquo;s
            formula.
          </p>
        </DeepDive>
        <DeepDive title="What This Is and Is Not" accentColor="cyan">
          <p>
            It is worth being precise about what has been established. That the
            zeros and the eigenvalues share statistics is supported by an enormous
            weight of computation and by theorems covering restricted cases. What
            does <em>not</em> exist is a reason. Nobody has produced an argument
            deriving the spacing of the zeros from the arithmetic of the primes and
            arriving at the random matrix answer, and nobody has produced the
            operator whose eigenvalues the zeros would be. The{' '}
            <Link
              href="/random-matrix/unexplained"
              className="text-module hover:underline"
            >
              closing lesson
            </Link>{' '}
            is about that gap. For the zeta function itself, and the explicit
            formula linking its zeros to the primes, see{' '}
            <Link
              href="/number-theory/zeta-function"
              className="text-amber-600 dark:text-amber-400 hover:underline"
            >
              Number Theory
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <p className="text-foreground/80 mb-12">
        See also:{' '}
        <Link
          href="/number-theory/zeta-function"
          className="text-amber-600 dark:text-amber-400 hover:underline"
        >
          Number Theory
        </Link>
        .
      </p>

      <section className="bg-gradient-to-r from-cyan-50 to-sky-50 dark:from-cyan-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Zeta zeros are found as sign changes of the Hardy Z function.</li>
          <li>Each gap is divided by the local mean spacing before comparing.</li>
          <li>The zeros match the unitary class (GUE), more closely the higher you go.</li>
          <li>Nobody can explain why.</li>
        </ul>
      </section>
    </RandomMatrixPageLayout>
  );
}
