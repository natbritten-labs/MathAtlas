'use client';

import { PAdicNumbersPageLayout } from '@/components/PAdicNumbers/PAdicNumbersPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { EveryPointIsCenter } from '@/components/PAdicNumbers/UltrametricSpace/EveryPointIsCenter';
import { NestedBalls } from '@/components/PAdicNumbers/UltrametricSpace/NestedBalls';
import { PAdicCantorSet } from '@/components/PAdicNumbers/UltrametricSpace/PAdicCantorSet';

export default function UltrametricSpacePage() {
  return (
    <PAdicNumbersPageLayout slug="ultrametric-space">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Ultrametric Space
        </h2>
        <p className="text-foreground/80">
          Replace the triangle inequality with |x + y|<sub>p</sub> &le; max(|x|<sub>p</sub>,
          |y|<sub>p</sub>) and geometry turns strange: every point of a ball is its center, and
          balls never partly overlap.
        </p>
      </section>

      {/* Demo 1: Every Point Is the Center */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Every Point Is the Center
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a prime and a radius, then click any point inside the ball and watch the ball
          re-center on it. The set of members stays exactly the same.
        </p>
        <EveryPointIsCenter />
        <DeepDive title="Ultrametric Space" accentColor="amber">
          <p>
            The p-adic absolute value satisfies a condition far stronger than the usual triangle
            inequality. Instead of |x + y| &le; |x| + |y|, we have the{' '}
            <strong>ultrametric inequality</strong>:
          </p>
          <p className="font-mono text-center">
            |x + y|<sub>p</sub> &le; max(|x|<sub>p</sub>, |y|<sub>p</sub>)
          </p>
          <p>
            This single inequality reshapes all of geometry. In an ultrametric space, our Euclidean
            intuition fails spectacularly: triangles are always isosceles (with the unequal side being
            the shortest), every point inside a ball is its center, and two balls can never partially
            overlap. The resulting topology is totally disconnected, giving the p-adic integers a
            fractal, Cantor-set-like structure.
          </p>
          <p>
            These are not mere curiosities. The ultrametric structure is what makes p-adic analysis
            work so differently from real analysis, and understanding it is essential for everything
            that follows.
          </p>
        </DeepDive>
        <DeepDive title="Every Point Is the Center" accentColor="amber">
          <p>
            In ordinary geometry, a ball has a unique center. In the p-adic world, this is no longer
            true. The ball B(a, r) = {'{'} x : |x &minus; a|<sub>p</sub> &le; r {'}'} consists of all
            integers whose p-adic expansion agrees with a in the last k digits. Pick any other point b
            in that ball, and the ball centered at b with the same radius contains exactly the same
            set of points.
          </p>
          <p>
            <strong>Key insight:</strong> In an ultrametric space, every point of a ball is its
            center. If b &isin; B(a, r), then B(b, r) = B(a, r). This follows directly from the
            ultrametric inequality: if |a &minus; b|<sub>p</sub> &le; r and |b &minus; x|<sub>p</sub>{' '}
            &le; r, then |a &minus; x|<sub>p</sub> &le; max(|a &minus; b|<sub>p</sub>, |b &minus; x|
            <sub>p</sub>) &le; r.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Nested Balls */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Nested Balls
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the Euclidean circles on the left into a partial overlap, then try the same with
          the p-adic balls on the right. They snap to nested or disjoint.
        </p>
        <NestedBalls />
        <DeepDive title="Nested Balls" accentColor="amber">
          <p>
            In Euclidean space, two circles can intersect in a crescent-shaped region -- they partially
            overlap. In an ultrametric space, this is impossible. Two p-adic balls are either
            completely disjoint (sharing no points) or one is entirely contained inside the other.
            There is no in-between.
          </p>
          <p>
            <strong>Key insight:</strong> If two p-adic balls share even a single point, then one
            ball is a subset of the other. This means the set of all balls forms a tree (partially
            ordered by inclusion), with no &quot;crossing branches.&quot; Compare this with the
            Euclidean case on the left, where partial overlaps create complicated intersection
            patterns.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: p-adic Cantor Set */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          p-adic Cantor Set
        </h2>
        <p className="text-foreground/80 mb-4">
          Click an interval or zoom in to fix one p-adic digit at a time. Each interval splits
          into p pieces, and the same pattern repeats at every scale.
        </p>
        <PAdicCantorSet />
        <DeepDive title="p-adic Cantor Set" accentColor="amber">
          <p>
            The p-adic integers Z<sub>p</sub> can be visualized as a fractal. Start with the
            interval [0, 1] and subdivide it into p equal parts, one for each possible first digit.
            Then subdivide each part into p more pieces for the second digit, and so on. The
            resulting limit set is a Cantor-like fractal that is homeomorphic to Z<sub>p</sub>. For
            p = 2, this looks like a Cantor set (but keeping both halves); for p = 3, you keep all
            three thirds (unlike the classical Cantor set, which removes the middle third).
          </p>
          <p>
            <strong>Key insight:</strong> The fractal structure of Z<sub>p</sub> reflects its total
            disconnectedness. Every open set is also closed, and the space &quot;falls apart&quot;
            into clopen (simultaneously closed and open) subsets at every scale. Each zoom level
            corresponds to fixing one more p-adic digit, and the self-similarity captures the
            recursive nature of the p-adic expansion.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Ultrametric inequality</strong> -- |x + y|<sub>p</sub> &le;
            max(|x|<sub>p</sub>, |y|<sub>p</sub>)
          </li>
          <li>
            <strong>Every point is a center</strong> -- any point of a p-adic ball can serve as
            its center
          </li>
          <li>
            <strong>No partial overlaps</strong> -- two p-adic balls are either nested or
            disjoint
          </li>
          <li>
            <strong>Fractal topology</strong> -- the p-adic integers look like a Cantor set at
            every scale
          </li>
        </ul>
      </section>
    </PAdicNumbersPageLayout>
  );
}
