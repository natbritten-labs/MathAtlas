'use client';

import { RandomMatrixPageLayout } from '@/components/RandomMatrix/RandomMatrixPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { UniversalityLab } from '@/components/RandomMatrix/Universality/UniversalityLab';
import { GlobalVsLocal } from '@/components/RandomMatrix/Universality/GlobalVsLocal';
import { WhenItFails } from '@/components/RandomMatrix/Universality/WhenItFails';
import { WhatUniversalityBuys } from '@/components/RandomMatrix/Universality/WhatUniversalityBuys';

export default function UniversalityPage() {
  return (
    <RandomMatrixPageLayout slug="universality">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Entries Do Not Matter
        </h2>
        <p className="text-foreground/80">
          Fill a matrix with bell-curve numbers, coin flips or uniform draws:
          the gaps between eigenvalues come out identical. The spacings remember
          nothing about the entries.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Swap the Ingredients
        </h2>
        <p className="text-foreground/80 mb-4">
          Collect a few thousand spacings on Gaussian entries and note the
          distance to the Wigner curve. Switch to ±1 or uniform and collect
          again: the number barely moves. Then try Cauchy.
        </p>
        <UniversalityLab />
        <DeepDive title="The Entries Do Not Matter" accentColor="cyan">
          <p>
            Fill a symmetric matrix with Gaussian numbers and the gaps between
            neighbouring eigenvalues follow a particular law. Fill it with coin
            flips instead — every entry either +1 or −1, no bell curve anywhere —
            and the gaps follow the <em>same</em> law. Fill it with numbers drawn
            flat from an interval: same law again.
          </p>
          <p>
            This is the deep claim of the subject, and it is much stronger than it
            first sounds. It is not that the three answers are similar. It is that
            they converge to the identical limiting distribution, so that a
            measurement of eigenvalue spacings carries <strong>no information
            whatsoever</strong> about what the entries were.
          </p>
          <p>
            The statement is known as the Wigner–Dyson–Gaudin–Mehta conjecture. It
            was proved for wide classes of matrices in roughly 2009 to 2012, through
            work of the Erdős–Yau school and of Tao and Vu, using different methods
            that arrived at overlapping results — which is why it is fairer to
            describe it as a body of work over several years than to attach it to a
            single paper or a single date.
          </p>
        </DeepDive>
        <DeepDive title="Swap the Ingredients" accentColor="cyan">
          <p>
            Four entry distributions, one matrix size, one histogram. Three of the
            four have variance 1 and differ in every other respect. The fourth has
            no variance at all, and is here because the theorem needs finite
            variance and it is worth seeing what that hypothesis is doing.
          </p>
          <p>
            <strong>Try it:</strong> Collect a few thousand spacings on Gaussian,
            note the distance to the Wigner curve, then switch to ±1 coin flips
            and collect the same amount. The number barely moves. Measured offline
            over 24 dense 150 × 150 matrices each, the three finite-variance laws
            gave 0.072, 0.098 and 0.100 — a spread of under 0.03, against a
            distance to Poisson of about 0.53 for all of them.
          </p>
          <p>
            <strong>A prediction that failed, and what actually happened:</strong>{' '}
            the natural expectation is that Cauchy entries — infinite variance,
            outside the theorem&rsquo;s hypotheses — will break the spacing
            statistics. They do not, at any size tested here. Measured with the
            density estimated locally rather than assumed, the distance from the
            Cauchy spacings to the Wigner curve was 0.53 at n = 80, 0.14 at
            n = 160 and 0.09 at n = 320: moving <em>toward</em> the Gaussian
            answer of about 0.08, while the distance to Poisson stayed above 0.45
            throughout. What Cauchy destroys is the global law — the spectrum
            spans about 1,900 at n = 80, 7,000 at n = 160 and 17,000 at n = 320,
            against a steady 3.9 for Gaussian entries, and that failure grows with
            n rather than healing. The honest summary is that infinite variance
            wrecks the semicircle and leaves the local repulsion standing, which
            is a more interesting fact than the one we went looking for.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Two Different Questions
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the scale slider: the left chart stretches while the right one
          sits still. Then switch to sample covariance matrices: a new global
          shape, the same spacings.
        </p>
        <GlobalVsLocal />
        <DeepDive title="Two Different Questions" accentColor="cyan">
          <p>
            The Cauchy result only makes sense once the two questions are properly
            separated. <strong>Where are the eigenvalues?</strong> is a global
            question, and its answer is a curve: a semicircle for Wigner matrices,
            something else for other ensembles. <strong>How far apart are
            neighbours?</strong> is a local question, and its answer survives
            changes that rewrite the global curve completely.
          </p>
          <p>
            <strong>Try it:</strong> Drag the scale slider and watch the left
            chart stretch while the right one sits still — that much is exact
            arithmetic rather than a statistical claim, since multiplying a matrix
            by a constant multiplies every eigenvalue by it. Then switch to
            sample covariance matrices. The global density changes shape entirely,
            with an edge away from zero and a long right tail, and the spacings
            land on the same Wigner curve regardless.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Where It Stops
        </h2>
        <p className="text-foreground/80 mb-4">
          Sample both columns. The top charts converge to the same semicircle,
          but the spacings below do not: the diagonal matrix has independent
          eigenvalues, and they do not repel.
        </p>
        <WhenItFails />
        <DeepDive title="Where It Stops" accentColor="cyan">
          <p>
            Universality is not the claim that everything is a random matrix. The
            clean way to see the boundary is to build something with the right
            global density and the wrong local structure — and the easiest such
            thing is a diagonal matrix, whose eigenvalues are simply its entries.
          </p>
          <p>
            Draw those entries from the semicircle distribution itself. Now the
            global spectral density is not approximately a semicircle, it is exactly
            one. And the spacings collapse to Poisson, because independent points do
            not repel.
          </p>
          <p>
            <strong>Try it:</strong> Sample both columns. The top charts converge
            to the same curve; the bottom ones converge to different ones. The
            gap at zero on the left is level repulsion, and its absence on the
            right is what independence looks like.
          </p>
          <p>
            So the hypothesis that carries the weight is <strong>independence of
            the entries</strong>, not the shape of their distribution. Correlate
            them strongly enough, or impose enough structure, and the eigenvalues
            stop pushing on one another. That is the direction from which
            counterexamples come, not from replacing one bell curve with another.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          What It Licenses
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the three cases. In each, notice what is predicted (a
          distribution) and what is given up (every individual fact).
        </p>
        <WhatUniversalityBuys />
        <DeepDive title="What It Licenses" accentColor="cyan">
          <p>
            The reason this matters outside mathematics is a licensing argument.
            Nobody knows the Hamiltonian of a uranium nucleus. Universality says
            that you do not need to: if you are willing to grant that the operator
            is complicated and Hermitian, the local statistics of its levels are
            already determined, and they are the statistics of a matrix full of
            noise.
          </p>
          <p>
            <strong>Try it:</strong> Step through the three cases and notice what
            is constant: in each one, the thing predicted is a distribution, and
            the thing surrendered is every individual fact. That trade is the
            whole method.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-cyan-50 to-sky-50 dark:from-cyan-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Eigenvalue spacings do not depend on the distribution of the entries.</li>
          <li>Where eigenvalues are (global) and how far apart (local) are different questions.</li>
          <li>Heavy tails break the global law but not the local one.</li>
          <li>Independence of the entries is what makes it work.</li>
        </ul>
      </section>
    </RandomMatrixPageLayout>
  );
}
