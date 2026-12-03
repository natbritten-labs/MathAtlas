'use client';

import React from 'react';
import Link from 'next/link';
import { RamseyTheoryPageLayout } from '@/components/RamseyTheory/RamseyTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { PointsToPolygons } from '@/components/RamseyTheory/HappyEnding/PointsToPolygons';
import { FiveGivesAQuadrilateral } from '@/components/RamseyTheory/HappyEnding/FiveGivesAQuadrilateral';
import { ESConjectureChart } from '@/components/RamseyTheory/HappyEnding/ESConjectureChart';
import { CupsAndCaps } from '@/components/RamseyTheory/HappyEnding/CupsAndCaps';

export default function HappyEndingPage() {
  return (
    <RamseyTheoryPageLayout slug="happy-ending">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          A Question Asked at a Café
        </h2>
        <p className="text-foreground/80">
          Scatter five points with no three in a line and four of them always form a
          convex quadrilateral. Try to stop it.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Try to Prevent It
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the five points and try to get the readout down to 3 &mdash; keep no three
          on a line. Then add points and hunt for a convex pentagon, or load Eight, no
          pentagon and nudge any point.
        </p>
        <PointsToPolygons />
        <DeepDive title="Try to Prevent It" accentColor="rose">
          <p>
            In Budapest in the early 1930s a group of young mathematicians met in
            parks and coffee houses to trade problems. One of them,{' '}
            <strong>Esther Klein</strong>, noticed something and challenged the
            others to prove it: scatter five points on a page so that no three lie
            on a line, and you will always be able to pick four of them that form
            a <strong>convex quadrilateral</strong> — a four-sided figure with no
            dent in it. Try as you like to arrange the five points to prevent it.
            You cannot.
          </p>
          <p>
            George Szekeres solved it. Paul Erdős generalised it on the spot: for
            every n, is there a number of points that forces a convex n-gon? There
            is, and the smallest such number is written <strong>ES(n)</strong>.
            Erdős later named the whole thing the <em>happy ending problem</em>,
            because Klein and Szekeres married in 1937 and stayed married for
            sixty-eight years, dying within an hour of each other.
          </p>
          <p>
            The claim is not that a convex quadrilateral is likely. It is that one
            is unavoidable. Below, five points are yours to move; the demo searches
            every subset on every frame and outlines the largest one in convex
            position. The outline never drops below four vertices, whatever you do
            to the points — as long as no three of them line up.
          </p>
          <p>
            <strong>Try it:</strong> Start with five and spend a moment trying to
            get the readout down to 3. Then add points and hunt for a convex
            pentagon. Load <strong>Eight, no pentagon</strong> to see one of the
            rare configurations that dodges it — two nested quadrilaterals — and
            then drag any point a little. The pentagon appears almost
            immediately, which is why eight is the last number that can escape
            and nine cannot.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Why Five Is Enough
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the three hull cases. In the third, follow the amber line: it cuts
          off one triangle vertex and leaves two to pair with the interior points.
        </p>
        <FiveGivesAQuadrilateral />
        <DeepDive title="Why Five Is Enough" accentColor="rose">
          <p>
            Klein&rsquo;s proof takes about four lines and no machinery at all.
            Take the convex hull of the five points — the shape a rubber band snaps
            into around them. In general position it has 5, 4 or 3 vertices, and
            that is the entire case list. Two of the cases hand you the answer
            immediately. The third needs one idea: a line through the two interior
            points cannot separate all three triangle vertices from each other, so
            two of them end up on the same side.
          </p>
          <p>
            <strong>Try it:</strong> Step to the third case and follow the amber
            line. It enters the triangle through one edge and leaves through
            another, so exactly one vertex is cut off — leaving two on the far
            side to pair with the two interior points.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Four Values, Ninety Years
        </h2>
        <p className="text-foreground/80 mb-4">
          Click along the axis. Solid dots are the four values anyone has proven; hollow
          dots are what the conjecture 2ⁿ⁻² + 1 predicts.
        </p>
        <ESConjectureChart />
        <DeepDive title="Four Values, Ninety Years" accentColor="rose">
          <p>
            ES(3) = 3 is a definition. ES(4) = 5 is Klein&rsquo;s observation.
            ES(5) = 9 was settled in the 1930s by Endre Makai. ES(6) = 17 took until{' '}
            <strong>2006</strong>, when George Szekeres — then in his nineties —
            and Lindsay Peters ran an exhaustive computer search over configurations
            of seventeen points. That is the complete list. Nobody knows ES(7), and
            the numbers 3, 5, 9, 17 make the pattern hard to resist:{' '}
            <strong>2ⁿ⁻² + 1</strong>.
          </p>
          <p>
            <strong>Try it:</strong> Click along the axis. The four solid dots are
            everything anyone has proven exactly; every hollow dot is a guess that
            happens to be a proven lower bound. At n = 10 the conjecture says 257
            and the best explicit theorem still allows anything up to 6,436.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Cups, Caps, and the Same Binomial Coefficient
        </h2>
        <p className="text-foreground/80 mb-4">
          Load the Extremal six preset, which has no 4-cup and no 4-cap. Click anywhere to
          drop a seventh point and watch one chain jump to length 4.
        </p>
        <CupsAndCaps />
        <DeepDive title="Cups, Caps, and the Same Binomial Coefficient" accentColor="rose">
          <p>
            The 1935 paper does not argue about polygons directly. It sorts the
            points left to right and looks for two shapes: a <strong>cup</strong>,
            a run of points whose slopes keep increasing, and a{' '}
            <strong>cap</strong>, a run whose slopes keep decreasing. Both are
            automatically in convex position. The key lemma is a recursion — a set
            with no a-cup and no b-cap has at most C(a+b−4, a−2) points — and
            setting a = b = n gives ES(n) ≤ C(2n−4, n−2) + 1.
          </p>
          <p>
            That binomial coefficient should look familiar. It is the same one
            Erdős and Szekeres used, in the same paper, to bound the diagonal
            Ramsey number by 4ᵏ. The geometry and the{' '}
            <Link
              href="/ramsey-theory/ramseys-theorem"
              className="text-module hover:underline"
            >
              edge-colouring problem
            </Link>{' '}
            are two readings of one counting argument.
          </p>
          <p>
            <strong>Try it:</strong> The <strong>Extremal six</strong> preset has
            no 4-cup and no 4-cap — six is the most points that can avoid both,
            since f(4,4) = 7. Click anywhere on the plot to drop a seventh point and
            watch one of the two chains jump to length 4. It happens wherever you
            click.
          </p>
        </DeepDive>
        <DeepDive title="Suk Settles the Rate" accentColor="rose">
          <p>
            The binomial upper bound is roughly 4ⁿ, and the conjecture says the
            truth is 2ⁿ — a gap of an exponential factor, untouched except for
            lower-order improvements for eighty years. In <strong>2016</strong>{' '}
            Andrew Suk proved ES(n) ≤ 2ⁿ⁺ᵒ⁽ⁿ⁾, which pins the exponential rate at
            exactly 2 and leaves only the o(n) correction and the additive constant
            in dispute. It is the same shape of result as{' '}
            <Link
              href="/ramsey-theory/breaking-four-to-the-k"
              className="text-module hover:underline"
            >
              the 2023 assault on 4ᵏ
            </Link>
            : a base that had not moved for decades, finally moving. And it is
            worth being precise about what is still open — the conjecture ES(n) =
            2ⁿ⁻² + 1 asks for the exact value, and no value has been determined
            since 2006.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-orange-50 dark:from-rose-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Any five points with no three collinear contain a convex quadrilateral.</li>
          <li>Only ES(3) to ES(6) are known: 3, 5, 9, 17, fitting the guess 2ⁿ⁻² + 1.</li>
          <li>The cups-and-caps proof gives the same binomial coefficient as the 4ᵏ Ramsey bound.</li>
          <li>In 2016 Suk pinned the growth rate at 2ⁿ; the exact values are still open.</li>
        </ul>
      </section>
    </RamseyTheoryPageLayout>
  );
}
