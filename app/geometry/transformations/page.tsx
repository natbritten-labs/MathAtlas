import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { GeometryPageLayout } from '@/components/Geometry/GeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { MirrorsMakeEverything } from '@/components/Geometry/Transformations/MirrorsMakeEverything';
import { SymmetriesOfAShape } from '@/components/Geometry/Transformations/SymmetriesOfAShape';
import { EnlargeFromAPoint } from '@/components/Geometry/Transformations/EnlargeFromAPoint';

export const metadata: Metadata = {
  title: 'Transformations and Symmetry | Geometry and Trigonometry | MathAtlas',
  description:
    'Slide, turn and flip. Drag mirrors and watch two reflections make a rotation or a translation and three make a glide, find every symmetry of a shape and its group table, and enlarge figures from a point.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function TransformationsPage() {
  return (
    <GeometryPageLayout slug="transformations">
      <PageHeader title="Transformations and Symmetry" theme="blue">
        <p>
          Slide a shape, turn it, or flip it over, and its lengths and angles stay the same. These rigid motions are
          what “the same shape” means. Remarkably, every one of them can be made from mirror reflections, and the
          motions that leave a shape looking unchanged are its symmetries.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Mirrors Make Everything"
          theme="blue"
          description={
            <p>
              Drag the mirrors and watch the F bounce from one to the next. Two crossing mirrors turn it, two parallel
              ones slide it, and three that miss a common point make a glide; or build a motion and see its mirrors.
            </p>
          }
        />
        <MirrorsMakeEverything />
        <DeepDive title="Every motion is at most three reflections" accentColor="blue">
          <p>
            An isometry is a map of the plane that keeps every distance the same. It is pinned down by where it sends
            any three points not in a line: a fourth point is fixed by its distances from those three. That gives a
            recipe with mirrors. To send triangle ABC to a congruent triangle A′B′C′, reflect in the perpendicular
            bisector of AA′, which puts A in place; then reflect in a line through A′ that brings B onto B′; then, if
            C has landed on the wrong side of A′B′, reflect in A′B′ itself. At most three reflections, and every
            isometry of the plane is made that way.
          </p>
          <p>
            Two reflections make a rotation or a translation. Reflecting in a line at angle α and then in one at angle
            β through the same point turns the plane by 2(β − α) about that point. Measure directions from that point:
            the first flip sends direction γ to 2α − γ, and the second sends that to 2β − (2α − γ) = γ + 2(β − α), so
            every direction turns by the same amount, twice the angle between the mirrors. Parallel mirrors a distance d apart slide
            the plane 2d at right angles to them. Three reflections reverse orientation, and they make either a
            single reflection (when the three mirrors meet in a point or are all parallel) or a glide reflection: a
            flip in a line followed by a slide along it, the motion that takes one footprint to the next.
          </p>
          <p className={FORMULA}>
            translation · rotation · reflection · glide reflection
          </p>
          <p>
            These four, with the identity, are the only isometries of the plane, and two facts tell them apart. A
            translation or rotation keeps clockwise clockwise (two flips, or none); a reflection or glide flips it (one
            or three). A rotation has exactly one fixed point, a reflection a whole line of them, and a translation or
            glide none at all. In 1872 Felix Klein proposed, in what became known as his Erlangen programme, that a
            geometry is the study of whatever a group of transformations leaves unchanged. Euclidean geometry is what
            the isometries keep: lengths, angles, areas. Similarity geometry, with enlargements allowed as well, keeps
            only angles and ratios of lengths. See also:{' '}
            <Link href="/geometry/congruence-and-similarity" className={LINK}>
              Congruence and Similarity
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Symmetries of a Shape"
          theme="blue"
          description={
            <p>
              Pick a shape and press its symmetries to watch it turn or flip back onto itself. Then press an entry in
              the table to do two in a row, and see which single symmetry does the same.
            </p>
          }
        />
        <SymmetriesOfAShape />
        <DeepDive title="Symmetry groups" accentColor="blue">
          <p>
            A symmetry of a shape is an isometry that maps the shape onto itself. The symmetries of any shape form a
            group: doing one and then another is again a symmetry, doing nothing (the identity) is one of them, and
            every symmetry can be undone by another. The table in the demo is the group’s composition table, often
            called its Cayley table. Each row and each column holds every symmetry exactly once, which is why it looks
            like a Latin square. Composition need not commute: in the triangle, flipping in one mirror and then another
            turns the triangle one way, and doing them in the other order turns it the other way.
          </p>
          <p>
            A regular n-gon has n turns, counting the identity, and n mirrors, 2n symmetries in all: the dihedral group
            D<sub>n</sub>. A shape with turns but no mirrors, like the pinwheel or the Z, has the cyclic group
            C<sub>n</sub>. For a finite figure there is nothing else: every symmetry fixes the centre, and the turns
            among them must all be multiples of a smallest one, so the turns form C<sub>n</sub>; if there is any
            mirror at all, there are exactly n of them, at equal angles, giving D<sub>n</sub>. This is often called
            Leonardo’s theorem, after Leonardo da Vinci’s notes on adding chapels and niches to a central building
            without spoiling its symmetry.
          </p>
          <p>
            Patterns that repeat for ever can have translations among their symmetries, and then there are more
            possibilities: seven kinds of pattern along a strip and seventeen across the plane. See also:{' '}
            <Link href="/symmetry/frieze-patterns" className={LINK}>
              Frieze Patterns
            </Link>
            ,{' '}
            <Link href="/symmetry/wallpaper-groups" className={LINK}>
              Wallpaper Groups
            </Link>{' '}
            and{' '}
            <Link href="/group-theory" className={LINK}>
              Group Theory
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Enlarge from a Point"
          theme="blue"
          description={
            <p>
              Drag the centre and slide the scale factor through 1, 0 and below: compare the length and area ratios.
              Then repeat a turn and a scaling to make a spiral, and find the centre that relates two similar triangles.
            </p>
          }
        />
        <EnlargeFromAPoint />
        <DeepDive title="Enlargements and spiral similarities" accentColor="blue">
          <p>
            An enlargement (or dilation) with centre O and scale factor k sends each point P to the point P′ on the
            line OP with OP′ = k × OP, on the other side of O when k is negative. It keeps every angle and multiplies
            every length by |k|, so it multiplies every area by k²: cut a figure into tiny squares, and each becomes a
            square |k| times as wide. With k = −1 it is a half-turn about O; with k = 0 it is not a transformation at
            all, since it crushes the plane to a point and cannot be undone. A similarity is an isometry followed by an
            enlargement, and two figures are similar exactly when a similarity carries one onto the other.
          </p>
          <p>
            Two figures with matching sides parallel are related by a single enlargement, and its centre is where the
            lines through matching points meet. If A′ = O + k(A − O), then solving for O gives
          </p>
          <p className={FORMULA}>O = (A′ − kA) ÷ (1 − k)</p>
          <p>
            which fails only when k = 1: then the figures are the same size, the lines are parallel, and the motion is a
            translation.
          </p>
          <p>
            A turn by θ and an enlargement by k about the same centre make a spiral similarity, and the two can be done
            in either order. Repeat it and the n-th image has turned nθ and been scaled by k<sup>n</sup>; the images’
            corners lie on a logarithmic spiral, the curve whose distance from the centre is multiplied by the same
            factor every time it turns through the same angle. Jacob Bernoulli called it the <em>spira mirabilis</em>,
            the marvellous spiral, and asked for it on his tombstone with the words <em>Eadem mutata resurgo</em>
            (“changed, I rise again the same”): a fitting motto, since a logarithmic spiral enlarged about its centre
            is the same spiral, turned. Shells such as the nautilus grow in roughly this way. See also:{' '}
            <Link href="/linear-algebra/transformations" className={LINK}>
              Linear Algebra: Transformations
            </Link>{' '}
            for these maps written as matrices.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="list-disc space-y-2 pl-5">
          <li>Every rigid motion of the plane is a translation, rotation, reflection or glide reflection.</li>
          <li>Two mirrors make a rotation by twice their angle, or a slide by twice their gap; three can make a glide.</li>
          <li>A regular n-gon has 2n symmetries, the dihedral group D<sub>n</sub>; turns alone give C<sub>n</sub>.</li>
          <li>Enlarging by k multiplies lengths by |k| and areas by k², and keeps every angle.</li>
        </ul>
      </SummaryCard>
    </GeometryPageLayout>
  );
}
