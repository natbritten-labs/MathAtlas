import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PoincarePageLayout } from '@/components/Poincare/PoincarePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { OnlyGoesUp } from '@/components/Poincare/Perelman/OnlyGoesUp';
import { NoCollapsing } from '@/components/Poincare/Perelman/NoCollapsing';
import { DiesOut } from '@/components/Poincare/Perelman/DiesOut';

export const metadata: Metadata = {
  title: 'Perelman’s Proof | Poincaré Conjecture | MathAtlas',
  description:
    'Watch Perelman’s λ rise along live Ricci flows while the curvature rises and falls, measure a pinching neck at its own scale and see it stay fat while Berger spheres collapse, and run four 3-manifolds on one clock to see which ones die out.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function PerelmansProofPage() {
  return (
    <PoincarePageLayout slug="perelmans-proof">
      <PageHeader title="Perelman’s Proof" theme="rose">
        <p>
          Between November 2002 and July 2003 Grigori Perelman posted three papers to the arXiv that completed Hamilton’s programme. Three ideas carry the proof: a quantity
          that can only go up as the space flows, a guarantee that the space never becomes thin at the scale of its own curvature, and the fact that a simply connected
          space flows away to nothing. Each is computed live below.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A quantity that only goes up"
          theme="rose"
          description={
            <p>
              Pick a shape and press Play. The green curve, Perelman’s λ, only ever rises; watch the orange largest curvature fall and then rise on the bump and the egg.
            </p>
          }
        />
        <OnlyGoesUp />
        <DeepDive title="The entropy formula, and why breathers are impossible" accentColor="rose">
          <p>
            <strong>The three papers.</strong> Perelman posted “The entropy formula for the Ricci flow and its geometric applications” on 11 November 2002
            (arXiv:math/0211159), “Ricci flow with surgery on three-manifolds” on 10 March 2003 (arXiv:math/0303109), and “Finite extinction time for the solutions to the
            Ricci flow on certain three-manifolds” on 17 July 2003 (arXiv:math/0307245). The first introduces the monotone quantities and proves no local collapsing; the
            second sets up the flow with surgery and proves Thurston’s geometrisation conjecture; the third gives a shortcut to the Poincaré conjecture by showing that
            the flow dies out on simply connected manifolds.
          </p>
          <p>
            <strong>F and λ.</strong> For a metric g and a function f, Perelman defined F(g, f) = ∫ (R + |∇f|²) e<sup>−f</sup> dV. If the metric flows by Ricci flow and f
            flows backwards by a matching heat equation (∂f/∂t = −Δf + |∇f|² − R, which keeps the measure e<sup>−f</sup> dV fixed), then
            dF/dt = 2 ∫ |Ric + Hess f|² e<sup>−f</sup> dV ≥ 0: Ricci flow is a gradient flow. Minimising F over f with ∫ e<sup>−f</sup> dV = 1 gives λ(g); writing
            u = e<sup>−f/2</sup> turns F into ∫ (4|∇u|² + Ru²) dV, so λ is the smallest eigenvalue of −4Δ + R, which is what the demo computes. On a round 3-sphere u is
            constant and λ = R = 6/r².
          </p>
          <p>
            <strong>W, the entropy.</strong> The quantity Perelman called entropy adds a scale τ that shrinks as time runs on:
            W(g, f, τ) = ∫ [τ(R + |∇f|²) + f − n] (4πτ)<sup>−n/2</sup> e<sup>−f</sup> dV. It too only increases, and stays constant exactly on shrinking solitons, the
            shapes that shrink without changing form. Its minimum over f, μ(g, τ), is the tool behind no local collapsing.
          </p>
          <p>
            <strong>No breathers.</strong> A breather is a solution that returns to its starting shape, up to a change of size and coordinates. If it returned with the same
            size, λ would have to return to its starting value, yet λ strictly increases unless Ric + Hess f = 0, which on a closed manifold forces the metric to be
            Ricci-flat and the flow to stand still. Breathers that grow are ruled out the same way with the scale-free λV<sup>2/n</sup>, which is monotone while it is
            negative; on the positively curved spheres here it is positive, so the demo does not plot it. Breathers that shrink are ruled out with W. See also{' '}
            <Link href="/geometric-flows/poincare-conjecture" className={LINK}>
              The Poincaré Conjecture
            </Link>{' '}
            in the Geometric Flows module, which plots the entropy W itself.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="No local collapsing"
          theme="rose"
          description={
            <p>
              In panel A, press Play to drive a neck towards its pinch and watch the green ratio stay level as the neck thins. In panel B, shrink the Hopf circles and watch the
              same ratio fall to zero while the curvature stays bounded.
            </p>
          }
        />
        <NoCollapsing />
        <DeepDive title="κ-noncollapsing and what singularities look like" accentColor="rose">
          <p>
            <strong>The theorem.</strong> Let g(t), 0 ≤ t &lt; T, be a Ricci flow on a closed 3-manifold with T finite. Perelman proved there is a κ &gt; 0 such that for
            every point x, time t and radius r below a fixed scale, if |Rm| ≤ r<sup>−2</sup> on the ball B(x, r) then Vol B(x, r) ≥ κr³. In words: wherever the curvature is
            controlled at scale r, the space is not thin at scale r. The proof argues by contradiction using the monotonicity of μ: a ball that was very collapsed would let
            one build a test function with μ very negative, below the bound that μ’s monotonicity carries forward from the start of the flow.
          </p>
          <p>
            <strong>The neck and the Berger spheres.</strong> At a pinching neck the curvature scale is about the neck’s radius, and the ball of that radius is a fat piece of
            cylinder: the ratio approaches 2π ∫ (1 − cos √(1 − z²)) dz, taken over −1 ≤ z ≤ 1, which is about 3.917: the value for the round cylinder S² × ℝ. A Berger sphere is a 3-sphere whose Hopf circles
            have been shrunk to length 2πε. Its sectional curvatures are ε² and 4 − 3ε², so they never exceed 4, but its total volume is 2π²ε. Every ball at the
            curvature scale wraps round the short circles, and its volume, squeezed between the circles over two caps of the base, is about 8π²(1 − cos 1)·ε·r³. That is
            collapse with bounded curvature, which a Ricci flow from a closed 3-manifold never does in finite time.
          </p>
          <p>
            <strong>κ-solutions and canonical neighbourhoods.</strong> Blowing up a singularity, rescaling by its growing curvature, gives a limit flow that exists for all
            earlier time, has bounded non-negative curvature (by the Hamilton–Ivey pinching estimate) and is κ-noncollapsed at every scale: a κ-solution. Hamilton’s cigar
            soliton times a line is collapsed, so it cannot appear; Perelman classified κ-solutions well enough to show that every point of very high curvature has a
            canonical neighbourhood: a nearly round neck S² × interval, a cap, or a whole component that is nearly round. That is what makes surgery possible: the necks
            are where one cuts. See also{' '}
            <Link href="/poincare-conjecture/singularities-and-surgery" className={LINK}>
              Singularities and Surgery
            </Link>{' '}
            and the{' '}
            <Link href="/hopf-fibration" className={LINK}>
              Hopf Fibration
            </Link>{' '}
            module.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Simply connected means it dies out"
          theme="rose"
          description={
            <p>
              Press Play, or drag the time slider, to run four spaces on one clock. Watch the dumbbell 3-sphere get cut at its neck and both pieces vanish, while the torus and
              the hyperbolic manifold carry on.
            </p>
          }
        />
        <DiesOut />
        <DeepDive title="Finite extinction, and geometrisation" accentColor="rose">
          <p>
            <strong>Extinction.</strong> On a closed simply connected 3-manifold, Perelman’s third paper shows that the Ricci flow with surgery becomes extinct in finite
            time: after finitely many surgeries every piece has shrunk away. The argument watches a quantity built from minimal surfaces, the least area of discs spanning
            a family of loops that cannot all be shrunk together, and shows that the flow makes it fall at a definite rate until it must reach zero. Tobias Colding and
            William Minicozzi gave a different proof (Journal of the American Mathematical Society, 2005) using the width, a min–max area over sweepouts of the manifold by
            2-spheres. Running the movie backwards, the original manifold is rebuilt from the vanishing pieces, each a 3-sphere or a quotient of one, by joining them along
            necks; simple connectivity rules out the quotients and the handles, so the manifold is S³. The third paper proves extinction whenever π₁ is a free product of finite groups and
            copies of ℤ, which is why S² × S¹ dies out too.
          </p>
          <p>
            <strong>Geometrisation.</strong> The second paper does not need extinction. It runs the flow with surgery on any closed 3-manifold for all time and shows that
            for large times each piece divides into a thick part, which converges after rescaling to a hyperbolic metric, and a thin part, which is a graph manifold. With
            later work on collapsed manifolds this proves Thurston’s geometrisation conjecture, of which the Poincaré conjecture is one consequence. The flat torus and the
            hyperbolic manifold in the demo are the two simplest survivors.
          </p>
          <p>
            <strong>Checking and recognition.</strong> Perelman’s papers were short and dense. In 2006 three detailed accounts checked them: notes by Bruce Kleiner and John
            Lott, a book by John Morgan and Gang Tian, and a paper by Huai-Dong Cao and Xi-Ping Zhu. Perelman was awarded the Fields Medal in 2006 and declined it. In 2010
            the Clay Mathematics Institute awarded him its Millennium Prize for the Poincaré conjecture, and he declined that as well.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="list-disc space-y-2 pl-5">
          <li>Perelman’s λ, the smallest eigenvalue of −4Δ + R, never decreases under Ricci flow, so no flow can loop back to where it started.</li>
          <li>At the scale of its own curvature, a Ricci flow from a closed 3-manifold never becomes thin: necks pinch, but they stay fat cylinders.</li>
          <li>That pins down what singularities look like (necks and caps), which is what lets surgery cut them out and continue.</li>
          <li>On a simply connected 3-manifold the flow with surgery dies out in finite time, every piece is a 3-sphere, and so the space was S³.</li>
        </ul>
      </SummaryCard>
    </PoincarePageLayout>
  );
}
