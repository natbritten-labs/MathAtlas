'use client';

import { SymmetryPageLayout } from '@/components/Symmetry/SymmetryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { CutAndProjectDemo } from '@/components/Symmetry/Quasicrystals/CutAndProjectDemo';
import { ForbiddenSymmetryDemo } from '@/components/Symmetry/Quasicrystals/ForbiddenSymmetryDemo';
import { AmmannBeenkerDemo } from '@/components/Symmetry/Quasicrystals/AmmannBeenkerDemo';

export default function QuasicrystalsPage() {
  return (
    <SymmetryPageLayout slug="quasicrystals">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Quasicrystals & Aperiodic Order
        </h2>
        <p className="text-foreground/80">
          For centuries, ordered matter was thought to repeat. In 1982 a crystal with a forbidden
          10-fold symmetry proved otherwise: order without repetition.
        </p>
      </section>

      {/* Demo 1 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Cut & Project Method
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a slope and adjust the strip width. With a rational slope the projected points
          repeat; with the golden slope they form a sequence of long and short gaps that never
          repeats.
        </p>
        <CutAndProjectDemo />
        <DeepDive title="Quasicrystals & Aperiodic Order" accentColor="cyan">
          <p>
            For centuries, crystallographers believed that ordered matter must be periodic -- atoms
            arranged in a repeating lattice. In 1982, Dan Shechtman shattered this dogma by discovering
            an aluminum-manganese alloy with sharp diffraction peaks and <strong>10-fold
            symmetry</strong> -- impossible for any periodic crystal. He was awarded the 2011 Nobel
            Prize in Chemistry for this discovery of <strong>quasicrystals</strong>.
          </p>
          <p>
            Quasicrystals have long-range order without periodicity. Their mathematical foundation is
            the <strong>cut-and-project method</strong>: a quasicrystal is a &quot;slice&quot; of a
            higher-dimensional periodic lattice, projected at an irrational angle. This explains both
            the sharp diffraction peaks (from the parent lattice&apos;s periodicity) and the forbidden
            rotational symmetries (from the irrational projection angle).
          </p>
        </DeepDive>
        <DeepDive title="The Cut & Project Method" accentColor="cyan">
          <p>
            The simplest quasicrystal is one-dimensional: a Fibonacci sequence of long (L) and short (S)
            intervals. It arises from a 2D square lattice by selecting points inside a diagonal strip
            and projecting them onto the strip&apos;s direction. When the strip&apos;s slope is irrational
            (here, 1/&phi;), the projected points form an aperiodic sequence. When rational, the result
            is periodic.
          </p>
          <p>
            <strong>Key insight:</strong> The L and S intervals follow the Fibonacci substitution rule:
            L &rarr; LS, S &rarr; L. The ratio of L&apos;s to S&apos;s converges to the golden ratio
            &phi;. This connects 1D quasicrystals directly to the Fibonacci sequence and explains why
            &phi; appears so prominently in Penrose tilings.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Forbidden Symmetries
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between triangles, squares, pentagons, and hexagons. The other three fit together
          perfectly; watch the gaps open with pentagons.
        </p>
        <ForbiddenSymmetryDemo />
        <DeepDive title="Forbidden Symmetries" accentColor="cyan">
          <p>
            Why can&apos;t periodic crystals have 5-fold symmetry? Try tiling with regular pentagons
            and watch the gaps appear. The crystallographic restriction theorem proves that only 2-, 3-,
            4-, and 6-fold rotational symmetries are compatible with translational periodicity in 2D.
            Quasicrystals bypass this restriction by abandoning periodicity while retaining long-range order.
          </p>
          <p>
            <strong>Key insight:</strong> The proof is elegant. A rotation by angle &theta; maps one
            lattice point to another. The new point minus the old must also be a lattice point.
            This forces 2cos(&theta;) to be an integer, which limits &theta; to 0°, 60°, 90°, 120°,
            or 180°. Pentagons (&theta; = 72°) fail because 2cos(72°) = (&radic;5 - 1)/2 is irrational.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Ammann-Beenker Tiling
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Inflate to grow this 8-fold tiling of squares and 45° rhombi, and Reset to start
          over. Look for 8-fold symmetry with no repeating pattern.
        </p>
        <AmmannBeenkerDemo />
        <DeepDive title="Ammann-Beenker Tiling" accentColor="cyan">
          <p>
            While Penrose tilings have 5-fold/10-fold symmetry, the <strong>Ammann-Beenker tiling</strong>
            {' '}achieves 8-fold symmetry using squares and 45° rhombi. It arises from projecting a 4D
            hypercubic lattice onto 2D, and its diffraction pattern shows sharp peaks with 8-fold
            rotational symmetry -- another &quot;forbidden&quot; symmetry realized by aperiodic order.
          </p>
          <p>
            <strong>Key insight:</strong> The Ammann-Beenker tiling comes from a 4D lattice (Z⁴),
            while the standard Penrose construction projects from 5D (Z⁵). In general, the minimum
            lattice dimension for an n-fold quasicrystal is &phi;(n), where &phi; is Euler&apos;s
            totient function — that is 4 for 8-fold, 10-fold, and 12-fold symmetry alike, so
            Penrose&apos;s Z⁵ uses one dimension more than the minimum. 12-fold quasicrystals
            (recently found in nature) come from 4D as well.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-cyan-50 to-teal-50 dark:from-cyan-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Quasicrystals</strong> -- long-range order without repetition (Shechtman, 1982)
          </li>
          <li>
            <strong>Cut and project</strong> -- irrational slices of higher-dimensional periodic lattices
          </li>
          <li>
            <strong>Crystallographic restriction</strong> -- periodic crystals allow only 2-, 3-, 4-, or 6-fold rotation
          </li>
          <li>
            <strong>Multiple aperiodic tilings</strong> -- Penrose (5-fold) and Ammann-Beenker (8-fold) among them
          </li>
        </ul>
      </section>
    </SymmetryPageLayout>
  );
}
