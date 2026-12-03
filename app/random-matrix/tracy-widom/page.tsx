'use client';

import { RandomMatrixPageLayout } from '@/components/RandomMatrix/RandomMatrixPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { LargestEigenvalue } from '@/components/RandomMatrix/TracyWidom/LargestEigenvalue';
import { EdgeScaling } from '@/components/RandomMatrix/TracyWidom/EdgeScaling';
import { SkewNotBell } from '@/components/RandomMatrix/TracyWidom/SkewNotBell';
import { ThreeEdges } from '@/components/RandomMatrix/TracyWidom/ThreeEdges';

export default function TracyWidomPage() {
  return (
    <RandomMatrixPageLayout slug="tracy-widom">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Top of the Spectrum
        </h2>
        <p className="text-foreground/80">
          The largest eigenvalue sits near 2. How much it wobbles, and in what
          shape, is a new law: smaller than a bell curve predicts, and lopsided.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Measuring the Edge
        </h2>
        <p className="text-foreground/80 mb-4">
          Collect a few thousand samples at β = 2 and watch the measured mean,
          variance and skewness settle onto the published Tracy–Widom values.
          Then drop n to 50 and collect again.
        </p>
        <LargestEigenvalue />
        <DeepDive title="The Top of the Spectrum" accentColor="cyan">
          <p>
            The eigenvalues of a large random matrix fill a semicircle on [−2, 2],
            and the largest one sits at the right-hand end. Where exactly? Near 2,
            obviously. The interesting question is how near, and how much it moves
            from one matrix to the next.
          </p>
          <p>
            There is an obvious guess. A matrix of size <em>n</em> is built from
            about n²/2 independent numbers, and quantities built out of many
            independent numbers usually wobble by an amount of order n<sup>−1/2</sup>,
            with a Gaussian shape. Both halves of that guess are wrong. The
            fluctuation is of order <strong>n<sup>−2/3</sup></strong>, which is
            smaller, and its shape is <strong>skewed</strong>, not symmetric.
          </p>
          <p>
            The reason is that the largest eigenvalue is not free to wander. Every
            eigenvalue below it is pushing up against it, and the whole stack has
            to move for the top one to move far. The distribution that comes out of
            that squeeze was identified by Tracy and Widom in the 1990s, and the
            rest of this module is largely about how far it travels beyond matrices.
          </p>
        </DeepDive>
        <DeepDive title="Measuring the Edge" accentColor="cyan">
          <p>
            Take the largest eigenvalue, subtract 2, multiply by n<sup>2/3</sup>,
            and do it a few thousand times. The histogram that builds up is the
            Tracy–Widom distribution — and this demo compares it to the published
            law in the only way that can be done honestly in a browser.
          </p>
          <p>
            There is no elementary formula for the density. Writing it down needs a
            solution of the Painlevé II differential equation, and drawing a smooth
            skewed hump that merely <em>resembled</em> one would be a picture of the
            answer masquerading as evidence for it. So no theoretical curve is drawn
            here. What is compared instead is three published numbers — the mean,
            the variance and the skewness — against the same three numbers measured
            from the sample. If a histogram matches all three, that means something;
            if it matches a curve that was drawn to match it, that means nothing.
          </p>
          <p>
            <strong>Try it:</strong> Collect a few thousand samples at β = 2 and
            watch the measured column settle onto the published one. Then drop the
            matrix size to 50 and collect again — the shape survives, but the mean
            drifts, because n<sup>2/3</sup> is an asymptotic statement and 50 is
            not asymptotic.
          </p>
          <p>
            <strong>What was measured for this page:</strong> at n = 400 with
            10,000 samples, β = 2 gave mean −1.7688, variance 0.8137 and skewness
            0.2358, against the published −1.7711, 0.8132 and 0.2241. The β = 1
            run at the same size gave −1.2787, 1.5805 and 0.2913 against −1.2065,
            1.6078 and 0.2935: the variance and skewness land, and the mean is
            still about 0.07 high, shrinking as n grows. That residual is a real
            finite-size effect and not a disagreement with the theory, but it is
            visible, so it is worth stating rather than rounding away.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Two Thirds, Not One Half
        </h2>
        <p className="text-foreground/80 mb-4">
          Run the measurement and compare the fitted slope with the two dashed
          lines: 2/3 from theory, 1/2 from a central limit guess.
        </p>
        <EdgeScaling />
        <DeepDive title="Two Thirds, Not One Half" accentColor="cyan">
          <p>
            The exponent is the part of this that can be checked directly, without
            any special functions at all. Measure how much the largest eigenvalue
            varies at several matrix sizes, plot the results on logarithmic axes,
            and read off the slope of the line.
          </p>
          <p>
            <strong>Try it:</strong> Run the measurement and compare the fitted
            slope to the two dashed reference lines. The last column of the table
            is the cleaner test: multiplying the spread by n<sup>2/3</sup> gives
            a column of numbers that stops changing, which is what an exponent of
            exactly 2/3 means.
          </p>
          <p>
            Running this offline over n = 25 to 800 with 2,500 samples at each size,
            the fitted exponent came out <strong>−0.6637</strong> for β = 1 and{' '}
            <strong>−0.6671</strong> for β = 2, against a predicted −2/3 = −0.6667
            and a central-limit guess of −0.5. The measurement distinguishes the two
            candidates without any ambiguity at all.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          It Leans
        </h2>
        <p className="text-foreground/80 mb-4">
          Toggle the bell curve on and off. It matches near the peak and misses
          on both flanks in opposite directions &mdash; a different shape, not
          just a different width.
        </p>
        <SkewNotBell />
        <DeepDive title="It Leans" accentColor="cyan">
          <p>
            Skewness is a single number, and single numbers are easy to nod at
            without seeing. So here is the asymmetry directly: the sample, and the
            best Gaussian that can be fitted to it — same mean, same variance, every
            advantage given to the bell curve.
          </p>
          <p>
            <strong>Try it:</strong> Toggle the bell curve on and off. The two
            agree near the peak and part company on both flanks — and they part
            in <em>opposite</em> directions, which is what makes this a shape
            difference rather than a scale difference.
          </p>
          <p>
            Over 12,000 samples at n = 200 and β = 2, the measured tails came out
            asymmetric in exactly the direction the skewness predicts:{' '}
            <strong>1.65%</strong> of samples fell more than two standard deviations
            below the mean against <strong>2.77%</strong> more than two above, where
            a Gaussian would put 2.28% on each side. Three deviations out the gap is
            starker still — 0.050% below against 0.300% above, six times as many on
            the right. A largest eigenvalue that is unusually <em>large</em> only has
            to escape upward into empty space. One that is unusually{' '}
            <em>small</em> has to be pushed down into the crowd, and the crowd pushes
            back.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Three Classes, Three Edges
        </h2>
        <p className="text-foreground/80 mb-4">
          Add samples for all three symmetry classes and compare. Stronger
          repulsion holds the top eigenvalue tighter, so the distribution
          narrows as β rises.
        </p>
        <ThreeEdges />
        <DeepDive title="Three Classes, Three Edges" accentColor="cyan">
          <p>
            The bulk of the spectrum comes in three flavours according to the
            symmetry of the matrix, and so does the edge. Stronger repulsion holds
            the top eigenvalue more tightly, so the distribution narrows as β rises.
          </p>
          <p>
            <strong>A normalisation to be careful about:</strong> the published
            β = 4 constants (−2.3069, 0.5177, 0.1655) are quoted in the classical
            convention for the symplectic ensemble, which is not the one the
            tridiagonal sampler in this module uses. Measured over 12,000 samples
            at n = 400, the sampler gives mean −2.0376 and variance 0.4115 — and
            0.4115 × 2<sup>1/3</sup> = 0.5185 against the published 0.5177, so the
            two conventions differ by a factor of 2<sup>1/6</sup> in scale and by
            nothing else. That factor is measured here rather than derived, and
            the test suite asserts it. The skewness, which no choice of scale can
            change, agrees without any adjustment; it is the statistic to trust
            when conventions are in doubt.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-cyan-50 to-sky-50 dark:from-cyan-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The largest eigenvalue wobbles on a scale of n<sup>−2/3</sup>, not n<sup>−1/2</sup>.</li>
          <li>The eigenvalues below hold it in place.</li>
          <li>Its distribution, Tracy–Widom, leans to the right.</li>
          <li>Stronger symmetry (higher β) narrows it.</li>
        </ul>
      </section>
    </RandomMatrixPageLayout>
  );
}
