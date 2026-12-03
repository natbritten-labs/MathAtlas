import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PoincarePageLayout } from '@/components/Poincare/PoincarePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { CurvatureSpreads } from '@/components/Poincare/RicciFlow/CurvatureSpreads';
import { HeatAndCurvature } from '@/components/Poincare/RicciFlow/HeatAndCurvature';
import { ThreeSphereRounds } from '@/components/Poincare/RicciFlow/ThreeSphereRounds';

export const metadata: Metadata = {
  title: 'Ricci Flow | Poincaré Conjecture | MathAtlas',
  description:
    'Shape a bumpy sphere and watch Ricci flow spread its curvature out like heat until it is round, compare the flow with the heat equation, and see a lopsided 3-sphere round out as Hamilton proved in 1982. Every number comes from a live, tested solver.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function RicciFlowPage() {
  return (
    <PoincarePageLayout slug="ricci-flow">
      <PageHeader title="Ricci Flow" theme="rose">
        <p>
          In 1982 Richard Hamilton suggested a new way to recognise a space: let its shape change over time so that curvature spreads out evenly, the way heat spreads
          through a metal plate. If a lumpy space always flowed into a perfectly round one, you would know what it was. Here the flow runs live on shapes you make.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Curvature spreads out"
          theme="rose"
          description={
            <p>
              Drag the dots to make a lumpy sphere, or pick a preset, and press Play. Then reset, turn on “Rescale to keep the area fixed” and run it again to see the
              shape become round instead of just small.
            </p>
          }
        />
        <CurvatureSpreads />
        <DeepDive title="Curvature, and the Ricci flow equation" accentColor="rose">
          <p>
            <strong>Gaussian curvature.</strong> At a point of a surface, take the two principal curvatures, the most and least that the surface bends in any direction;
            their product is the Gaussian curvature K. It is positive on a sphere (K = 1/r² for radius r), zero on a plane or a cylinder, and negative on a saddle. Gauss
            showed it can be measured from inside the surface, from lengths alone, and the Gauss–Bonnet theorem says its total over a closed surface is 2πχ: 4π for any
            sphere, however lumpy.
          </p>
          <p>
            <strong>Sectional, Ricci and scalar curvature.</strong> In a space of any dimension, each 2-dimensional plane of directions at a point spans a little
            surface, and its Gaussian curvature is the sectional curvature of that plane. The Ricci curvature of a direction v adds up the sectional curvatures of the
            planes containing v (one for each direction perpendicular to it), so it is a multiple of their average; Ric is a symmetric tensor, like the metric g that
            measures lengths. Adding up once more gives the scalar curvature R, a single number at each point; on a surface R = 2K. A round 3-sphere of radius r has every
            sectional curvature 1/r², Ricci curvature 2/r² in every direction and R = 6/r².
          </p>
          <p>
            <strong>The equation.</strong> Ricci flow changes the metric by ∂g/∂t = −2 Ric. Directions with positive Ricci curvature shrink and directions with negative
            Ricci curvature stretch, which is why the cyan waist fills out while the orange ends pull in. In well-chosen (harmonic) coordinates the Ricci tensor is −½ Δg
            plus terms with fewer derivatives, so the flow reads ∂g/∂t = Δg + lower-order terms: a heat equation for the metric itself. On a surface it is simply
            ∂g/∂t = −2Kg, and the area changes at the rate −∫2K dA = −8π for every sphere, which is why the readout t + A/8π stays put: it is the exact moment the
            surface vanishes.
          </p>
          <p>
            <strong>How the demo computes it.</strong> A sphere of revolution is a stack of circles of radius ψ, one at each distance s along a meridian, so its metric is
            ds² + ψ(s)² dθ². Ricci flow on such a metric becomes two coupled equations, which the solver integrates by finite differences with smoothness conditions at
            the poles; on a round sphere it reproduces the exact solution, the radius r with r² = r₀² − 2t, to within a few parts in a hundred thousand.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Heat and curvature"
          theme="rose"
          description={
            <p>
              Draw a temperature profile on the first chart (or pick one), choose a surface for the second, and press Play: the same smoothing happens to both. Watch the
              hottest and coldest values, and the largest and smallest curvatures, close in.
            </p>
          }
        />
        <HeatAndCurvature />
        <DeepDive title="Hamilton’s programme" accentColor="rose">
          <p>
            <strong>Heat with a reaction term.</strong> Under the heat equation u<sub>t</sub> = Δu, a hot spot loses heat to its surroundings: the maximum can only fall and
            the minimum only rise, so the temperature evens out. Under Ricci flow the scalar curvature obeys R<sub>t</sub> = ΔR + 2|Ric|², the same diffusion plus a
            term that is never negative. On a surface that term is R², which feeds curvature where it is already large. In two dimensions the diffusion wins and the
            curvature evens out; in three dimensions the reaction can win locally, curvature blows up in finite time, and the flow forms singularities. Those are the
            subject of the next lesson.
          </p>
          <p>
            <strong>1982.</strong> Hamilton introduced the flow in “Three-manifolds with positive Ricci curvature” (Journal of Differential Geometry, 1982). He proved
            that the flow exists for a short time on any closed manifold, and that on a closed 3-manifold whose Ricci curvature is positive everywhere the flow, rescaled
            to keep its volume, converges to a metric of constant positive curvature. Such a manifold is therefore a quotient of the round 3-sphere by a finite group of
            rotations; if it is also simply connected, it is the 3-sphere itself. His original existence proof needed heavy machinery, because the flow is not strictly a
            heat equation in every direction; in 1983 Dennis DeTurck found a short argument, adding a change of coordinates that turns it into one.
          </p>
          <p>
            <strong>Surfaces.</strong> For surfaces, Hamilton (1988) proved that the area-normalised flow converges to a metric of constant curvature on every closed
            surface other than the sphere, and on spheres whose curvature is positive to begin with; Bennett Chow (1991) completed the sphere, showing that any metric on
            the 2-sphere flows to a round one. That is the first demo: whatever shape you draw, the rescaled flow ends round.
          </p>
          <p>
            <strong>The programme.</strong> Through the 1980s and 1990s Hamilton developed the flow into a plan for proving Thurston’s geometrisation conjecture, and with
            it the Poincaré conjecture: start from any metric on a closed 3-manifold, run the flow, and read off the geometry it settles into. A simply connected manifold
            would flow, piece by piece, to round 3-spheres. The obstacle was the singularities that the reaction term can create; Perelman’s papers of 2002 and 2003
            showed how to get past them. See also{' '}
            <Link href="/geometric-flows/heat-equation" className={LINK}>
              The Heat Equation
            </Link>{' '}
            in the Geometric Flows module.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The 3-sphere rounds out"
          theme="rose"
          description={
            <p>
              Stretch and tilt a 3-sphere into a lopsided egg, keeping its curvature positive, and press Play. Watch the two curvature curves come together on the line at 1
              as the shape becomes round.
            </p>
          }
        />
        <ThreeSphereRounds />
        <DeepDive title="The round 3-sphere, solved exactly" accentColor="rose">
          <p>
            <strong>The exact solution.</strong> For the round 3-sphere of radius r every sectional curvature is 1/r², so each Ricci curvature is the sum of two of them:
            Ric = (2/r²) g. Since g itself is r² times the metric of the unit sphere, the flow ∂g/∂t = −2 Ric says d(r²)/dt = −4. So r(t)² = r₀² − 4t: the sphere stays
            perfectly round, shrinks, and vanishes at t = r₀²/4. In general, a round sphere of dimension m has Ric = ((m − 1)/r²) g and r² = r₀² − 2(m − 1)t; on the
            2-sphere that is r² = r₀² − 2t. The test suite checks the solver against both, and against the rate 8π at which any 2-sphere loses area.
          </p>
          <p>
            <strong>Why rescale.</strong> Every closed manifold with positive curvature shrinks to a point under the flow in finite time, so the unscaled shape always
            ends as a dot and you cannot see what it was becoming. Rescaling to keep the volume fixed shows the shape: Hamilton’s theorem is that, rescaled this way, a
            3-manifold with positive Ricci curvature converges to a perfectly round one, and the ratio of largest to smallest curvature falls to 1.
          </p>
          <p>
            <strong>The rotationally symmetric 3-sphere.</strong> The demo’s 3-sphere is a stack of round 2-spheres of radius ψ(s): g = ds² + ψ(s)² g<sub>S²</sub>. A
            plane along the meridian has sectional curvature K<sub>rad</sub> = −ψ<sub>ss</sub>/ψ and a plane inside a slice has K<sub>tan</sub> = (1 − ψ<sub>s</sub>²)/ψ².
            Writing the flow component by component in a fixed coordinate x with ds = φ dx gives φ<sub>t</sub> = 2(ψ<sub>ss</sub>/ψ)φ and ψ<sub>t</sub> = ψ<sub>ss</sub>{' '}
            − (1 − ψ<sub>s</sub>²)/ψ, the equations Angenent and Knopf used to study neckpinches. On the round sphere both curvatures equal 1/r² everywhere; here you
            can watch them meet. See also{' '}
            <Link href="/geometric-flows/ricci-flow" className={LINK}>
              Ricci Flow
            </Link>{' '}
            in Geometric Flows and{' '}
            <Link href="/differential-geometry/curvatures" className={LINK}>
              Curvatures
            </Link>{' '}
            in Differential Geometry.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="list-disc space-y-2 pl-5">
          <li>Ricci flow, ∂g/∂t = −2 Ric, shrinks positively curved directions and stretches negatively curved ones, evening curvature out.</li>
          <li>It is a heat equation for the shape of space; curvature diffuses like heat but also feeds itself, which can cause blow-ups.</li>
          <li>On any 2-sphere the area falls at exactly 8π per unit time, and the rescaled flow always ends perfectly round.</li>
          <li>Hamilton (1982): a closed 3-manifold with positive Ricci curvature flows to a round shape, so it is a quotient of S³.</li>
        </ul>
      </SummaryCard>
    </PoincarePageLayout>
  );
}
