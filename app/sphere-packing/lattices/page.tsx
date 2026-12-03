'use client';

import dynamic from 'next/dynamic';
import { SpherePackingPageLayout } from '@/components/SpherePacking/SpherePackingPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { LatticeBuilder } from '@/components/SpherePacking/Lattices/LatticeBuilder';
import { VoronoiCells } from '@/components/SpherePacking/Lattices/VoronoiCells';
import { DualityAndDeterminant } from '@/components/SpherePacking/Lattices/DualityAndDeterminant';

const LatticeGallery3D = dynamic(
  () =>
    import('@/components/SpherePacking/Lattices/LatticeGallery3D').then(
      (m) => m.LatticeGallery3D
    ),
  { ssr: false }
);

export default function LatticesPage() {
  return (
    <SpherePackingPageLayout slug="lattices">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          A Packing You Can Write Down
        </h2>
        <p className="text-foreground/80">
          A lattice is a packing you can write down: pick a few vectors and take every
          whole-number combination of them. The densest packing known in almost every
          dimension is a lattice.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Two Vectors, One Infinite Packing
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag either arrowhead and watch the four readouts move together. Press
          <strong>Shear basis</strong> and nothing changes but the arrows, then press
          <strong>Optimise</strong> to climb to the hexagonal 90.69%.
        </p>
        <LatticeBuilder />
        <DeepDive title="Two Vectors, One Infinite Packing" accentColor="violet">
          <p>
            A general packing is an infinite list of sphere centres with nothing tying
            them together, and there is no obvious way to say anything about all of them
            at once. A <strong>lattice</strong> is the disciplined case: pick two vectors
            in the plane — or n vectors in n dimensions — and take every whole-number
            combination of them. The result is a set of points that looks identical from
            every one of its members, closed under addition and subtraction, and specified
            completely by the handful of numbers in the <strong>basis</strong>.
          </p>
          <p>
            That discipline buys an enormous simplification. The density of an infinite
            lattice packing is not a limit that has to be coaxed out of ever-larger
            windows; it is a ratio of two quantities you can compute from the basis in a
            line of arithmetic. And the restriction costs surprisingly little: the densest
            packing known in almost every dimension is a lattice, including the two
            arrangements that were finally proven optimal in 2016. The exceptions are
            scattered and stubborn — in dimensions 10, 11 and 13 the record holders are
            not lattices — but a lattice is where any search starts.
          </p>
          <p>
            Everything a planar lattice packing does is decided by two numbers. The{' '}
            <strong>determinant</strong> is the area of the parallelogram spanned by the
            basis, and because every fundamental cell contains exactly one lattice point,
            it is the area each sphere gets to itself. The{' '}
            <strong>minimum distance</strong> is the length of the shortest nonzero
            lattice vector, and half of it is the largest radius the spheres can take
            without overlapping. Divide one by the other and the density falls out:
            π(d/2)² ÷ det. A third readout, the <strong>kissing number</strong>, counts
            how many neighbours sit at exactly that minimum distance — 2 for a generic
            lattice, 4 for the square, and 6 only for the hexagonal one.
          </p>
          <p>
            <strong>Try it:</strong> Drag either arrowhead and watch all four readouts
            move together. Then press <strong>Shear basis</strong>: v₁ becomes v₁ + v₂,
            the arrows swing to a completely different pair, the dashed cell stretches
            into a long thin sliver — and the determinant, the minimum distance, the
            density and the kissing number do not change by so much as a digit. The
            basis is a name, not the object. Finish with <strong>Optimise</strong> from
            the bad skew and watch a 35% packing climb to 90.69%.
          </p>
          <p>
            That invariance is worth pausing on, because it is the reason the subject is
            tractable at all. Two bases describe the same lattice exactly when one is
            converted into the other by an integer matrix with determinant ±1 — and there
            are infinitely many such matrices, so every lattice has infinitely many names.
            Shearing produces longer and longer vectors that keep generating the identical
            set of points. The repair is <strong>lattice reduction</strong>: in the plane,
            Lagrange&rsquo;s algorithm repeatedly subtracts the shorter vector from the
            longer one and provably terminates at the shortest basis there is, which is
            what the Reduce button runs. Above dimension four the same problem gets hard
            enough that modern cryptography is built on the assumption that nobody can
            solve it.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Every Point Gets Its Own Territory
        </h2>
        <p className="text-foreground/80 mb-4">
          Morph from square to hexagonal and watch each point&rsquo;s cell grow two extra
          walls while the amber waste shrinks. Then drag a basis vector by hand.
        </p>
        <VoronoiCells />
        <DeepDive title="Every Point Gets Its Own Territory" accentColor="violet">
          <p>
            Give each lattice point the region of the plane closer to it than to any
            other. For a lattice these <strong>Voronoi cells</strong> are exact and easy:
            a point is closer to the origin than to a neighbour v precisely when it lies
            on the near side of the perpendicular bisector, so the cell is the
            intersection of the half-planes x·v ≤ |v|²/2, one for every neighbour close
            enough to bite. The cells are all congruent translates of one another, they
            tile the plane with no gaps and no overlaps, and each has area equal to the
            determinant. The inscribed circle is the sphere of the packing, touching exactly the
            walls that come from the nearest neighbours — which is why the radius is
            half the minimum distance.
          </p>
          <p>
            <strong>Try it:</strong> Morph from square to hexagonal and watch the cells
            grow two extra walls as the corners of the square get sliced off. The amber
            region is the waste — cell area the circle cannot reach — and it falls from
            21.46% to 9.31%. Then drag a basis vector by hand: the walls appear and
            vanish as neighbours move in and out of range, and the count of walls the
            inscribed circle touches is always the kissing number.
          </p>
          <p>
            This turns a global question into a local one. Density is circle area over
            cell area, so making a packing dense means making the typical cell{' '}
            <em>small</em> — and the cell can never shrink below the smallest
            plane-tiling shape that still contains the circle. Among all polygons that
            tile the plane, the regular hexagon is the one closest to a circle, with area
            2√3 r² against the square&rsquo;s 4r². Its corners reach 2/√3 ≈ 1.155 times
            the radius, while a square&rsquo;s corners reach √2 ≈ 1.414 times — and every
            bit of that overreach is wasted.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Named Lattices of Three-Space
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the four cells; the spheres stay the same size while the cage around
          them changes. Then pick FCC or HCP and switch to <strong>Stacking layers</strong>.
        </p>
        <LatticeGallery3D />
        <DeepDive title="The Named Lattices of Three-Space" accentColor="violet">
          <p>
            Three dimensions has a short list of arrangements that matter, and every solid
            element on the periodic table picks one of them. Spheres on the integer grid
            give <strong>simple cubic</strong>, touching six neighbours and filling only
            π/6 ≈ 52.36% of space. Drop an extra sphere in the middle of each cube and you
            get <strong>body-centred cubic</strong>, eight contacts and π√3/8 ≈ 68.02%.
            Put the extra spheres on the faces instead and you reach{' '}
            <strong>face-centred cubic</strong>: twelve contacts, π/√18 ≈ 74.05%, and the
            arrangement Kepler singled out in 1611.
          </p>
          <p>
            <strong>Try it:</strong> Step through the four cells — the spheres never
            change size, so you are watching the cage around them grow. Then select FCC
            or HCP and switch to <strong>Stacking layers</strong>. Both are made of the
            same close-packed sheets; the third sheet either sits over the untouched
            hollows (A B C) or drops straight back above the first (A B A), and the two
            densities are identical.
          </p>
          <p>
            Hexagonal close-packed is the one entry on the list that is{' '}
            <em>not</em> a lattice — its points are not closed under subtraction, and it
            takes two interleaved copies of a lattice to describe it. That is not a
            technicality: it is the reason Kepler&rsquo;s conjecture stayed open for
            centuries. <strong>Gauss settled the lattice case in 1831</strong>, proving
            that no lattice in three dimensions beats face-centred cubic. Ruling out the
            packings with no repeating structure at all took until{' '}
            <strong>Hales in 1998</strong>, with a proof so large it was not formally
            verified until 2014. And because each close-packed layer can independently go
            into either set of hollows, there are uncountably many distinct packings all
            tied at π/√18 — the densest packing of space is a whole continuum of them.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          What the Determinant Is Actually Counting
        </h2>
        <p className="text-foreground/80 mb-4">
          Grow the window and watch the point count settle onto area divided by determinant.
          Then sweep the scale slider: the determinant swings, but the density sits still.
        </p>
        <DualityAndDeterminant />
        <DeepDive title="What the Determinant Is Actually Counting" accentColor="violet">
          <p>
            The determinant is doing one job: it is the <strong>volume per lattice
            point</strong>. Lay a window of side L over the lattice and count the points
            inside. Multiply by the determinant and you get an estimate of the
            window&rsquo;s area — bad at first, because a small window is all boundary,
            and steadily better as the edge&rsquo;s share of the picture fades like 1/L.
            In the limit the count is exactly area ÷ determinant, which is the statement
            that each point is responsible for one cell&rsquo;s worth of space and no
            more.
          </p>
          <p>
            <strong>Try it:</strong> Grow the window and watch the ratio thrash below a
            few cells and then flatten onto 1. Switch lattices and it converges to the
            same place from a different determinant. Then sweep the scale slider: the
            determinant swings by a factor of 16 and the minimum distance by a factor of
            4, while the density sits perfectly still.
          </p>
          <p>
            Scale invariance is the last piece of bookkeeping, and it is what makes the
            problem finite. Stretching a lattice by a factor s multiplies every distance
            by s, so the sphere volume grows by sⁿ — and the determinant grows by sⁿ too,
            because it is an n-dimensional volume. The two cancel exactly and the density
            is untouched. A lattice packing therefore has no size, only a{' '}
            <strong>shape</strong>, and the search for the densest packing in a given
            dimension is a search over shapes: a compact space of possibilities, not an
            unbounded one.
          </p>
        </DeepDive>
        <p className="text-sm text-muted-foreground mt-4">
          See also: The Packing Problem, where the same hexagonal cell settles the
          two-dimensional question; and E₈ and the Leech Lattice, where the basis has 8
          and 24 vectors, the kissing numbers jump to 240 and 196,560, and these same
          three readouts still say everything.
        </p>
      </section>

      <section className="bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A lattice is every whole-number combination of a basis.</li>
          <li>Density is a sphere of radius d/2 divided by the determinant.</li>
          <li>Many bases name the same lattice, with identical readouts.</li>
          <li>Scaling never changes density: a lattice has a shape, not a size.</li>
        </ul>
      </section>
    </SpherePackingPageLayout>
  );
}
