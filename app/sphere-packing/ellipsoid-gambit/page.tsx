'use client';

import { SpherePackingPageLayout } from '@/components/SpherePacking/SpherePackingPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { EmptyMeansPacking } from '@/components/SpherePacking/EllipsoidGambit/EmptyMeansPacking';
import { KlartagEllipsoid } from '@/components/SpherePacking/EllipsoidGambit/KlartagEllipsoid';
import { RandomBeatsDeterministic } from '@/components/SpherePacking/EllipsoidGambit/RandomBeatsDeterministic';
import { LowerBoundLadder } from '@/components/SpherePacking/EllipsoidGambit/LowerBoundLadder';

export default function EllipsoidGambitPage() {
  return (
    <SpherePackingPageLayout slug="ellipsoid-gambit">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          A Record That Would Not Move
        </h2>
        <p className="text-foreground/80">
          Grow an ellipse inside a lattice until lattice points stop it, and you have built
          a sphere packing. In 2025 Bo&rsquo;az Klartag grew it in random directions and
          broke a 78-year-old record.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Empty Interior, Guaranteed Packing
        </h2>
        <p className="text-foreground/80 mb-4">
          Press <em>Inflate until it touches</em>, then <em>Push past the limit</em> and
          watch two translates overlap the moment a lattice point slips inside. Drag the
          handles to reshape the body and see if you can beat the circle.
        </p>
        <EmptyMeansPacking />
        <DeepDive title="Empty Interior, Guaranteed Packing" accentColor="violet">
          <p>
            In 1905 Hermann Minkowski proved that in every dimension n there
            exists a lattice packing of density about <strong>2⁻ⁿ</strong>. The
            proof is a counting argument: average over a family of lattices, show
            the average is good enough, conclude that at least one member must be.
            It produces no lattice. It names no construction. It simply rules out
            the possibility that every lattice is bad.
          </p>
          <p>
            Forty-two years later Claude Ambrose Rogers found something better. He
            took a lattice and grew an <strong>ellipsoid</strong> inside it,
            stopping when lattice points blocked further growth, and read a packing
            off the result. The gain was a factor of n — density{' '}
            <strong>c·n·2⁻ⁿ</strong> instead of 2⁻ⁿ. In 1992 Keith Ball sharpened
            the argument and improved the constant, but the shape of the bound,
            c·n·2⁻ⁿ, did not move. For <strong>78 years</strong> the only further
            gains were logarithmic: a factor of log log n from Venkatesh in 2013,
            and a factor of log n from Campos, Jenssen, Michelen and Sahasrabudhe
            in 2023 (arXiv:2312.10026).
          </p>
          <p>
            Then in 2025 Bo&rsquo;az Klartag — a convex geometer who had never
            worked on sphere packing — went back to the abandoned ellipsoid method
            and changed one thing. Instead of growing the ellipsoid along a fixed
            schedule, he let it grow in <strong>random directions</strong>,
            freezing each direction the moment a lattice point landed on the
            boundary. That single edit bought a second factor of n:{' '}
            <strong>c·n²·2⁻ⁿ</strong>, the largest improvement to the lower bound
            since 1947. In dimension d it packs roughly d times as many spheres as
            Rogers&rsquo; method — about a hundredfold in 100 dimensions, a
            millionfold in a million — and about d/log d times as many as the 2023
            record.
          </p>
          <p>
            Everything that follows rests on one observation, and it is worth
            slowing down for because it is the reason growing a blob has anything
            to do with packing balls. Take a symmetric convex body E centred at the
            origin, and suppose <strong>no nonzero lattice point lies inside
            it</strong>. Then the translates of <strong>E/2</strong>, one centred
            at each lattice point, never overlap.
          </p>
          <p>
            The reason is almost a triviality. Two copies of E/2 centred at u and w
            meet exactly when the difference u − w lies in E. When u and w are both
            lattice points, that difference is itself a lattice point. So
            overlapping translates and interior lattice points are not two related
            conditions — they are the <em>same</em> condition, stated twice. An
            empty interior is a packing certificate, and the only remaining job is
            to make E as large as it can possibly be.
          </p>
          <p>
            <strong>Try it:</strong> Press <em>Inflate until it touches</em> and
            the starting circle grows to radius 1, resting on its four nearest
            lattice points at π/4 ≈ 78.54% — exactly where the deterministic
            method of 1947 begins. Then press <em>Push past the limit</em>: a
            point slips inside the dashed body, and the two translates whose
            centres differ by that point turn red and visibly bleed into each
            other, with the offending difference drawn as a line between their
            centres. Drag either handle to stretch and turn the body and inflate
            again to see whether your shape beats the circle, or press{' '}
            <em>The best ellipse there is</em> for the one that hits π/√12 ≈
            90.69%, the proven ceiling for the plane.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Grow It, and Let Chance Pick the Direction
        </h2>
        <p className="text-foreground/80 mb-4">
          Press <em>Grow another ellipse</em> several times. Each run picks random
          directions, so the final ellipse differs every time, but no lattice point ever
          ends up inside it.
        </p>
        <KlartagEllipsoid />
        <DeepDive title="Grow It, and Let Chance Pick the Direction" accentColor="violet">
          <p>
            So: inflate an ellipsoid until the lattice stops it. The subtlety is
            that an ellipsoid does not have one size, it has n of them — a
            semi-axis in every direction — and they do not have to grow at the same
            rate. Rogers picked the growth schedule in advance. Klartag picks it by
            coin flip.
          </p>
          <p>
            The process runs like this. Choose a random direction and stretch the
            ellipsoid along it, as far as the nearest lattice point allows. That
            point now rests <strong>on</strong> the boundary, and from then on the
            shape may only grow in directions that leave it there — the captured
            point is frozen into the geometry. Pick another random direction among
            those still free, stretch again, capture another point. Continue until
            no free direction remains.
          </p>
          <p>
            In the plane this is over quickly: the first capture kills all but one
            direction, and the second capture ends it. Two points, and the ellipse
            is locked. Watch the run below and check the invariant that matters —
            points land on the boundary, never inside it. The final ellipse is
            therefore a legal E, and by the previous demo its half-scale translates
            are a packing.
          </p>
          <p>
            <strong>Try it:</strong> Press <em>Grow another ellipse</em> several
            times. The only thing that changes between runs is the first random
            direction, and yet the final ellipse comes out differently oriented,
            differently stretched, and differently dense every time. Then switch
            on <em>Show the packing it certifies</em> to see the arrangement the
            run has just proved exists. Some runs land near the deterministic
            circle, some land within a whisker of the hexagonal optimum, and none
            ever puts a point inside.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Why Random Beats Deterministic
        </h2>
        <p className="text-foreground/80 mb-4">
          Push the run count up and press <em>Resample</em>. The worst run never falls below
          the deterministic circle, and the best never passes the hexagonal optimum.
        </p>
        <RandomBeatsDeterministic />
        <DeepDive title="Why Random Beats Deterministic" accentColor="violet">
          <p>
            One run proves nothing; it is luck. The argument is about the{' '}
            <strong>average</strong>. If the expected density of a random run
            exceeds what the deterministic construction gives, then some run must
            beat it — and that run is a genuine packing, because every run is a
            genuine packing. This is Minkowski&rsquo;s averaging trick from 1905,
            applied not to a family of lattices but to a family of{' '}
            <em>growth histories</em>.
          </p>
          <p>
            Run the plane version a few thousand times and the distribution has a
            striking property: the worst outcome is <em>exactly</em> the
            deterministic circle at π/4. Randomising the growth direction cannot
            lose — it can only decline to win. Everything above that floor is pure
            profit, the mean lands around 82%, and the luckiest runs come within a
            fiftieth of a per cent of π/√12, the proven optimum for the plane,
            which nothing can exceed.
          </p>
          <p>
            <strong>Try it:</strong> Push the run count up and press{' '}
            <em>Resample</em> a few times. The histogram is stable, the left edge
            never crosses the circle&rsquo;s mark, and the right edge never
            crosses the hexagonal optimum — the two facts that make the argument
            valid rather than merely encouraging. In two dimensions the average
            gain is a few per cent. The reason the 2025 paper is a landmark is
            that the same mechanism, run in dimension n, gains a factor
            proportional to n.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          What One More Factor of n Buys
        </h2>
        <p className="text-foreground/80 mb-4">
          Start on <em>raw log₂ density</em>, where four bounds look like one line, then
          switch to <em>2⁻ⁿ divided out</em> and drag to pick a dimension.
        </p>
        <LowerBoundLadder />
        <DeepDive title="What One More Factor of n Buys" accentColor="violet">
          <p>
            Every lower bound in this history has the same skeleton:
            poly(n)·2⁻ⁿ. Nobody has ever improved the exponential part — the 2⁻ⁿ is
            untouched since 1905 — so the whole 120-year contest has been fought
            over the polynomial in front of it. Minkowski: a constant. Rogers and
            Ball: one factor of n. Klartag: two.
          </p>
          <p>
            That makes the improvements almost impossible to draw honestly, because
            against 2⁻ⁿ a factor of n² is nothing at all. Plot the raw densities and
            all four curves lie on top of one another, four generations of work
            hidden inside the width of a line. Divide the shared 2⁻ⁿ out and the
            real content appears: on a logarithmic dimension axis the curves become
            straight lines whose <strong>slope counts the powers of n</strong> —
            zero, one, one, two.
          </p>
          <p>
            <strong>Try it:</strong> Start on <em>raw log₂ density</em> to see
            what 120 years of progress looks like at the scale of the exponential
            — a single line, with three more hidden beneath it. Switch to{' '}
            <em>2⁻ⁿ divided out</em> and drag along the chart to pick a
            dimension. The headline multiplier climbs with the dimension, but the
            number underneath it barely moves: divide the gain by n and you get
            the same constant everywhere, which is exactly what &ldquo;one more
            factor of n&rdquo; means.
          </p>
        </DeepDive>
        <DeepDive title="What These Demos Do and Do Not Show" accentColor="violet">
          <p>
            Klartag&rsquo;s theorem is an <strong>asymptotic statement in
            dimension n</strong>, proved by writing the growing ellipsoid as the
            solution of a stochastic differential equation and estimating its
            expected volume. What runs on this page is the discrete,
            low-dimensional process that the differential equation is a continuous
            limit of. It reproduces the <em>mechanism</em> — grow, capture, freeze,
            repeat — and the qualitative payoff that randomising cannot lose and
            usually wins. It does not reproduce the theorem, and no number on this
            page is a value the paper claims.
          </p>
          <p>
            The bound itself is stated with an unspecified absolute constant, so
            the vertical position of the 2025 curve in the last demo is a display
            choice, not a result. What the chart shows honestly is the shape of the
            improvement: one extra power of the dimension. Read the slope, not the
            height.
          </p>
          <p>
            The paper is &ldquo;Lattice packing of spheres in high dimensions using
            a stochastically evolving ellipsoid,&rdquo; published in{' '}
            <em>Inventiones Mathematicae</em>. Henry Cohn has written an expository
            account of the argument for readers who want the analysis rather than
            the animation, and Quanta covered the result in July 2025.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A body with no lattice points inside it certifies a packing.</li>
          <li>Rogers&rsquo; 1947 ellipsoid method beat Minkowski by a factor of n.</li>
          <li>Growing in random directions cannot do worse, and on average does better.</li>
          <li>Klartag&rsquo;s 2025 bound gains a second factor of n.</li>
        </ul>
      </section>
    </SpherePackingPageLayout>
  );
}
