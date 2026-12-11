import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PoincarePageLayout } from '@/components/Poincare/PoincarePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TwoTetrahedra } from '@/components/Poincare/InAction/TwoTetrahedra';
import { FillItIn } from '@/components/Poincare/InAction/FillItIn';
import { ProofChecked } from '@/components/Poincare/InAction/ProofChecked';

export const metadata: Metadata = {
  title: 'Geometrisation in Action | Poincaré Conjecture | MathAtlas',
  description:
    'Build the figure-eight knot complement from two ideal tetrahedra and solve its gluing equations live to get volume 2.02988, fill the cusp back in along a hundred slopes and watch the volumes climb, and follow how Perelman’s proof was checked.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function GeometrisationInActionPage() {
  return (
    <PoincarePageLayout slug="geometrisation-in-action">
      <PageHeader title="Geometrisation in Action" theme="rose">
        <p>
          Geometrisation is not just a classification in principle: for a given 3-manifold you can compute its geometry. Here the space around a figure-eight knot is
          built from two tetrahedra, its hyperbolic shape is solved for live, and its volume comes out as a number that no deformation of the knot can change. Then the
          knot is filled back in a hundred different ways, and the last demo follows how the proof that all this works was checked.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Two tetrahedra make a knot complement"
          theme="rose"
          description={
            <p>
              Drag the shapes z and w and watch the wheels: the six angles round each edge must fill 360°. Then press Play to let Newton’s method glue the tetrahedra
              properly, and read off the volume.
            </p>
          }
        />
        <TwoTetrahedra />
        <DeepDive title="Ideal tetrahedra, gluing equations and volume" accentColor="rose">
          <p>
            <strong>Shapes.</strong> An ideal tetrahedron in hyperbolic space has its four corners on the sphere at infinity. In the upper half-space model, move three
            corners to 0, 1 and ∞; the fourth lands at a complex number z with positive imaginary part, the shape. Seen from ∞, the tetrahedron looks like the triangle
            0, 1, z, and its dihedral angles are the triangle’s angles: arg z, arg z′ and arg z″, where z′ = 1/(1 − z) and z″ = 1 − 1/z. Opposite edges carry the same
            angle, the three angles add up to π, and zz′z″ = −1.
          </p>
          <p>
            <strong>Gluing.</strong> Glue tetrahedra face to face and every edge of the result is surrounded by several tetrahedron edges. For the hyperbolic metrics to
            fit together, the shape parameters round each edge must multiply to 1, with the angles adding up to exactly 2π: these are the edge equations. That makes an
            incomplete hyperbolic structure in general; for it to be complete, going round the cusp (the torus that is left where the knot was) must be a pure
            translation, so the holonomies H(m) and H(l) of the meridian and longitude must both be 1. W. P. Thurston worked this out for the figure-eight knot in his
            Princeton lecture notes, “The Geometry and Topology of Three-Manifolds” (1978–1980, chapter 4). There are two edges, each surrounded by six tetrahedron
            edges, and the edge equation reduces to z(1 − z)w(1 − w) = 1; the holonomies are H(m) = w(1 − z) and H(l) = z²(1 − z)². The only solution with both shapes
            in the upper half plane and both holonomies 1 is z = w = e<sup>iπ/3</sup>: two regular ideal tetrahedra.
          </p>
          <p>
            <strong>The gluing in the picture.</strong> The face pairings shown were found by searching every orientation-consistent way of gluing two tetrahedra in pairs
            for one with two edges of six, a single torus cusp and first homology ℤ, which a knot complement must have. The same search also finds gluings of the
            figure-eight complement’s “sister”, which has the same volume but homology ℤ ⊕ ℤ/5, so homology is what tells them apart. The demo computes the edges, the cusp and H₁ from the pairings each time it loads. See also{' '}
            <ModuleLink href="/knot-theory/hyperbolic-knots" className={LINK}>
              Hyperbolic Knots
            </ModuleLink>{' '}
            in the Knot Theory module.
          </p>
          <p>
            <strong>Volume.</strong> The volume of an ideal tetrahedron with angles α, β, γ is Λ(α) + Λ(β) + Λ(γ), where Λ(θ) = −∫<sub>0</sub>
            <sup>θ</sup> log|2 sin t| dt is the Lobachevsky function (John Milnor’s computation, in chapter 7 of Thurston’s notes). In terms of the shape it is the
            Bloch–Wigner dilogarithm D(z) = Im Li₂(z) + arg(1 − z) log|z|. The regular ideal tetrahedron has the largest volume of all, 3Λ(π/3) = 1.0149416…, so the
            figure-eight knot complement has volume 2.0298832…
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Fill it back in"
          theme="rose"
          description={
            <p>
              Tap any slope in the grid to fill the knot’s hole back in with that twist. Watch the red crosses, the ten fillings that are not hyperbolic, and see the
              volumes in the chart climb towards the knot complement’s 2.0299 without ever reaching it.
            </p>
          }
        />
        <FillItIn />
        <DeepDive title="Rigidity, Dehn surgery and the smallest manifolds" accentColor="rose">
          <p>
            <strong>Volume is topological.</strong> Mostow’s rigidity theorem (1968) says that a closed hyperbolic manifold of dimension 3 or more has only one
            hyperbolic metric: if two such manifolds are homeomorphic, they are isometric. Gopal Prasad extended this to finite volume in 1973, so it covers knot
            complements. So the volume 2.02988… is an invariant of the figure-eight knot, as much as its crossing number, and a computer that finds a geometric solution
            of the gluing equations has proved the manifold hyperbolic and found its volume.
          </p>
          <p>
            <strong>Dehn filling.</strong> Gluing a solid torus into the cusp so that the curve p·m + q·l bounds a disc is Dehn filling along the slope p/q (the
            construction of{' '}
            <Link href="/poincare-conjecture/building-three-manifolds" className={LINK}>
              Building 3-Manifolds
            </Link>
            ). In the gluing equations it replaces completeness by p·log H(m) + q·log H(l) = 2πi. Thurston’s hyperbolic Dehn surgery theorem says that for a hyperbolic
            knot all but finitely many slopes give closed hyperbolic manifolds, with volumes below the complement’s and tending to it as the slope grows. Walter Neumann
            and Don Zagier (1985) found the rate: the volume falls short by about π²A/L², where L is the length of the slope on the cusp torus and A is the torus’s area: the
            dashed curve in the chart. For the figure-eight knot the exceptions are ten: 1/0 gives back S³, 0/1 is a torus bundle with Sol geometry, ±1, ±2 and ±3 are Seifert fibred,
            and ±4 contain an incompressible torus. The 5/1 filling is the Meyerhoff manifold, of volume 0.98137.
          </p>
          <p>
            <strong>Computers and records.</strong> Jeff Weeks’s program SnapPea, and its successor SnapPy, triangulate any knot or link complement, solve the gluing
            equations and compute volumes this way; in its census the figure-eight complement is m004. Chun Cao and Robert Meyerhoff proved in 2001 that the
            figure-eight complement and its sister have the smallest volume of any cusped orientable hyperbolic 3-manifold, and David Gabai, Robert Meyerhoff and Peter
            Milley proved in 2009 that the smallest closed one is the Weeks manifold, of volume 0.9427. See also the{' '}
            <Link href="/hyperbolic-geometry" className={LINK}>
              Hyperbolic Geometry
            </Link>{' '}
            module.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="How the proof was checked"
          theme="rose"
          description={
            <p>
              Filter the timeline by kind and tap any event to read what happened and where it was published. Tap an account in the graph to see which parts of the
              proof it wrote out in full.
            </p>
          }
        />
        <ProofChecked />
        <DeepDive title="Checking a proof" accentColor="rose">
          <p>
            <strong>Short papers, long proofs.</strong> Perelman’s three papers ran to about 70 pages together and were written for experts in Ricci flow: many steps were
            stated with a sentence of justification, or left to the reader. Turning them into a proof that others could verify line by line took several teams a few
            years. Bruce Kleiner and John Lott wrote out the first two papers in public, posting and revising their notes from 2003; John Morgan and Gang Tian wrote a
            book-length proof of the Poincaré conjecture; Huai-Dong Cao and Xi-Ping Zhu published a long account of the whole Hamilton–Perelman theory.
          </p>
          <p>
            <strong>The verdict.</strong> The checkers filled in many details and corrected slips, but found nothing that needed a new idea. By the summer of 2006, with
            the three accounts written, the community regarded the proof as complete, and the Fields Medal was awarded to Perelman in Madrid that August. He declined it,
            and in 2010 he declined the Clay Mathematics Institute’s Millennium Prize as well.
          </p>
          <p>
            <strong>Geometrisation.</strong> The full geometrisation conjecture needs more: the long-time behaviour of the flow with surgery, and a theorem about
            collapsed pieces whose proof Perelman’s second paper left for later. Complete written proofs came from Laurent Bessières, Gérard Besson, Michel Boileau,
            Sylvain Maillot and Joan Porti (2010), and from Morgan and Tian (2014). See also{' '}
            <Link href="/poincare-conjecture/perelmans-proof" className={LINK}>
              Perelman’s Proof
            </Link>{' '}
            and{' '}
            <Link href="/poincare-conjecture/the-eight-geometries" className={LINK}>
              The Eight Geometries
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="list-disc space-y-2 pl-5">
          <li>The figure-eight knot complement is two ideal tetrahedra glued face to face, and its hyperbolic shape solves a pair of complex equations.</li>
          <li>Solving them gives two regular tetrahedra and volume 2.02988…, which Mostow–Prasad rigidity makes an invariant of the knot.</li>
          <li>Filling the cusp back in gives closed hyperbolic manifolds for all but ten slopes, with volumes climbing towards 2.0299.</li>
          <li>Perelman’s short papers were checked line by line by several teams; by 2006 the proof was accepted as complete.</li>
        </ul>
      </SummaryCard>
    </PoincarePageLayout>
  );
}
