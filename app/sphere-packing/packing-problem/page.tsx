'use client';

import { SpherePackingPageLayout } from '@/components/SpherePacking/SpherePackingPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SquareVsHexagonal } from '@/components/SpherePacking/PackingProblem/SquareVsHexagonal';
import { PackingSandbox } from '@/components/SpherePacking/PackingProblem/PackingSandbox';
import { DensityIsALimit } from '@/components/SpherePacking/PackingProblem/DensityIsALimit';
import { WhyHexagonWins } from '@/components/SpherePacking/PackingProblem/WhyHexagonWins';

export default function PackingProblemPage() {
  return (
    <SpherePackingPageLayout slug="packing-problem">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          How Much of a Page Can Circles Cover?
        </h2>
        <p className="text-foreground/80">
          Push identical coins together on a table until nothing more fits. What fraction of
          the table can they cover? The answer is π/√12 ≈ 90.69%, and the first complete
          proof took until 1940.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Two Ways to Fill a Page
        </h2>
        <p className="text-foreground/80 mb-4">
          Compare circles on a square grid, each touching four, with rows shifted into the
          hollows, each touching six. Drag the radius slider: the circle count changes a
          lot, but both densities never move.
        </p>
        <SquareVsHexagonal />
        <DeepDive title="Two Ways to Fill a Page" accentColor="violet">
          <p>
            Scatter identical coins across a table and push them together until nothing
            more will fit. Some of the table is metal and some of it is bare wood, and the
            ratio between them is the <strong>density</strong> of the arrangement. The
            question is how large that ratio can be made. It sounds like the kind of thing
            you settle in an afternoon with graph paper. It is not: the answer in the plane
            is <strong>π/√12 ≈ 90.69%</strong>, and the first complete proof arrived in
            1940.
          </p>
          <p>
            Two things make the problem hard, and both survive into every higher dimension.
            The first is that &quot;density&quot; is not obviously well defined for an
            infinite arrangement — you have to measure through a finite window, and the
            answer depends on the window. The second is that ruling out every conceivable
            arrangement is a completely different task from finding a good one. A packing is
            a construction; a bound is a proof about all constructions at once. Circles on a
            page are the cleanest place to watch that distinction do its work.
          </p>
          <p>
            The obvious arrangement puts circles on a square grid, each touching four
            others. The better one shifts every second row sideways by one radius, so the
            circles drop into the hollows below and each one touches six. Both repeat a
            single tile forever, which is what makes them easy to evaluate: the density of
            a repeating pattern is settled entirely inside{' '}
            <strong>one fundamental cell</strong>. Count the circle area in the cell, divide
            by the cell&rsquo;s area, and you are done — no infinite sum, no limit, just two
            numbers. The square cell measures 2r × 2r and contains four quarter-circles, so
            the ratio is πr²/4r² = π/4. The hexagonal cell is a rhombus with the same base
            sheared over, area 2√3 r², and it still holds exactly one circle&rsquo;s worth.
            Same numerator, smaller denominator.
          </p>
          <p>
            <strong>Try it:</strong> Drag the radius slider from end to end. The circle
            count on screen changes more than thirty-fold; both densities do not move at
            all. Every r in the ratio cancels against another r, which is why the answer
            is a pure number and not a measurement — a packing of atoms and a packing of
            oranges obey the same arithmetic.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Try to Beat It
        </h2>
        <p className="text-foreground/80 mb-4">
          Add circles one at a time and shove them around; thirty fit, and overlapping pairs
          glow red. Press Snap to hexagonal when you have had enough, then try to add one
          more.
        </p>
        <PackingSandbox />
        <DeepDive title="Try to Beat It" accentColor="violet">
          <p>
            Knowing that the hexagonal arrangement reaches 90.69% is not the same as
            believing nothing else does better. The sandbox below removes the two things
            that usually get in the way. Every circle is the same size, so density is
            nothing but a headcount — how many fit — and the region has no edges at all: it
            is a <strong>torus</strong>, where a circle leaving the right side reappears on
            the left, and the faint ghosts show where its wrapped copy lands. Overlapping
            pairs glow red and stop counting. The box is sized so that thirty circles fit
            hexagonally and exactly fill it to π/√12, which means the thirty-first has
            nowhere to go.
          </p>
          <p>
            <strong>Try it:</strong> Add circles one at a time and shove them around by
            hand. Somewhere in the high twenties it gets genuinely difficult, and the
            arrangement you end up wrestling toward is the hexagonal one — rows of circles
            sitting in the hollows of the row below. Press Snap to hexagonal when you have
            had enough, then try to add one more.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          What &quot;Density&quot; Has to Mean
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Grow the window and watch the measured density swing wildly at first, then
          settle onto π/√12 as the window gets bigger.
        </p>
        <DensityIsALimit />
        <DeepDive title="What &quot;Density&quot; Has to Mean" accentColor="violet">
          <p>
            An infinite packing covers infinite area inside an infinite plane, and ∞/∞ is
            not a number. The repair is to measure through a finite window and then let the
            window grow: density is the <strong>limit</strong> of covered area over window
            area as the window expands without bound. That definition sounds like
            bookkeeping until you watch a small window in action. Centred on a single
            circle, a tiny window reports 100%. Widen it to a couple of radii and the answer
            plunges to 86%, then overshoots past 91%, lurching up and down according to
            which circles the edge happens to slice. Those swings are entirely a story about
            the <strong>boundary</strong>, and the
            boundary is a ring of fixed thickness around a region growing like s² — so its
            share fades like 1/s, and the true value emerges only in the limit.
          </p>
          <p>
            <strong>Try it:</strong> Press Grow the window and watch the amber ring of
            edge-cut circles thin out relative to the violet interior. The curve thrashes
            below a half-dozen radii and is visually pinned to π/√12 by twenty. Notice
            that the limit is approached but never reached: no finite picture of a packing
            ever displays its own density exactly.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Argument from a Single Circle
        </h2>
        <p className="text-foreground/80 mb-4">
          Each circle owns the territory closer to it than to any other. Drag the
          neighbouring circles or the perturbation slider: the cell area only goes up, never
          below the hexagon&rsquo;s 3.4641.
        </p>
        <WhyHexagonWins />
        <DeepDive title="The Argument from a Single Circle" accentColor="violet">
          <p>
            Here is the idea that turns a global optimisation into a local one. Give every
            circle the territory closer to its centre than to any other centre. The plane is
            carved into <strong>Voronoi cells</strong>, one per circle, with no gaps and no
            overlaps — so the density of the whole packing is an average of the little
            densities π/(cell area). Push that around and the problem inverts: to make the
            packing dense you must make the typical cell <em>small</em>. Every cell contains
            its own circle, so no cell can be smaller than the smallest region that holds a
            unit circle and still tiles the plane. That region is the{' '}
            <strong>regular hexagon</strong>, area 2√3 ≈ 3.4641, and π/2√3 is π/√12 again.
            The square arrangement wastes area because its cell has area 4 for the same
            single circle.
          </p>
          <p>
            <strong>Try it:</strong> Drag the neighbouring circles anywhere you like, or
            haul the perturbation slider across. The cell area readout goes up and refuses
            to come back down: 3.4641 is a floor. Pull the neighbours far enough apart and
            the cell escapes to infinity altogether — a hole in the packing is a cell with
            no bound.
          </p>
          <p>
            Turning that picture into a theorem took a long time, because a real packing
            need not be periodic and its cells need not all be the same. Lagrange&apos;s reduction
            theory of quadratic forms had settled the restricted question back in 1773: among{' '}
            <em>lattice</em> packings, nothing beats the hexagonal one. <strong>Axel Thue</strong> announced the
            general result in 1890, but his argument had a gap that was never satisfactorily
            closed; a complete proof, controlling the average cell area across arrangements
            with no repeating structure at all, came from{' '}
            <strong>László Fejes Tóth</strong> in 1940. Fifty years to remove the word
            &quot;lattice&quot; from a statement about coins on a table is a fair warning
            about what the same question costs in three dimensions and above.
          </p>
        </DeepDive>
        <p className="text-sm text-muted-foreground mt-4">
          See also: Kepler&rsquo;s Orange Stack, where the same question is asked about
          spheres and the answer takes until 1998; and The Lattice Workshop, where cells
          like these are built by hand.
        </p>
      </section>

      <section className="bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The densest circle packing covers π/√12 ≈ 90.69% of the plane.</li>
          <li>Density does not depend on the circle size.</li>
          <li>Density has to be defined as a limit over growing windows.</li>
          <li>No cell holding a circle can be smaller than the regular hexagon.</li>
        </ul>
      </section>
    </SpherePackingPageLayout>
  );
}
