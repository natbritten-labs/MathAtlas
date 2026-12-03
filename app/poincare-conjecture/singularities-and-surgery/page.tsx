import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PoincarePageLayout } from '@/components/Poincare/PoincarePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { NeckPinch } from '@/components/Poincare/Surgery/NeckPinch';
import { CutCapContinue } from '@/components/Poincare/Surgery/CutCapContinue';
import { WhatPiecesTell } from '@/components/Poincare/Surgery/WhatPiecesTell';

export const metadata: Metadata = {
  title: 'Singularities and Surgery | Poincaré Conjecture | MathAtlas',
  description:
    'Watch the neck of a dumbbell-shaped 3-sphere pinch under Ricci flow and become a shrinking round cylinder, cut and cap the neck and restart the flow on each piece, read the original space back from the pieces, and see why Hamilton’s cigar never appears. Computed live by a tested solver.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function SingularitiesAndSurgeryPage() {
  return (
    <PoincarePageLayout slug="singularities-and-surgery">
      <PageHeader title="Singularities and Surgery" theme="rose">
        <p>
          Ricci flow does not always round a space out. In three dimensions a thin neck can pinch off before the rest of the shape is round, and the flow breaks down. The
          remedy, Hamilton’s idea that Perelman made work, is surgery: just before the neck pinches, cut it, cap the two ends, and let each piece flow on.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A neck pinches"
          theme="rose"
          description={
            <p>
              Set the two bulbs and the neck, then press Play: the neck thins, its curvature blows up, and the flow stops at a pinch while the bulbs are still smooth. Then
              switch to the surface and run the same shape again.
            </p>
          }
        />
        <NeckPinch />
        <DeepDive title="What a singularity looks like" accentColor="rose">
          <p>
            <strong>Finite-time singularities.</strong> Ricci flow on a closed 3-manifold always exists for a while, and it can only stop if the curvature becomes
            unbounded somewhere. That moment is a singular time. Zooming in on the point where curvature blows up, and rescaling so the curvature there stays 1, produces a
            limit shape called a blow-up limit or singularity model. In three dimensions the standard models are the round shrinking 3-sphere and its quotients (the whole
            space vanishes at once, perfectly round), the round shrinking cylinder S² × ℝ and its quotients (a neck), and capped versions of the cylinder.
          </p>
          <p>
            <strong>The neckpinch.</strong> On a dumbbell-shaped 3-sphere the neck’s slices are round 2-spheres of radius ψ. Each such sphere has Ricci curvature 1/ψ² in
            every direction, which on its own makes ψ² fall at rate 2, exactly as on the cylinder S² × ℝ, where ψ(t)² = ψ₀² − 2t. Along the neck, the stretching that
            would even things out is too weak to compete once the neck is thin, so the neck behaves more and more like a shrinking round cylinder and pinches in finite
            time while the bulbs stay smooth. The demo’s readout compares the neck with the cylinder that vanishes at the same moment T, of radius √(2(T − t)); the ratio
            creeps up towards 1, slowly, because the correction to the cylinder law fades only gradually.
          </p>
          <p>
            <strong>Proved, for symmetric shapes.</strong> Sigurd Angenent and Dan Knopf proved in 2004 that rotationally symmetric metrics on spheres with a
            sufficiently pinched neck form exactly this singularity: the neck pinches in finite time, and rescaled it converges to the round cylinder. When one bulb is
            smaller, the pinch forms closer to it: make the bottom bulb small and watch where the neck ends up. In the extreme case the small bulb is swallowed and the
            singularity forms at the tip of a cap rather than between two bulbs, a degenerate neckpinch.
          </p>
          <p>
            <strong>Surfaces never pinch.</strong> On a surface the slices are circles, which have no curvature of their own, so the term that drives the pinch is
            missing (the rate 2(n − 1) is 0 when n = 1). Hamilton (1988) and Chow (1991) proved that Ricci flow on any 2-sphere rounds it out, however thin its waist,
            which is what the surface option shows. See also{' '}
            <Link href="/geometric-flows/singularities" className={LINK}>
              Singularities
            </Link>{' '}
            in the Geometric Flows module.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Cut, cap, continue"
          theme="rose"
          description={
            <p>
              Pick a chain of bulbs, set the surgery threshold h and press Play. Each time a neck thins to h it is cut along a sphere and capped, and every piece then flows
              on by itself until it is round and vanishes.
            </p>
          }
        />
        <CutCapContinue />
        <DeepDive title="Ricci flow with surgery" accentColor="rose">
          <p>
            <strong>The surgery.</strong> When the curvature somewhere reaches a large value, of order 1/h², look at the region: if it is a long, nearly round neck,
            cut it along a central 2-sphere, throw away a short piece around the cut, and glue a nearly round hemispherical cap onto each new end. The pieces have curvature
            under control again, and the flow restarts on each. In the demo the cap is an exact round hemisphere of the neck’s radius, joined so that the slope of the
            profile is continuous; the flow smooths out the small jump in curvature where cap meets neck straight away.
          </p>
          <p>
            <strong>History.</strong> Hamilton introduced Ricci flow with surgery in his 1997 paper on four-manifolds with positive isotropic curvature, and proposed the
            same strategy for 3-manifolds. Making it work in three dimensions needed two things nobody could prove. First, that every region of very high curvature looks
            like a neck or a cap, so there is always somewhere sensible to cut; second, that surgeries do not pile up, with infinitely many of them in a finite time.
            Perelman proved both in “Ricci flow with surgery on three-manifolds”, posted in March 2003, the second of his three papers.
          </p>
          <p>
            <strong>Canonical neighbourhoods and the threshold.</strong> Perelman’s canonical neighbourhood theorem says that wherever the curvature is large enough,
            the space, rescaled, is close to one of the standard models: a piece of round cylinder (an ε-neck), a cap, or a whole round component. The surgery scale is
            then chosen carefully, smaller and smaller as time goes on, so that the necks being cut are very nearly cylinders and the error introduced by each surgery
            is controlled. Each surgery removes a definite amount of volume, which is what stops surgeries from accumulating. Change h in the demo: the cuts happen at
            slightly different times, but the pieces and their fate do not change.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What the pieces tell you"
          theme="rose"
          description={
            <p>
              Read the tree of pieces, click any piece to see where it came from, and glue the surgeries back one at a time. Then open the cigar and drag its flow time: the
              shape stays put while its points slide.
            </p>
          }
        />
        <WhatPiecesTell />
        <DeepDive title="Connected sums, and the cigar" accentColor="rose">
          <p>
            <strong>Surgery undoes a connected sum.</strong> The connected sum M # N of two 3-manifolds is made by removing a small ball from each and gluing the two
            boundary spheres together; the result has a neck joining the two. Surgery on a neck that separates the space is exactly the reverse, so the original is the
            connected sum of the pieces. The 3-sphere is the identity for this operation: removing a ball from S³ leaves a ball, and gluing a ball back changes nothing,
            so S³ # S³ = S³. Every piece in these rotationally symmetric runs has two poles and is a 3-sphere, and the original is S³ # S³ # … = S³.
          </p>
          <p>
            <strong>When the cut does not separate.</strong> In general a neck can run around a loop, so that cutting it leaves one connected piece. Then the original is
            that piece with a handle added, which is a connected sum with S² × S¹. In a simply connected manifold this cannot happen: a loop through the neck that comes
            back round would cross the cutting sphere exactly once, so it could not shrink to a point. Kneser (1929) showed every closed 3-manifold is a connected sum of
            prime pieces, and Milnor (1962) that the pieces are unique; surgery finds such a decomposition by itself.
          </p>
          <p>
            <strong>The cigar.</strong> Hamilton’s cigar is the plane with metric (dx² + dy²)/(1 + x² + y²): near the tip it looks like a round bowl of curvature 2, and
            far out like a cylinder of radius 1. It is a steady soliton: under Ricci flow it changes only by sliding its points towards the tip, which is what the second
            panel computes. The product of the cigar with a line is a 3-dimensional steady soliton, and if it could appear as a blow-up limit the canonical
            neighbourhoods would fail. Perelman’s no-local-collapsing theorem rules it out: in a blow-up limit, every ball of radius ρ on which the curvature is at most
            1/ρ² has volume at least a fixed multiple of ρ³, but far from the tip the cigar times a line has such balls whose volume grows only like ρ², because the
            cigar’s discs grow like 2πρ rather than ρ². See{' '}
            <Link href="/poincare-conjecture/perelmans-proof" className={LINK}>
              Perelman’s Proof
            </Link>{' '}
            for how that theorem is proved, and{' '}
            <Link href="/geometric-flows/poincare-conjecture" className={LINK}>
              The Poincaré Conjecture
            </Link>{' '}
            in Geometric Flows for a timeline of the surgeries in the proof.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="list-disc space-y-2 pl-5">
          <li>In three dimensions Ricci flow can pinch a thin neck in finite time, before the rest of the space is round.</li>
          <li>A pinching neck looks more and more like a shrinking round cylinder S² × ℝ, whose radius obeys ψ² = ψ₀² − 2t.</li>
          <li>Surgery cuts the neck, caps both ends and restarts the flow; the original is the connected sum of the pieces.</li>
          <li>Perelman proved high-curvature regions are necks or caps and surgeries never pile up, so the flow can always continue.</li>
        </ul>
      </SummaryCard>
    </PoincarePageLayout>
  );
}
