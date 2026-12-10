import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KnotTheoryPageLayout } from '@/components/KnotTheory/KnotTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { ThreeKinds } from '@/components/KnotTheory/HyperbolicKnots/ThreeKinds';
import { FigureEightVolume } from '@/components/KnotTheory/HyperbolicKnots/FigureEightVolume';
import { VolumeAtlas } from '@/components/KnotTheory/HyperbolicKnots/VolumeAtlas';
import { Knot } from '@/components/KnotTheory/shared/Knot';

export const metadata: Metadata = {
  title: 'Hyperbolic Knots | Knot Theory | MathAtlas',
  description:
    'Build torus knots, cables and Whitehead doubles in 3D and check their Alexander polynomials live, find the volume of the figure-eight knot’s complement by choosing the angles of two ideal tetrahedra, and map the volumes of every knot in the table.',
};

const LINK = 'text-module hover:underline';

export default function HyperbolicKnotsPage() {
  return (
    <KnotTheoryPageLayout slug="hyperbolic-knots">
      <PageHeader title="Hyperbolic Knots" theme="cyan">
        <p>
          A knot can be studied through the space around it, its <strong>complement</strong>. In the late 1970s William Thurston showed that every knot is one of
          three kinds. A <strong>torus knot</strong> lies on the surface of an unknotted doughnut. A <strong>satellite</strong> lies inside a thickened copy of
          another knot. Every other knot is <strong>hyperbolic</strong>: its complement carries a geometry of constant negative curvature, like the inside of a
          saddle repeated in every direction, and that geometry is unique, so its volume is an invariant of the knot. Most knots are hyperbolic.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Three Kinds of Knot"
          theme="cyan"
          description={
            <p>
              Wind a torus knot round its torus, build a satellite inside the tube round a trefoil or figure-eight, or pick a knot from the table. Turn the view: the
              Alexander polynomial read from what the camera sees always matches the formula for that kind of knot.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <ThreeKinds />
        </ClientOnly>
        <DeepDive title="Thurston’s trichotomy" accentColor="cyan">
          <p>
            The dividing line is tori. A torus knot lives on a torus, and its complement is built from circles (it is Seifert fibred). A satellite knot has a torus
            in its complement that cannot be squeezed down to a circle or pushed off to the knot or to infinity: the boundary of the tube round its companion. For
            any knot that is neither, Thurston’s hyperbolisation theorem gives the complement a complete hyperbolic metric of finite volume, and Mostow and Prasad’s
            rigidity theorem says this metric is unique. Every geometric quantity of it, volume first of all, is then an invariant of the knot.
          </p>
          <p>
            Satellites have a formula for their Alexander polynomial, due to Seifert: if the knot winds w times along a companion C, inside the tube, following a
            pattern P, then Δ(t) = Δ<sub>C</sub>(t<sup>w</sup>)·Δ<sub>P</sub>(t). A cable winds twice, so the trefoil’s polynomial appears with t² in place of t.
            A Whitehead double winds along and back, w = 0, so its Alexander polynomial is 1, however knotted its companion. Torus knots have their own formula,
            Δ(t) = (t<sup>pq</sup> − 1)(t − 1) / ((t<sup>p</sup> − 1)(t<sup>q</sup> − 1)). See{' '}
            <Link href="/knot-theory/torus-knots-and-braids" className={LINK}>
              Torus Knots and Braids
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Two Tetrahedra Make the Figure-Eight"
          theme="cyan"
          description={
            <p>
              The complement of the figure-eight knot can be glued from two tetrahedra whose corners have been pushed off to infinity. Choose their angles: each
              point in a triangle is one tetrahedron’s three angles, shaded by the volume it would have. The largest total volume is the knot’s true geometry.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <FigureEightVolume />
        </ClientOnly>
        <DeepDive title="Ideal tetrahedra and the figure-eight’s volume" accentColor="cyan">
          <p>
            An <strong>ideal tetrahedron</strong> in hyperbolic space has its four corners at infinity. It is fixed up to congruence by its dihedral angles: opposite
            edges have equal angles α, β and γ, which add up to 180°, and its volume is Λ(α) + Λ(β) + Λ(γ), where Λ is the Lobachevsky function. The largest one is
            the regular tetrahedron, every angle 60°, with volume 1.01494…. Thurston showed in his lecture notes of 1978–80 that two of them, glued face to face in
            the right pattern, make the complement of the figure-eight knot.
          </p>
          <p>
            For two tetrahedra to fit round an edge of the glued space, the angles meeting there must add to 360°. Any choice of angles satisfying those conditions
            is an <strong>angle structure</strong>. Andrew Casson and, independently, Igor Rivin (Annals of Mathematics, 1994) found that the total volume is a concave function on
            angle structures, and that its maximum, when it lies inside, is the complete hyperbolic structure. For the figure-eight both tetrahedra are regular, and the
            volume is 2.0298832…, which is what KnotInfo lists for <Knot name="4_1" />. The same gluing, solved instead through complex shape parameters, is built
            step by step in <ModuleLink href="/poincare-conjecture/geometrisation-in-action">Geometrisation in Action</ModuleLink>. Chun Cao and Robert Meyerhoff
            proved in 2001 that no orientable hyperbolic space with a cusp has smaller volume, so the figure-eight is the hyperbolic knot of least volume.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Volume as an Invariant"
          theme="cyan"
          description={
            <p>
              Every knot in the table, placed by its crossing number and its volume. Click a knot to see it in 3D and to light up any knots that share its value, and
              compare how many knots volume pins down against the Jones and Alexander polynomials.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <VolumeAtlas />
        </ClientOnly>
        <DeepDive title="Knots are determined by their complements" accentColor="cyan">
          <p>
            Volume is an invariant of the complement, so it is only as good as the complement is at remembering the knot. In 1989 Cameron Gordon and John Luecke
            proved that it remembers everything: if two knots in ordinary space have complements that are the same space, then the knots are the same, up to mirror
            image (“Knots are determined by their complements”, Journal of the AMS 2). For links this fails, and for knots in other spaces it can fail too.
          </p>
          <p>
            The complement remembers the knot, but its volume alone does not. Daniel Ruberman showed that mutants always have the same volume, so the Conway knot and
            the Kinoshita–Terasaka knot cannot be told apart this way (see{' '}
            <Link href="/knot-theory/slice-knots-and-four-dimensions" className={LINK}>
              Slice Knots and Four Dimensions
            </Link>
            ), and the table holds other coincidences, such as <Knot name="5_2" /> and <Knot name="12n_242" />. Even so, volume separates far more knots than either
            polynomial. The volumes here are KnotInfo’s, not computed on this page.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>Every knot is a torus knot, a satellite or hyperbolic (Thurston); most knots are hyperbolic.</li>
          <li>The Alexander polynomials of torus knots and satellites follow closed formulas; a Whitehead double always has Alexander polynomial 1.</li>
          <li>The figure-eight complement is two regular ideal tetrahedra, volume 2.0298832…, the largest volume any angle structure on that gluing gives.</li>
          <li>Hyperbolic volume is an invariant that separates most knots in the table, though mutants always share it.</li>
          <li>Knots are determined by their complements, up to mirror image (Gordon and Luecke, 1989).</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/knot-theory/torus-knots-and-braids" className={LINK}>
            Torus Knots and Braids
          </Link>{' '}
          for torus knots in detail, <ModuleLink href="/poincare-conjecture">Poincaré Conjecture</ModuleLink> for geometrisation and the figure-eight’s gluing
          equations, and <ModuleLink href="/hyperbolic-geometry">Hyperbolic Geometry</ModuleLink> for the geometry itself.
        </p>
      </SummaryCard>
    </KnotTheoryPageLayout>
  );
}
