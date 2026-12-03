'use client';

import Link from 'next/link';
import { RandomMatrixPageLayout } from '@/components/RandomMatrix/RandomMatrixPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { RepulsionVsPoisson } from '@/components/RandomMatrix/Repulsion/RepulsionVsPoisson';
import { SpacingHistogram } from '@/components/RandomMatrix/Repulsion/SpacingHistogram';
import { TwoByTwo } from '@/components/RandomMatrix/Repulsion/TwoByTwo';
import { BiggestGap } from '@/components/RandomMatrix/Repulsion/BiggestGap';

export default function RepulsionPage() {
  return (
    <RandomMatrixPageLayout slug="repulsion">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Random Points Clump. These Do Not.
        </h2>
        <p className="text-foreground/80">
          Random points clump together and leave holes. The eigenvalues of a
          random matrix are just as random, yet they space themselves out. This
          push is called <strong>level repulsion</strong>.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Two Rows of Dots
        </h2>
        <p className="text-foreground/80 mb-4">
          One row is eigenvalues; the other is independent random points with
          the same average gap. Press <em>Roll continuously</em> and watch, then
          hide the labels and guess which is which.
        </p>
        <RepulsionVsPoisson />
        <DeepDive title="Random Points Clump. These Do Not." accentColor="cyan">
          <p>
            Scatter forty points at random along a line and you will get knots and
            bald patches. That is not bad luck, it is what random means: each point
            is placed without regard for the others, so nothing stops two of them
            landing almost on top of each other. The most likely gap between
            neighbours is zero.
          </p>
          <p>
            The eigenvalues of a random matrix are as random as anything in
            mathematics, and they do not behave like this at all. They space
            themselves out. Two of them almost never sit close together, the gaps
            come in a narrow band around the average, and the whole arrangement
            looks combed rather than sprinkled. <strong>Level repulsion</strong> is
            the name for it, and it is the fact that makes random matrix theory a
            subject rather than an exercise.
          </p>
          <p>
            The reason it matters is that the spacing law is far more rigid than
            the{' '}
            <Link
              href="/random-matrix/spectrum"
              className="text-module hover:underline"
            >
              semicircle
            </Link>{' '}
            it lives inside. Change the matrix, change the entries, change the
            size, and the semicircle stretches and shifts — but rescale to the
            local average and the spacing distribution does not move at all. It is
            the same curve for a uranium nucleus, a chaotic billiard, and,
            apparently,{' '}
            <Link
              href="/random-matrix/riemannium"
              className="text-module hover:underline"
            >
              the zeros of the Riemann zeta function
            </Link>
            .
          </p>
        </DeepDive>
        <DeepDive title="Two Rows of Dots" accentColor="cyan">
          <p>
            No statistics yet. One row is the eigenvalues of an actual matrix,
            rescaled so the average gap is 1. The other row is that many
            independent random numbers on the same interval — same count, same
            span, same average gap. Every difference you can see is a difference in
            arrangement alone.
          </p>
          <p>
            <strong>Try it:</strong> Press <em>Roll continuously</em> and just
            watch for thirty seconds. Then hide the labels and guess: most people
            get it right almost every time within a few pairs, and it is worth
            noticing that you can do this reliably before anyone has told you
            what to look for.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Curve Behind the Picture
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the sample size from 2 matrices to 100 and watch the three
          distances on the right. Only the distance to the correct curve falls.
        </p>
        <SpacingHistogram />
        <DeepDive title="The Curve Behind the Picture" accentColor="cyan">
          <p>
            Collect every gap, rescale so the mean is 1, and histogram them. For
            independent points the answer is e<sup>−s</sup>: highest at zero,
            decaying, no structure. For eigenvalues of a real symmetric matrix it
            is Wigner&rsquo;s surmise, (π/2)·s·e<sup>−πs²/4</sup>, which{' '}
            <em>starts at zero</em>, rises to a hump near s = 0.8 and falls away
            faster than an exponential. Both ends of that description are the
            story: tiny gaps are suppressed, and so are huge ones.
          </p>
          <p>
            Wigner wrote his curve down in the mid-1950s as a guess, derived from
            the smallest case he could solve exactly — the 2×2 below. It is not
            the true large-matrix answer, which needs Fredholm determinants, but it
            sits within a percent or two of it, which is why it is still the curve
            everyone plots.
          </p>
          <p>
            <strong>Try it:</strong> Drag the sample size from 2 matrices to 100
            and watch the three numbers on the right. Only one of them moves. The
            distance to the correct curve falls from around 0.10 to 0.035 while
            the distances to the other two sit exactly where they were — a wrong
            model does not improve with more evidence, and that asymmetry is
            worth more than any eyeball fit.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Two Conditions, Not One
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the handle to set a 2×2 matrix and try to close the gap between
          its eigenvalues &mdash; only the exact centre works. Then switch the
          off-diagonal to complex and try again.
        </p>
        <TwoByTwo />
        <DeepDive title="Two Conditions, Not One" accentColor="cyan">
          <p>
            Why should small gaps be rare at all? The answer is visible on a 2×2
            matrix, which is where Wigner got his curve. For{' '}
            <span className="font-mono text-sm">[[a, b], [b, d]]</span> the two
            eigenvalues are (a + d)/2 ± ½√((a − d)² + 4b²), so the gap between them
            is
          </p>
          <p className="text-center text-foreground font-mono my-4">
            λ₂ − λ₁ = √((a − d)² + (2b)²)
          </p>
          <p>
            which is a <em>distance</em> — the distance from the origin in a plane
            with coordinates a − d and 2b. To make the eigenvalues collide you must
            land on a single point of that plane: a must equal d, <strong>and</strong>{' '}
            b must be zero. Two conditions, not one. Near-collisions therefore
            occupy a small disc rather than a strip, so the probability of a gap
            below s falls like s² and the density of gaps rises like s from zero.
            That linear rise is the entire content of the exponent β = 1.
          </p>
          <p>
            Make the off-diagonal complex and the plane becomes a three-dimensional
            space — the real part, the imaginary part, and a − d must all vanish
            together. Three conditions, probability falling like s³, density rising
            like s². That is β = 2, and it is why{' '}
            <Link
              href="/random-matrix/threefold-way"
              className="text-module hover:underline"
            >
              the exponent takes the values it does
            </Link>{' '}
            and not others.
          </p>
          <p>
            <strong>Try it:</strong> Drag the handle onto the horizontal axis —
            you have set b = 0, and the gap is still |a − d|. Drag it onto the
            vertical axis — now a = d, and the gap is still |2b|. Only the exact
            centre gives zero. Then switch the off-diagonal to complex, nudge the
            imaginary part off zero, and the entire plane becomes degeneracy-free:
            no amount of dragging can close the gap.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Gaps That Never Happen
        </h2>
        <p className="text-foreground/80 mb-4">
          Push to 1,200 runs and compare the widest gaps. Random points often
          leave a hole three spacings wide; eigenvalues almost never do.
        </p>
        <BiggestGap />
        <DeepDive title="The Gaps That Never Happen" accentColor="cyan">
          <p>
            Repulsion has a consequence at the other end too. If neighbouring
            eigenvalues cannot huddle, they also cannot leave a hole — every point
            that fails to appear in one place has to appear somewhere else, and its
            neighbours are pushing back. So the largest gap in a stretch of
            spectrum is not just smaller on average than the largest gap among the
            same number of random points; it is smaller almost every time, and the
            two distributions barely overlap.
          </p>
          <p>
            <strong>Try it:</strong> Push to 1,200 runs and compare the two
            tails. Random points open a gap wider than three mean spacings in
            over 90% of runs of 40; eigenvalues manage it in about 4%. The dashed
            line is the exact mean for the random side, L·H<sub>K</sub>/K, and it
            is worth noting that no such closed form is being used for the
            eigenvalue side — that histogram is measured.
          </p>
        </DeepDive>
        <DeepDive title="The Shape of the Whole Subject" accentColor="cyan">
          <p>
            Everything from here follows from this one behaviour. The exponent β
            counting the conditions for a degeneracy is the same β that indexes{' '}
            <Link
              href="/random-matrix/threefold-way"
              className="text-module hover:underline"
            >
              Dyson&rsquo;s three symmetry classes
            </Link>
            . Repulsion is why the largest eigenvalue fluctuates on a scale of
            N<sup>−2/3</sup> instead of the N<sup>−1/2</sup> a central limit
            theorem would give, which is{' '}
            <Link
              href="/random-matrix/tracy-widom"
              className="text-module hover:underline"
            >
              the Tracy–Widom law
            </Link>
            . And it is the spacing distribution, not the semicircle, that Hugh
            Montgomery described to Freeman Dyson over tea in 1972 and that Dyson
            recognised on the spot — see also{' '}
            <Link
              href="/random-matrix/wigners-nuclei"
              className="text-module hover:underline"
            >
              Wigner&rsquo;s Nuclei
            </Link>{' '}
            for where the idea came from, and{' '}
            <Link
              href="/number-theory"
              className="text-amber-600 dark:text-amber-400 hover:underline"
            >
              Number Theory
            </Link>{' '}
            for the zeta function it collided with.
          </p>
        </DeepDive>
      </section>

      <p className="text-foreground/80 mb-12">
        See also:{' '}
        <Link
          href="/random-matrix/wigners-nuclei"
          className="text-module hover:underline"
        >
          Wigner&rsquo;s Nuclei
        </Link>{' '}
        and{' '}
        <Link
          href="/number-theory"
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
          <li>Eigenvalues avoid each other; independent random points do not.</li>
          <li>Their gaps follow Wigner&rsquo;s surmise, which starts at zero instead of peaking there.</li>
          <li>Closing a 2×2 gap takes two conditions at once, which is why small gaps are rare.</li>
          <li>Repulsion suppresses unusually large gaps too.</li>
        </ul>
      </section>
    </RandomMatrixPageLayout>
  );
}
