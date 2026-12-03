'use client';

import { SpherePackingPageLayout } from '@/components/SpherePacking/SpherePackingPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { BallVolumeCollapse } from '@/components/SpherePacking/HigherDimensions/BallVolumeCollapse';
import { SphereEscapesTheCube } from '@/components/SpherePacking/HigherDimensions/SphereEscapesTheCube';
import { DimensionDial } from '@/components/SpherePacking/HigherDimensions/DimensionDial';
import { NearestNeighborParadox } from '@/components/SpherePacking/HigherDimensions/NearestNeighborParadox';

export default function HigherDimensionsPage() {
  return (
    <SpherePackingPageLayout slug="higher-dimensions">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Intuition Has a Domain of Validity
        </h2>
        <p className="text-foreground/80">
          Your intuition for shapes was trained in three dimensions, and in dimension 40 it
          is wrong about almost everything. Each of those failures makes sphere packing
          harder as the dimension climbs.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Ball That Runs Out of Room
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the dimension slider and watch the unit ball&rsquo;s volume peak at n = 5 and
          then collapse. Switch to the log axis to see both curves keep falling forever.
        </p>
        <BallVolumeCollapse />
        <DeepDive title="The Ball That Runs Out of Room" accentColor="violet">
          <p>
            You have spent your whole life in three dimensions, and your sense of
            how shapes behave was trained there. That training is worth
            something — the intuition is not wrong, it is just{' '}
            <strong>local</strong>. Ask it about dimension 40 and it will answer
            confidently, and it will be wrong about almost everything: how big a
            ball is, where a cube keeps its volume, how far apart randomly
            scattered points are. Every one of those failures has a direct
            consequence for sphere packing, which is why the problem gets harder
            rather than easier as the dimension climbs.
          </p>
          <p>
            The three-dimensional case took 387 years to settle. Dimensions 8 and
            24 fell in 2016 for reasons that have nothing to do with being close
            to three. Everything else remains open. The demos below are the
            reason.
          </p>
          <p>
            The volume of the unit ball is π<sup>n/2</sup> ÷ Γ(n/2 + 1). In one
            dimension it is 2, in two it is π ≈ 3.14, in three it is 4π/3 ≈ 4.19.
            It keeps growing — until dimension 5, where it reaches{' '}
            <strong>8π²/15 ≈ 5.264</strong> and stops. From there it falls, and
            it never recovers. By dimension 20 the unit ball has volume 0.0258;
            by dimension 100 it is about <strong>10⁻⁴⁰</strong>. The unit ball in
            a hundred dimensions has more room in every direction than the ball in
            three, and less volume than a rounding error.
          </p>
          <p>
            Compare it to the cube it sits inside, [−1, 1]<sup>n</sup>, and the
            collapse gets worse. That cube has volume 2<sup>n</sup>, which grows
            forever. In three dimensions the ball fills 52% of it. In ten, 0.25%.
            In fifty, one part in 10<sup>28</sup>. The volume has not gone
            anywhere — it has moved into the <strong>corners</strong>, of which
            there are 2<sup>n</sup>, each one a long spike reaching out to
            distance √n while the ball only ever reaches 1.
          </p>
          <p>
            <strong>Try it:</strong> Start on the linear axis and drag the
            slider — both curves flatline into the floor by dimension 15 and the
            picture stops saying anything. Switch to the log axis and the real
            behaviour appears: two straight-ish lines heading down forever, the
            cyan one twice as steep. The peak at n = 5 is the only feature
            either curve ever has.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Sphere That Escapes Its Box
        </h2>
        <p className="text-foreground/80 mb-4">
          A sphere sits in every corner of a cube of side 4, and one more is inflated in the
          middle. Climb from 2 to 20 and watch the middle sphere touch the walls at n = 9,
          then poke straight through.
        </p>
        <SphereEscapesTheCube />
        <DeepDive title="The Sphere That Escapes Its Box" accentColor="violet">
          <p>
            Here is the construction that ends the argument. Take a cube of side 4
            and place a sphere of radius 1 in each corner. There are 2<sup>n</sup>{' '}
            of them, each tangent to its neighbours and to the walls — a perfectly
            ordinary arrangement that you can picture without effort in two
            dimensions and in three. Now drop one more sphere at the centre and
            inflate it until it touches all the others.
          </p>
          <p>
            A corner sphere is centred at (±1, ±1, …, ±1), which is at distance{' '}
            <strong>√n</strong> from the middle. Subtract its radius and the
            central sphere has radius <strong>√n − 1</strong>. In two dimensions
            that is 0.414, a speck between four circles. In three it is 0.732. And
            it keeps growing, because √n does, while the cube stays exactly four
            units wide forever. At <strong>n = 9</strong> the central sphere has
            radius exactly 2 — the half-width of the cube — and past that it
            reaches straight through the walls. The sphere wedged in the gap
            between the corner spheres is bigger than the box that holds all of
            them.
          </p>
          <p>
            <strong>Try it:</strong> Climb from 2 up to 20 and watch the moment
            of contact at n = 9, then keep going. Check the last statistic while
            you do: even in dimension 20, where the central sphere is sticking
            far outside the cube, its volume is a tiny fraction of the cube&rsquo;s.
            Reaching everywhere and filling nothing is what high-dimensional
            shapes do.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          What We Actually Know, Dimension by Dimension
        </h2>
        <p className="text-foreground/80 mb-4">
          Sweep the dial across all 48 dimensions. Green means solved, and there are only
          five green cells in the whole row.
        </p>
        <DimensionDial />
        <DeepDive title="What We Actually Know, Dimension by Dimension" accentColor="violet">
          <p>
            Given all that, it is worth being blunt about the state of knowledge.
            The densest sphere packing is known — <em>proven</em>, not
            conjectured — in exactly five dimensions: <strong>1, 2, 3, 8 and 24</strong>.
            For a handful of others there is a champion arrangement that has stood
            unbeaten for decades and is widely believed to be optimal, with no
            proof. Beyond that the record books thin out to constructions with
            nothing to recommend them except that nobody has done better.
          </p>
          <p>
            Kissing numbers tell the same story in miniature. Dimension 4 was
            settled in 2003. Dimension 5 is still known only to lie somewhere
            between 40 and 44 — a gap of four, in a question you can state to a
            child.
          </p>
          <p>
            <strong>Try it:</strong> Sweep the dial across all 48 dimensions and
            watch the colour strip. Green means solved and there are five green
            cells in the whole row. Compare dimension 8 with dimension 9: one is
            finished mathematics, the next along has a kissing number pinned only
            to somewhere between 306 and 363.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Everything Is the Same Distance Away
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Raise the dimension and watch the spread of distances between random points
          collapse into a narrow spike. In high dimensions every pair ends up about the same
          distance apart.
        </p>
        <NearestNeighborParadox />
        <DeepDive title="Everything Is the Same Distance Away" accentColor="violet">
          <p>
            The last failure of intuition is the one that hurts most. Scatter
            points at random in a high-dimensional cube and ask which are close
            together. The answer is that the question dissolves: the distance
            between two random points is an average over n independent
            coordinates, and averages concentrate. The typical distance grows like{' '}
            <strong>√(n/6)</strong> while the spread around it stays near a fixed
            0.24, so the histogram of pairwise distances slides to the right and
            narrows into a blade.
          </p>
          <p>
            This is why packing in high dimensions is so hard to reason about.
            There is no local structure to exploit — no cluster of close points to
            tighten, no obvious empty region to fill, because everything is
            equidistant from everything else. It is also why the central question
            is still open in a deeper sense than &ldquo;we have not found the
            answer yet.&rdquo; Nobody knows whether the densest packings in high
            dimensions are beautifully ordered lattices like E₈, or amorphous
            disordered arrangements with no symmetry at all. In a world where
            every distance is the same, order stops being obviously better.
          </p>
          <p>
            <strong>Try it:</strong> Press Raise the dimension and watch the
            broad hump of dimension 2 — kept as a dashed outline for
            comparison — collapse into a spike at 1/√6. Track{' '}
            <em>Range ÷ typical</em>: it sits above 200% in the plane and falls
            below 30% by dimension 200. The farthest pair of points, hundreds of
            times farther away than the closest when n = 2, ends up barely a
            third farther.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The unit ball&rsquo;s volume peaks in dimension 5, then collapses.</li>
          <li>In high dimensions a cube&rsquo;s volume sits in its corners.</li>
          <li>The sphere between the corner spheres outgrows the box at n = 9.</li>
          <li>Optimal packings are proven only in dimensions 1, 2, 3, 8 and 24.</li>
        </ul>
      </section>
    </SpherePackingPageLayout>
  );
}
