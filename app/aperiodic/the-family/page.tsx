'use client';

import Link from 'next/link';
import { AperiodicPageLayout } from '@/components/Aperiodic/AperiodicPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { FamilySlider } from '@/components/Aperiodic/TheFamily/FamilySlider';
import { EdgeClassClosure } from '@/components/Aperiodic/TheFamily/EdgeClassClosure';
import { AreaSurface } from '@/components/Aperiodic/TheFamily/AreaSurface';
import { ConstantAngles } from '@/components/Aperiodic/TheFamily/ConstantAngles';

export default function TheFamilyPage() {
  return (
    <AperiodicPageLayout slug="the-family">
      <section className="mb-12">
        <p className="text-lg text-foreground/80">
          The hat is not a lone lucky shape. It sits on a continuous path of
          thirteen-sided tiles, and almost every one of them is an einstein too.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Two Numbers, One Shape
        </h2>
        <p className="text-foreground/80 mb-4">
          Jump between the hat, the turtle and Tile(1, 1) with the buttons, then
          drag the a and b sliders somewhere in between. The faint outlines show the named
          members.
        </p>
        <FamilySlider />
        <DeepDive title="The Hat Is Not a Special Shape" accentColor="amber">
          <p>
            It is tempting to read the hat as a lucky find — one precise polygon out
            of the uncountably many, sitting alone. It is not. The hat is one point
            on a continuous path of thirteen-sided polygons that all have the same
            angles and differ only in the lengths of two classes of edge, and the
            2023 paper proves that <em>almost every</em> point on that path is an
            aperiodic monotile.
          </p>
          <p>
            Write the two lengths as a and b, and the family is Tile(a, b). The hat
            is Tile(1, &radic;3). The turtle is Tile(&radic;3, 1). Almost
            everything between them works — the exceptions are the two ends and
            the midpoint Tile(1, 1), where the two lengths are equal.
          </p>
        </DeepDive>
        <DeepDive title="Two Numbers, One Shape" accentColor="amber">
          <p>
            The sliders below move a and b. Nothing else changes: thirteen vertices,
            the same thirteen angles, and a simple polygon at every setting. The two
            area readouts are computed by different routes — a closed formula, and
            a shoelace sum over the polygon&rsquo;s actual coordinates — and can be
            watched agreeing.
          </p>
          <p>
            Jump between the three named members with the
            buttons, then drag somewhere in between and notice that the result
            looks entirely reasonable — no worse a shape than the hat, and by the
            paper&rsquo;s theorem just as aperiodic. The faint outlines behind the
            tile are the three named members, so you can see how far you have
            moved.
          </p>
        </DeepDive>
        <DeepDive title="The Exceptions, and the Point" accentColor="amber">
          <p>
            Three points on the path do not work. At the ends, one of the two
            lengths reaches zero and the shape stops being a thirteen-gon: Tile(0, 1)
            is a chevron and Tile(1, 0) is a comet, and both tile the plane
            periodically. And at the midpoint sits Tile(1, 1), the spectre&rsquo;s
            skeleton, where the extra symmetry of equal lengths lets reflected
            copies combine into periodic tilings. Every other point strictly between
            the ends is an aperiodic monotile, the hat and the turtle among
            uncountably many others.
          </p>
          <p>
            Which reframes the sixty-year search. The answer was not a needle in a
            haystack. It was a continuum, and the difficulty was never that einsteins
            are rare — it was that nobody knew where to look, and the shape, once
            found, took eight kites and a pair of scissors. Then it took four
            mathematicians and a hundred pages to prove that what David Smith had
            noticed was true.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Why the Family Exists
        </h2>
        <p className="text-foreground/80 mb-4">
          Look at each class of edges separately, then both, then drag the
          scale. Each chain stays a closed loop, so the tile never flies open.
        </p>
        <EdgeClassClosure />
        <DeepDive title="Why the Family Exists" accentColor="amber">
          <p>
            There is no reason to expect this to work. A closed polygon needs its
            edge vectors to sum to zero. Multiply six of its edges by 1.4 and leave
            the other seven alone, and the shape should fly open.
          </p>
          <p>
            It does not, because each class of edge{' '}
            <strong>closes on its own</strong>. Take the six b-edges, lay them nose
            to tail, and they come back to the origin. Take the a-edges, counting the
            double-length one twice, and so do they. Two loops, each shut. Scaling
            either loop leaves it shut, so the tile stays shut too.
          </p>
          <p>
            Look at each class separately, then both, then
            drag the scale. Each chain is a closed loop that grows and shrinks
            without ever coming apart. The closure gap is around 2 × 10⁻¹⁶ — which
            is zero, as exactly as double-precision arithmetic can say it.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Whole Parameter Plane
        </h2>
        <p className="text-foreground/80 mb-4">
          Hover across the map and watch the area change smoothly. The three
          circles are the shapes with names.
        </p>
        <AreaSurface />
        <DeepDive title="The Whole Parameter Plane" accentColor="amber">
          <p>
            Because every vertex is linear in a and b, the area is a quadratic form:{' '}
            <strong>2&radic;3·a² + 3ab + &radic;3·b²</strong>. All three
            coefficients are positive, so the area is positive everywhere in the
            quadrant and no member ever degenerates. The tile grows and shrinks
            smoothly across the whole plane.
          </p>
          <p>
            Hover across the map and watch the area move
            continuously. The three circles are the shapes with names; the other
            several hundred cells are perfectly good tiles that nobody has needed
            to name. The closed form and the measured area disagree nowhere on the
            grid by more than floating-point noise.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          What Stays Fixed
        </h2>
        <p className="text-foreground/80 mb-4">
          Read the drift column: walking across the family moves no angle by
          more than a rounding error.
        </p>
        <ConstantAngles />
        <DeepDive title="What Stays Fixed" accentColor="amber">
          <p>
            A family needs something to hold it together, and here it is the angles.
            They never move. Every member has the same thirteen interior angles,
            every one a multiple of 30&deg;, four of them reflex. Only the distances
            between the corners change.
          </p>
          <p>
            Read the drift column. Walking from a tile
            with edges seven times as long as another&rsquo;s moves not a single
            angle by more than a rounding error. Angles are what determine how
            tiles can meet, which is why the whole family behaves alike and why
            proving the result for one point nearly proves it for all of them.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The hat is Tile(1, &radic;3), one point on a continuous family.</li>
          <li>Each class of edges closes on its own, so either can be scaled.</li>
          <li>The thirteen angles never change across the family.</li>
          <li>Every member except Tile(1, 1) and the two ends is an einstein.</li>
        </ul>
      </section>

      <section className="mt-8 text-sm text-muted-foreground">
        <p>
          See also:{' '}
          <Link href="/symmetry" className="text-cyan-600 dark:text-cyan-400 hover:underline">
            Symmetry
          </Link>{' '}
          for the wallpaper groups a periodic tiling has to belong to, and{' '}
          <Link href="/fractals" className="text-teal-600 dark:text-teal-400 hover:underline">
            Fractals
          </Link>{' '}
          for other objects built by substitution.
        </p>
      </section>
    </AperiodicPageLayout>
  );
}
